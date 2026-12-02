// Procedural Dynamic WebAudio Dark-Fantasy BGM + ASMR Coin/Combat SFX Synthesizer
// Zero external audio files needed — crisp metallic harmonics, low-pass filtered warm BGM,
// automatic Normal (112 BPM) <-> Boss/Danger (136 BPM) adaptive music transitions!

type BgmMode = 'normal' | 'boss';

const BGM_MUTE_STORAGE_KEY = 'thief_gold_td_bgm_muted_v1';

// D-minor dark-fantasy plucked arpeggio (Normal 112 BPM, 16 steps = 1 bar, 32-step cycle)
const NORMAL_ARP_HZ: ReadonlyArray<number> = [
  293.66, 0, 349.23, 440.0, 523.25, 0, 440.0, 349.23,
  466.16, 0, 440.0, 392.0, 349.23, 0, 329.63, 293.66,
  293.66, 0, 349.23, 440.0, 587.33, 0, 523.25, 440.0,
  392.0, 0, 440.0, 349.23, 329.63, 0, 261.63, 293.66,
];

const NORMAL_BASS_HZ: ReadonlyArray<number> = [
  73.42, 0, 0, 0, 0, 0, 73.42, 0, 87.31, 0, 0, 0, 82.41, 0, 0, 0,
  73.42, 0, 0, 0, 0, 0, 65.41, 0, 58.27, 0, 0, 0, 65.41, 0, 0, 0,
];

// Boss / Gate-Danger urgent dark ostinato (136 BPM, D Phrygian/Minor)
const BOSS_OSTINATO_HZ: ReadonlyArray<number> = [
  146.83, 146.83, 155.56, 146.83, 174.61, 146.83, 220.0, 174.61,
  146.83, 146.83, 155.56, 146.83, 233.08, 220.0, 174.61, 155.56,
  130.81, 130.81, 146.83, 130.81, 174.61, 146.83, 196.0, 174.61,
  116.54, 116.54, 130.81, 146.83, 155.56, 174.61, 196.0, 220.0,
];

const BOSS_DRUM_PATTERN: ReadonlyArray<'kick' | 'tom' | 'hat' | null> = [
  'kick', 'hat', 'tom', 'hat', 'kick', 'hat', 'tom', 'tom',
  'kick', 'hat', 'tom', 'hat', 'kick', 'tom', 'kick', 'hat',
];

function readSavedBgmMuted(): boolean {
  try {
    return localStorage.getItem(BGM_MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

class SfxManager {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private bgmBus: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;

  private muted = false;
  private bgmMuted = readSavedBgmMuted();
  private bgmMode: BgmMode = 'normal';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmNextNoteTime = 0;

  private coinStreak = 0;
  private lastCoinTime = 0;
  private lastSlashTime = 0;
  private lastWaveTime = 0;
  private lastAlarmTime = 0;
  private lastShieldShatterTime = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setBgmMuted(muted: boolean) {
    this.bgmMuted = muted;
    try {
      localStorage.setItem(BGM_MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (this.bgmBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(muted ? 0 : this.bgmMode === 'boss' ? 0.145 : 0.115, now, 0.08);
    }
    if (!muted) {
      this.unlock();
      this.ensureBgmRunning();
    }
  }

  isBgmMuted(): boolean {
    return this.bgmMuted;
  }

  setBgmMode(mode: BgmMode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    if (this.ctx && this.bgmFilter && this.bgmBus) {
      const now = this.ctx.currentTime;
      this.bgmFilter.frequency.setTargetAtTime(mode === 'boss' ? 3200 : 2100, now, 0.25);
      if (!this.bgmMuted) {
        this.bgmBus.gain.setTargetAtTime(mode === 'boss' ? 0.145 : 0.115, now, 0.18);
      }
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.initAudioNodes(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureBgmRunning();
  }

  private initAudioNodes(ctx: AudioContext) {
    // Reusable short white-noise buffer for crisp shakers, shields, explosions
    const length = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;

    // Warm master BGM bus -> gentle lowpass -> destination
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.bgmMode === 'boss' ? 3200 : 2100;
    filter.Q.value = 0.7;

    const bus = ctx.createGain();
    bus.gain.value = this.bgmMuted ? 0 : this.bgmMode === 'boss' ? 0.145 : 0.115;

    bus.connect(filter);
    filter.connect(ctx.destination);
    this.bgmBus = bus;
    this.bgmFilter = filter;
  }

  private ensureBgmRunning() {
    if (this.bgmTimer !== null) return;
    if (typeof window === 'undefined') return;
    this.bgmTimer = window.setInterval(() => this.tickBgmScheduler(), 45);
  }

  private tickBgmScheduler() {
    if (this.bgmMuted || !this.ctx || !this.bgmBus) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    if (this.bgmNextNoteTime < now - 0.15) {
      this.bgmNextNoteTime = now + 0.04;
    }

    const bpm = this.bgmMode === 'boss' ? 136 : 112;
    const stepDur = 60 / bpm / 4; // 16th note

    while (this.bgmNextNoteTime < now + 0.14) {
      this.scheduleBgmStep(this.bgmStep, this.bgmNextNoteTime, stepDur);
      this.bgmStep = (this.bgmStep + 1) % 32;
      this.bgmNextNoteTime += stepDur;
    }
  }

  private scheduleBgmStep(step: number, time: number, stepDur: number) {
    const ctx = this.ctx;
    const bus = this.bgmBus;
    if (!ctx || !bus) return;

    if (this.bgmMode === 'normal') {
      // 1. Warm dark-fantasy plucked minor arpeggio
      const arpHz = NORMAL_ARP_HZ[step % NORMAL_ARP_HZ.length];
      if (arpHz > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(arpHz, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.28, time + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 2.2);
        osc.connect(g);
        g.connect(bus);
        osc.start(time);
        osc.stop(time + stepDur * 2.4);
      }

      // 2. Deep soft sub-bass pulse
      const bassHz = NORMAL_BASS_HZ[step % NORMAL_BASS_HZ.length];
      if (bassHz > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bassHz, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.45, time + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 3.4);
        osc.connect(g);
        g.connect(bus);
        osc.start(time);
        osc.stop(time + stepDur * 3.6);
      }

      // 3. Subtle shaker rhythm on off-beats
      if (step % 4 === 2 && this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5200, time);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.08, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
        src.connect(hp);
        hp.connect(g);
        g.connect(bus);
        src.start(time);
        src.stop(time + 0.05);
      }
    } else {
      // BOSS / GATE-DANGER BATTLE THEME (136 BPM): War drums + dark brass/synth ostinato!
      const ostHz = BOSS_OSTINATO_HZ[step % BOSS_OSTINATO_HZ.length];
      if (ostHz > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(ostHz, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.24, time + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 1.45);
        osc.connect(g);
        g.connect(bus);
        osc.start(time);
        osc.stop(time + stepDur * 1.6);
      }

      // Tense high brass accent on bar downbeats
      if (step % 8 === 0) {
        const chordHz = step % 16 === 0 ? 440 : 466.16;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chordHz, time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.18, time + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 4.2);
        osc.connect(g);
        g.connect(bus);
        osc.start(time);
        osc.stop(time + stepDur * 4.4);
      }

      // War-drum kick / tom / hat percussion
      const drum = BOSS_DRUM_PATTERN[step % BOSS_DRUM_PATTERN.length];
      if (drum === 'kick') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, time);
        osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
        g.gain.setValueAtTime(0.55, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
        osc.connect(g);
        g.connect(bus);
        osc.start(time);
        osc.stop(time + 0.18);
      } else if (drum === 'tom') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, time);
        osc.frequency.exponentialRampToValueAtTime(86, time + 0.11);
        g.gain.setValueAtTime(0.36, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
        osc.connect(g);
        g.connect(bus);
        osc.start(time);
        osc.stop(time + 0.14);
      } else if (drum === 'hat' && this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6400, time);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
        src.connect(hp);
        hp.connect(g);
        g.connect(bus);
        src.start(time);
        src.stop(time + 0.04);
      }
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  playSlash() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastSlashTime < 0.06) return;
    this.lastSlashTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.05);
    gain.gain.setValueAtTime(0.036, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.056);
  }

  /**
   * Upgraded ASMR Metallic Coin Clink:
   * Layered high bell harmonics + randomized micro-pitch, cleanly throttled >= 45ms
   * so high ASPD sounds like a rich shimmering coin cascade instead of buzzing!
   */
  playCoin(isJackpot = false) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!isJackpot && now - this.lastCoinTime < 0.046) return;

    if (now - this.lastCoinTime < 0.45) {
      this.coinStreak = Math.min(12, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;

    const microJitter = 0.97 + Math.random() * 0.06;
    const pitchMult = (0.94 + (this.coinStreak / 12) * 0.32) * microJitter;
    const baseFreq = (isJackpot ? 1396.9 : 1174.66) * pitchMult; // D6 / F6 metallic chime

    // Fundamental bell tone
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.setValueAtTime(baseFreq * 1.25, now + 0.026);
    g1.gain.setValueAtTime(isJackpot ? 0.085 : 0.044, now);
    g1.gain.exponentialRampToValueAtTime(0.0008, now + (isJackpot ? 0.22 : 0.13));
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + (isJackpot ? 0.24 : 0.14));

    // Metallic overtone harmonic (2.76x bell partial for genuine coin clink sparkle!)
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2.756, now);
    g2.gain.setValueAtTime(isJackpot ? 0.045 : 0.022, now);
    g2.gain.exponentialRampToValueAtTime(0.0005, now + (isJackpot ? 0.12 : 0.075));
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + (isJackpot ? 0.13 : 0.08));
  }

  playPigSpawn() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  playTreasureGoblin() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1318.5, 1760, 2093];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playWaveProc(kind: 'agi' | 'int') {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastWaveTime < 0.085) return;
    this.lastWaveTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'agi' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(kind === 'agi' ? 540 : 840, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'agi' ? 210 : 420, now + 0.13);
    gain.gain.setValueAtTime(0.048, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playStormBolt() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playStomp() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.36);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playBlink() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playEvolution() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  playUpgrade() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.setValueAtTime(780, now + 0.045);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Rich dual-detuned brass Boss War Horn */
  playBossHorn() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.connect(ctx.destination);

    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.detune.setValueAtTime(detune, now);
      osc.frequency.setValueAtTime(146.83, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.72);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + 0.8);
    }
  }

  /** Triumphant Fanfare Chord when a Raid Boss falls! */
  playBossVictory() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440, 587.33, 739.99, 880]; // D major radiant fanfare
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  /** Urgent Red-Circle Telegraph Warning Beep */
  playRedCircleWarning() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.setValueAtTime(660, t + 0.055);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  /** Crisp Perfect Dodge Swoosh + Golden Chime! */
  playPerfectDodge() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Upward airy swoosh
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1680, now + 0.18);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);

    // Sparkling reward triad
    [1046.5, 1318.5, 1567.98].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = 'triangle';
      const t = now + 0.05 + idx * 0.04;
      o.frequency.setValueAtTime(f, t);
      gn.gain.setValueAtTime(0.08, t);
      gn.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(gn);
      gn.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.26);
    });
  }

  /** Crystalline Shield Shatter */
  playShieldShatter() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastShieldShatterTime < 0.12) return;
    this.lastShieldShatterTime = now;

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3600, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.18);
    }

    const osc = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.15);
    g2.gain.setValueAtTime(0.075, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g2);
    g2.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Resonant Golden Bell + Holy Shockwave Knockback for Gate Aegis */
  playGateAegis() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep holy boom
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(180, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.42);
    sg.gain.setValueAtTime(0.22, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.47);

    // Radiant golden bell harmonics
    [587.33, 880, 1174.66].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const t = now + idx * 0.03;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.5);
    });
  }

  /** Base Gate Danger Alarm Chime (throttled every 2.5s) */
  playDangerAlarm() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastAlarmTime < 2.5) return;
    this.lastAlarmTime = now;

    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.18;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.linearRampToValueAtTime(390, t + 0.14);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  /** Early-Wave Rush Heroic Horn + Coin Burst */
  playWaveRush() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playError() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.setValueAtTime(135, now + 0.05);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const sfx = new SfxManager();
