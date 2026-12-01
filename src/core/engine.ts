import { sfx } from '../audio/sfx';
import {
  CHALLENGE_META,
  COURTYARD_BOUNDS,
  CREEP_SPAWN_INTERVAL,
  CREEPS_PER_WAVE,
  DIFFICULTY_PRESETS,
  GAMBLE_COSTS,
  GOLD_MINE_LEVELS,
  GOLD_MINE_POS,
  GOLD_PIG_DURATION,
  GOLD_PIG_MAX_CHARGES,
  GOLD_PIG_RECHARGE_TIME,
  GOLD_PIG_STEAL_MULT,
  GOLDEN_SPOT,
  INITIAL_BASE_HP,
  MAX_ASPD_LV,
  MAX_MULTISHOT_LV,
  MAX_RANGE_LV,
  PRE_GAME_COUNTDOWN,
  RES_TECH_CONFIGS,
  ROAD_WAYPOINTS,
  ROW1_CHALLENGES,
  ROW2_CHALLENGES,
  THIEF_BLINK_PAUSE,
  THIEF_MAX_EVO,
  THIEF_STOMP_CD,
  THIEF_STOMP_RADIUS,
  THIEF_STOMP_STUN,
  TOTAL_WAVES,
  TOWER_CONFIG,
  TOWER_FROST_AURA_COST,
  TOWER_FROST_SLOW,
  TOWER_STORM_BOLT_CD,
  TOWER_STORM_BOLT_COST,
  TOWER_STORM_BOLT_STUN,
  WAVE_DURATION,
} from './constants';
import { formatNumber } from './format';
import {
  computeDerivedStats,
  getArmorReduction,
  getAttackSpeedCost,
  getAttackTechCost,
  getEvoCost,
  getGrowthTechCost,
  getHighShopKillCost,
  getHighShopWoodCost,
  getMultishotTechCost,
  getRangeTechCost,
  getResTechCost,
  getVisualRangeRadius,
} from './formulas';
import type {
  AffixType,
  Afterimage,
  AttackTechTier,
  BulkBuyMode,
  ChallengeKey,
  DerivedStats,
  Enemy,
  EnemyKind,
  FloatingText,
  FlyingCoin,
  GameSpeed,
  GameState,
  GrowthStatKey,
  Particle,
  Projectile,
  ResTechKey,
  RolledAffix,
  Shockwave,
  SlashArc,
  SpriteKey,
} from './types';

// Pool capacities (Zero-GC 60fps pools)
const MAX_ENEMIES = 160;
const MAX_PROJECTILES = 160;
const MAX_FLOATING_TEXTS = 90;
const MAX_FLYING_COINS = 90;
const MAX_SLASH_ARCS = 40;
const MAX_AFTERIMAGES = 16;
const MAX_SHOCKWAVES = 16;
const MAX_PARTICLES = 180;

// HUD coin target in world coordinates (top-left gold display anchor)
const COIN_TARGET_WORLD_X = 92;
const COIN_TARGET_WORLD_Y = 26;

export class GameEngine {
  public state: GameState;
  public derived: DerivedStats;

  // Pre-allocated zero-GC object pools
  public readonly enemies: Enemy[] = [];
  public readonly projectiles: Projectile[] = [];
  public readonly floatingTexts: FloatingText[] = [];
  public readonly flyingCoins: FlyingCoin[] = [];
  public readonly slashArcs: SlashArc[] = [];
  public readonly afterimages: Afterimage[] = [];
  public readonly shockwaves: Shockwave[] = [];
  public readonly particles: Particle[] = [];

  private nextEnemyId = 1;
  private nextAffixId = 1;
  private passiveAccum = 0;
  private autoChallengeTimer = 0;
  private listeners = new Set<() => void>();

  constructor(difficulty = 1) {
    this.initPools();
    this.state = this.createInitialState(difficulty);
    this.derived = computeDerivedStats(this.state);
  }

  private initPools() {
    for (let i = 0; i < MAX_ENEMIES; i++) {
      this.enemies.push({
        id: 0,
        active: false,
        kind: 'creep',
        sprite: 'creep_gnoll',
        name: '',
        x: 0,
        y: 0,
        waypointIndex: 1,
        hp: 0,
        maxHp: 1,
        armor: 0,
        baseSpeed: 60,
        radius: 18,
        scale: 1,
        invulnerable: false,
        lifetime: 0,
        maxLifetime: 0,
        leakDamage: 1,
        hitFlashTimer: 0,
        squashTimer: 0,
        slowTimer: 0,
        slowFactor: 0,
        stunTimer: 0,
        rewardGold: 0,
        rewardWood: 0,
        rewardKills: 1,
        rewardKillsIgnoreEff: false,
        rewardPop: 0,
        rewardCrystals: 0,
        isChallenge: false,
        goldStealMult: 1,
      });
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles.push({
        active: false,
        kind: 'dagger',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        targetId: null,
        damage: 0,
        isCrit: false,
        ignoresArmor: false,
        speed: 450,
        life: 0,
        maxLife: 1,
        hitIds: [],
        stunDuration: 0,
        color: '#fbbf24',
      });
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -36,
        text: '',
        color: '#fde047',
        scale: 1,
        life: 0,
        maxLife: 0.9,
        isCrit: false,
        isGold: false,
      });
    }
    for (let i = 0; i < MAX_FLYING_COINS; i++) {
      this.flyingCoins.push({
        active: false,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        endX: COIN_TARGET_WORLD_X,
        endY: COIN_TARGET_WORLD_Y,
        t: 0,
        duration: 0.65,
        spinOffset: 0,
        size: 7,
        isJackpot: false,
      });
    }
    for (let i = 0; i < MAX_SLASH_ARCS; i++) {
      this.slashArcs.push({
        active: false,
        x: 0,
        y: 0,
        angle: 0,
        radius: 30,
        life: 0,
        maxLife: 0.22,
        color: '#fbbf24',
      });
    }
    for (let i = 0; i < MAX_AFTERIMAGES; i++) {
      this.afterimages.push({
        active: false,
        x: 0,
        y: 0,
        facing: 1,
        sprite: 'thief_base',
        life: 0,
        maxLife: 0.35,
      });
    }
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      this.shockwaves.push({
        active: false,
        x: 0,
        y: 0,
        maxRadius: 150,
        life: 0,
        maxLife: 0.45,
        color: '#f59e0b',
      });
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#fbbf24',
        life: 0,
        maxLife: 0.5,
      });
    }
  }

  private clearPools() {
    for (const e of this.enemies) e.active = false;
    for (const p of this.projectiles) p.active = false;
    for (const ft of this.floatingTexts) ft.active = false;
    for (const c of this.flyingCoins) c.active = false;
    for (const s of this.slashArcs) s.active = false;
    for (const a of this.afterimages) a.active = false;
    for (const sw of this.shockwaves) sw.active = false;
    for (const pt of this.particles) pt.active = false;
  }

  private createInitialState(difficulty: number): GameState {
    return {
      phase: 'countdown',
      difficulty,
      elapsedTime: 0,
      countdownTimer: PRE_GAME_COUNTDOWN,
      wave: 0,
      maxWaves: TOTAL_WAVES,
      waveTimer: PRE_GAME_COUNTDOWN,
      waveCreepsRemaining: 0,
      waveSpawnTimer: 0,
      baseHp: INITIAL_BASE_HP,
      maxBaseHp: INITIAL_BASE_HP,
      speed: 1,
      bulkMode: 1,

      gold: 0,
      wood: 0,
      kills: 0,
      killsFrac: 0,
      pop: 0,
      popTotalEarned: 0,
      maxPop: 60,
      crystals: 0,

      thief: {
        x: GOLDEN_SPOT.x,
        y: GOLDEN_SPOT.y + 42, // Starts just near the mine; blink up into Golden Spot!
        facing: 1,
        evoLevel: 0,
        baseStr: 0,
        baseAgi: 0,
        baseInt: 0,
        attackCooldown: 0,
        blinkPauseTimer: 0,
        attackAnimTimer: 0,
        stompCooldown: 0,
        agiGambleLevel: 0,
        intGambleLevel: 0,
        affixes: [],
        totalGoldStolen: 0,
        totalHits: 0,
      },
      mine: {
        level: 1,
        x: GOLD_MINE_POS.x,
        y: GOLD_MINE_POS.y,
        radius: GOLD_MINE_POS.radius,
        hitFlashTimer: 0,
      },
      towers: [
        {
          id: 1,
          name: TOWER_CONFIG[0].name,
          x: TOWER_CONFIG[0].x,
          y: TOWER_CONFIG[0].y,
          range: TOWER_CONFIG[0].range,
          hasFrostAura: false,
          hasStormBolt: false,
          attackCooldown: 0,
          stormBoltCooldown: 0,
          pulseTimer: 0,
        },
        {
          id: 2,
          name: TOWER_CONFIG[1].name,
          x: TOWER_CONFIG[1].x,
          y: TOWER_CONFIG[1].y,
          range: TOWER_CONFIG[1].range,
          hasFrostAura: false,
          hasStormBolt: false,
          attackCooldown: 0,
          stormBoltCooldown: 0,
          pulseTimer: 0,
        },
      ],
      challenges: {
        cooldowns: {
          gold: 0,
          wood: 0,
          kill: 0,
          pop: 0,
          ogre: 0,
          warlock: 0,
          dreadlord: 0,
          ghoul: 0,
        },
        clears: {
          gold: 0,
          wood: 0,
          kill: 0,
          pop: 0,
          ogre: 0,
          warlock: 0,
          dreadlord: 0,
          ghoul: 0,
        },
        pigCharges: 1, // 1 charge ready to deploy strategically (e.g. at Evo 3+), recharges up to 3!
        pigRechargeTimer: GOLD_PIG_RECHARGE_TIME,
        autoChallenge1: false,
        autoChallenge2: false,
      },
      attrTech: {
        basicAtk: 0,
        advancedAtk: 0,
        superAtk: 0,
        divineAtk: 0,
        attackSpeed: 0,
        attackRange: 0,
        multishot: 0,
        secStr: 0,
        secAgi: 0,
        secInt: 0,
        killStr: 0,
        killAgi: 0,
        killInt: 0,
      },
      resTech: {
        woodPerSec: 0,
        killEfficiency: 0,
        fixedGoldSteal: 0,
        goldBonus: 0,
        physCrit: 0,
        magicCrit: 0,
      },
      highShop: {
        woodPerSecLv: 0,
        killPerSecLv: 0,
      },
      settings: {
        muted: sfx.isMuted(),
        autoEvolve: false,
        showRangeRing: true,
      },
      ampTech: {
        physDmgPct: 0,
        physCritDmgPct: 0,
        agiWaveDmgPct: 0,
        magicDmgPct: 0,
        magicCritDmgPct: 0,
        intWaveDmgPct: 0,
        basicAtkDmgPct: 0,
      },
      tianshuSlots: [
        { slotIndex: 0, skillId: null, level: 0 },
        { slotIndex: 1, skillId: null, level: 0 },
        { slotIndex: 2, skillId: null, level: 0 },
        { slotIndex: 3, skillId: null, level: 0 },
      ],
      equipmentHook: {
        equippedIds: [null, null, null, null, null, null],
        bagGridIds: new Array<string | null>(24).fill(null),
        devouredIds: [],
        autoSortTimer: 10,
      },
      roguelikeHook: {
        talentId: null,
        goldBuffMult: 1,
        goldBuffTimer: 0,
        treasureRerolls: 0,
      },
      archiveHook: {
        gloryPoints: 0,
        bonusAllStatPct: 0,
        bonusAtkPct: 0,
        bonusBaseAtk: 0,
        bonusWoodPerHit: 0,
      },
      goldHudPulse: 0,
      bossWarningText: null,
      bossWarningTimer: 0,
      toastText: null,
      toastTimer: 0,
      selectedWorldEntity: null,
      activePig: { active: false, remaining: 0, maxLifetime: GOLD_PIG_DURATION },
      enemiesAlive: 0,
      totalKillsCount: 0,
      bossesLeaked: 0,
    };
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public notify() {
    this.derived = computeDerivedStats(this.state);
    for (const fn of this.listeners) fn();
  }

  private showToast(msg: string) {
    this.state.toastText = msg;
    this.state.toastTimer = 2.4;
  }

  public getDifficultyPreset() {
    return (
      DIFFICULTY_PRESETS.find((d) => d.n === this.state.difficulty) ?? {
        n: this.state.difficulty,
        label: `N${this.state.difficulty}`,
        desc: '',
        hpMult: Math.pow(1.45, this.state.difficulty - 1),
        armorBonus: (this.state.difficulty - 1) * 3,
        crystalUnlocked: this.state.difficulty >= 6,
      }
    );
  }

  // ============================================================
  // Fixed-step Simulation Tick (supports 1x / 2x / 3x cleanly)
  // ============================================================
  public update(realDt: number) {
    const clampedReal = Math.min(realDt, 0.1);
    const { state } = this;

    // UI timers run in real-time
    if (state.goldHudPulse > 0) state.goldHudPulse = Math.max(0, state.goldHudPulse - clampedReal * 4.5);
    if (state.bossWarningTimer > 0) {
      state.bossWarningTimer -= clampedReal;
      if (state.bossWarningTimer <= 0) state.bossWarningText = null;
    }
    if (state.toastTimer > 0) {
      state.toastTimer -= clampedReal;
      if (state.toastTimer <= 0) state.toastText = null;
    }

    if (state.phase === 'victory' || state.phase === 'defeat') {
      this.updateVfx(clampedReal);
      return;
    }

    // Sub-step by speed multiplier so 3x speed maintains identical physics & combat fidelity
    const steps = state.speed;
    const dt = clampedReal;
    for (let s = 0; s < steps; s++) {
      this.simStep(dt);
    }
    this.updateVfx(clampedReal * (1 + (state.speed - 1) * 0.45));
  }

  private simStep(dt: number) {
    const { state } = this;
    state.elapsedTime += dt;
    this.derived = computeDerivedStats(state);

    // 1. Pre-game 15s countdown (classic trick: passive gold/wood, mine stealing & challenge CDs already tick!)
    if (state.phase === 'countdown') {
      state.countdownTimer -= dt;
      state.waveTimer = Math.max(0, state.countdownTimer);
      if (state.countdownTimer <= 0) {
        state.phase = 'playing';
        this.startNextWave();
      }
    } else if (state.phase === 'playing') {
      this.updateWaveSpawner(dt);
    }

    // 2. Passive currencies & stat growth
    this.updatePassives(dt);

    // 3. Challenge cooldowns, Gold Pig recharge, Auto-Challenge 1 & 2, Auto-Evolve
    this.updateChallengesAndAutomation(dt);

    // 4. Thief combat
    this.updateThief(dt);

    // 5. Guard Towers (Frost Aura + Storm Bolt + Arrows)
    this.updateTowers(dt);

    // 6. Projectiles & Energy Waves
    this.updateProjectiles(dt);

    // 7. Enemies movement, timers, leaks
    this.updateEnemies(dt);

    // 8. Check Victory after Wave 40 cleared
    if (
      state.phase === 'playing' &&
      state.wave >= state.maxWaves &&
      state.waveCreepsRemaining <= 0 &&
      state.enemiesAlive === 0
    ) {
      state.phase = 'victory';
      sfx.playEvolution();
      this.notify();
    }
  }

  private updatePassives(dt: number) {
    const { state, derived } = this;
    state.gold += derived.passiveGoldPerSec * dt;
    state.wood += derived.passiveWoodPerSec * dt;

    if (derived.passiveKillsPerSec > 0) {
      state.killsFrac += derived.passiveKillsPerSec * dt;
      if (state.killsFrac >= 1) {
        const gain = Math.floor(state.killsFrac);
        state.killsFrac -= gain;
        state.kills += gain;
      }
    }

    if (derived.secStrRate > 0) state.thief.baseStr += derived.secStrRate * dt;
    if (derived.secAgiRate > 0) state.thief.baseAgi += derived.secAgiRate * dt;
    if (derived.secIntRate > 0) state.thief.baseInt += derived.secIntRate * dt;

    if (state.roguelikeHook.goldBuffTimer > 0) {
      state.roguelikeHook.goldBuffTimer = Math.max(0, state.roguelikeHook.goldBuffTimer - dt);
      if (state.roguelikeHook.goldBuffTimer === 0) state.roguelikeHook.goldBuffMult = 1;
    }

    this.passiveAccum += dt;
    if (this.passiveAccum >= 0.2) {
      this.passiveAccum = 0;
      // Auto-evolve check
      if (state.settings.autoEvolve && state.thief.evoLevel < THIEF_MAX_EVO) {
        const cost = getEvoCost(state.thief.evoLevel + 1);
        if (state.wood >= cost.wood && state.gold >= cost.gold) {
          this.evolveThief(true);
        }
      }
    }
  }

  private updateWaveSpawner(dt: number) {
    const { state } = this;

    // Spawn remaining creeps in current wave
    if (state.waveCreepsRemaining > 0) {
      state.waveSpawnTimer -= dt;
      if (state.waveSpawnTimer <= 0) {
        state.waveSpawnTimer += CREEP_SPAWN_INTERVAL;
        state.waveCreepsRemaining--;
        this.spawnWaveCreep(state.wave);
        // Spawn Stage BOSS or Final BOSS alongside last creep of boss wave
        if (state.waveCreepsRemaining === 0 && state.wave % 5 === 0) {
          this.spawnWaveBoss(state.wave);
        }
      }
    }

    // Next wave timer
    if (state.wave < state.maxWaves) {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        this.startNextWave();
      }
    } else {
      state.waveTimer = 0;
    }
  }

  private startNextWave() {
    const { state } = this;
    if (state.wave >= state.maxWaves) return;
    state.wave++;
    state.waveCreepsRemaining = CREEPS_PER_WAVE;
    state.waveSpawnTimer = 0.25;
    state.waveTimer = state.wave < state.maxWaves ? WAVE_DURATION : 0;

    if (state.wave === 40) {
      state.bossWarningText = '第40波 · 终极魔尊降临（漏掉-32生命！）';
      state.bossWarningTimer = 5.0;
      sfx.playBossHorn();
    } else if (state.wave % 5 === 0) {
      state.bossWarningText = `第${state.wave}波 · 阶段BOSS即将来袭（漏掉-10生命）`;
      state.bossWarningTimer = 4.0;
      sfx.playBossHorn();
    }
    this.notify();
  }

  private spawnWaveCreep(wave: number) {
    const preset = this.getDifficultyPreset();
    // Smooth exponential HP curve tuned to N1..N20 progression
    const baseHp = 95 * Math.pow(1.29, wave - 1) * preset.hpMult;
    const armor = Math.floor(wave * 1.15 + preset.armorBonus);
    const sprites: SpriteKey[] = ['creep_gnoll', 'creep_gnoll', 'boss_demon'];
    const sprite = wave >= 25 && wave % 2 === 0 ? sprites[2] : 'creep_gnoll';

    this.allocEnemy({
      kind: 'creep',
      sprite,
      name: `第${wave}波魔怪`,
      hp: baseHp,
      armor,
      baseSpeed: 58 + Math.min(26, wave * 0.55),
      radius: 17,
      scale: wave >= 25 ? 0.92 : 0.86,
      invulnerable: false,
      lifetime: 0,
      leakDamage: 1,
      rewardGold: Math.round(35 * Math.pow(1.16, wave - 1)),
      rewardWood: 0,
      rewardKills: 1,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 0,
      isChallenge: false,
      goldStealMult: 1,
    });
  }

  private spawnWaveBoss(wave: number) {
    const preset = this.getDifficultyPreset();
    const isFinal = wave === TOTAL_WAVES;
    const baseHp = 95 * Math.pow(1.29, wave - 1) * preset.hpMult * (isFinal ? 48 : 22);
    const armor = Math.floor(wave * 2.2 + preset.armorBonus * 1.5 + (isFinal ? 30 : 8));

    this.allocEnemy({
      kind: isFinal ? 'final_boss' : 'stage_boss',
      sprite: isFinal ? 'beast_mammoth' : 'boss_demon',
      name: isFinal ? '终极霜魔巨兽' : `第${wave}波 恐惧领主`,
      hp: baseHp,
      armor,
      baseSpeed: isFinal ? 40 : 45,
      radius: isFinal ? 30 : 25,
      scale: isFinal ? 1.48 : 1.28,
      invulnerable: false,
      lifetime: 0,
      leakDamage: isFinal ? 32 : 10,
      rewardGold: Math.round(12_000 * Math.pow(1.32, wave / 5)),
      rewardWood: Math.round(150 * (wave / 5)),
      rewardKills: 15,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: preset.crystalUnlocked ? Math.round(25 * (wave / 5)) : 0,
      isChallenge: false,
      goldStealMult: 1.5,
    });
  }

  private updateChallengesAndAutomation(dt: number) {
    const { challenges } = this.state;

    // Tick individual challenge cooldowns
    const keys = Object.keys(challenges.cooldowns) as ChallengeKey[];
    for (const k of keys) {
      if (challenges.cooldowns[k] > 0) {
        challenges.cooldowns[k] = Math.max(0, challenges.cooldowns[k] - dt);
      }
    }

    // Gold Pig recharge (240s per charge, stores up to 3 charges!)
    if (challenges.pigCharges < GOLD_PIG_MAX_CHARGES) {
      challenges.pigRechargeTimer -= dt;
      if (challenges.pigRechargeTimer <= 0) {
        challenges.pigCharges++;
        challenges.pigRechargeTimer =
          challenges.pigCharges < GOLD_PIG_MAX_CHARGES ? GOLD_PIG_RECHARGE_TIME : 0;
        this.showToast(`金猪充能就绪！当前次数: ${challenges.pigCharges}/${GOLD_PIG_MAX_CHARGES}`);
        sfx.playCoin(true);
      }
    }

    // Auto-Challenge 1 & 2 loop
    this.autoChallengeTimer += dt;
    if (this.autoChallengeTimer >= 0.65) {
      this.autoChallengeTimer = 0;
      if (challenges.autoChallenge1) {
        for (const k of ROW1_CHALLENGES) {
          if (k === 'pop' && this.state.popTotalEarned >= this.state.maxPop) continue;
          if (challenges.cooldowns[k] <= 0) {
            this.triggerChallenge(k, true);
            break; // 1 spawn per tick so it feels rhythmic
          }
        }
      }
      if (challenges.autoChallenge2) {
        for (const k of ROW2_CHALLENGES) {
          if (challenges.cooldowns[k] <= 0) {
            this.triggerChallenge(k, true);
            break;
          }
        }
      }
    }
  }

  private updateThief(dt: number) {
    const { state, derived } = this;
    const { thief, mine } = state;

    if (thief.stompCooldown > 0) thief.stompCooldown = Math.max(0, thief.stompCooldown - dt);
    if (thief.attackAnimTimer > 0) thief.attackAnimTimer = Math.max(0, thief.attackAnimTimer - dt);
    if (mine.hitFlashTimer > 0) mine.hitFlashTimer = Math.max(0, mine.hitFlashTimer - dt);

    if (thief.blinkPauseTimer > 0) {
      thief.blinkPauseTimer = Math.max(0, thief.blinkPauseTimer - dt);
      return;
    }

    thief.attackCooldown -= dt;
    if (thief.attackCooldown > 0) return;

    const rangePx = getVisualRangeRadius(derived.attackRange);

    // Gather all enemies within range, prioritizing Golden Pig > Boss > Furthest along track
    const inRange: Enemy[] = [];
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      const d = Math.hypot(e.x - thief.x, e.y - thief.y);
      if (d <= rangePx + e.radius) {
        inRange.push(e);
      }
    }

    inRange.sort((a, b) => {
      if (a.kind === 'gold_pig' && b.kind !== 'gold_pig') return -1;
      if (b.kind === 'gold_pig' && a.kind !== 'gold_pig') return 1;
      const aBoss = a.kind === 'final_boss' || a.kind === 'stage_boss';
      const bBoss = b.kind === 'final_boss' || b.kind === 'stage_boss';
      if (aBoss && !bBoss) return -1;
      if (bBoss && !aBoss) return 1;
      return b.waypointIndex - a.waypointIndex;
    });

    const maxTargets = derived.multishotTargets;
    const chosen = inRange.slice(0, maxTargets);
    const mineDist = Math.hypot(mine.x - thief.x, mine.y - thief.y);
    const canHitMine = mineDist <= rangePx + mine.radius;

    // Can hit enemies + optionally Gold Mine if slots remain (single mine never stacks multiple hits!)
    const hitMine = canHitMine && chosen.length < maxTargets;

    if (chosen.length === 0 && !hitMine) {
      thief.attackCooldown = 0.06;
      return;
    }

    // Execute Attack!
    thief.attackCooldown = 1 / Math.max(0.2, derived.attacksPerSec);
    thief.attackAnimTimer = 0.14; // Triggers squash & stretch (scaleX=1.25, scaleY=0.80)
    sfx.playSlash();

    // Face primary target
    const firstX = chosen.length > 0 ? chosen[0].x : mine.x;
    const firstY = chosen.length > 0 ? chosen[0].y : mine.y;
    thief.facing = firstX >= thief.x ? 1 : -1;
    const primaryAngle = Math.atan2(firstY - thief.y, firstX - thief.x);

    // Golden crescent slash arc
    this.spawnSlashArc(
      thief.x + Math.cos(primaryAngle) * 20,
      thief.y + Math.sin(primaryAngle) * 20,
      primaryAngle,
      thief.evoLevel >= 6 ? '#fde047' : '#f59e0b'
    );

    // Attack each enemy target independently (each triggers Gold Steal & Wood-on-hit!)
    for (let i = 0; i < chosen.length; i++) {
      const target = chosen[i];
      this.spawnProjectile({
        kind: 'dagger',
        x: thief.x,
        y: thief.y - 6,
        targetId: target.id,
        angle: Math.atan2(target.y - thief.y, target.x - thief.x),
        damage: derived.totalAtk * (1 + state.ampTech.basicAtkDmgPct),
        isCrit: false,
        ignoresArmor: false,
        speed: 820,
        maxLife: 0.7,
        stunDuration: 0,
        color: thief.evoLevel >= 6 ? '#fde047' : '#e2e8f0',
      });
    }

    // Attack Gold Mine (1 hit only — multishot does NOT stack on a single mine!)
    if (hitMine) {
      this.spawnProjectile({
        kind: 'dagger',
        x: thief.x,
        y: thief.y - 6,
        targetId: -1, // -1 denotes Gold Mine
        angle: Math.atan2(mine.y - thief.y, mine.x - thief.x),
        damage: 0,
        isCrit: false,
        ignoresArmor: true,
        speed: 820,
        maxLife: 0.7,
        stunDuration: 0,
        color: '#fbbf24',
      });
    }

    // AGI > 0: 10% chance to fire 5 fan-shaped Physical Energy Waves (AGI * 10, ignores armor!)
    if (derived.totalAgi > 0 && Math.random() < 0.1) {
      this.fireEnergyWaveFan('agi_wave', primaryAngle, derived.agiWaveDamage);
      sfx.playWaveProc('agi');
    }

    // INT > 0: 10% chance to fire 5 fan-shaped Arcane Energy Waves (INT * 10, ignores armor!)
    if (derived.totalInt > 0 && Math.random() < 0.1) {
      this.fireEnergyWaveFan('int_wave', primaryAngle, derived.intWaveDamage);
      sfx.playWaveProc('int');
    }
  }

  private fireEnergyWaveFan(kind: 'agi_wave' | 'int_wave', centerAngle: number, baseDmg: number) {
    const { thief } = this.state;
    const { derived } = this;
    const isPhys = kind === 'agi_wave';
    const critChance = isPhys ? derived.physCritChance : derived.magicCritChance;
    const critMult = isPhys ? derived.physCritMult : derived.magicCritMult;

    const fanAngles = [-0.42, -0.21, 0, 0.21, 0.42];
    for (const offset of fanAngles) {
      const isCrit = Math.random() < critChance;
      const dmg = baseDmg * (isCrit ? critMult : 1);
      const a = centerAngle + offset;
      this.spawnProjectile({
        kind,
        x: thief.x,
        y: thief.y - 4,
        targetId: null,
        angle: a,
        damage: dmg,
        isCrit,
        ignoresArmor: true, // CRITICAL GDD RULE: ignores armor completely!
        speed: isPhys ? 470 : 430,
        maxLife: 0.95,
        stunDuration: 0,
        color: isPhys ? '#fb923c' : '#38bdf8',
      });
    }
  }

  private updateTowers(dt: number) {
    const { towers } = this.state;

    for (let tIdx = 0; tIdx < towers.length; tIdx++) {
      const tower = towers[tIdx];
      tower.pulseTimer += dt;
      if (tower.attackCooldown > 0) tower.attackCooldown -= dt;
      if (tower.stormBoltCooldown > 0) tower.stormBoltCooldown -= dt;

      // 1. Frost Aura (-45% move speed to all enemies in tower range)
      if (tower.hasFrostAura) {
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active) continue;
          const d = Math.hypot(e.x - tower.x, e.y - tower.y);
          if (d <= tower.range) {
            e.slowTimer = Math.max(e.slowTimer, 0.35);
            e.slowFactor = TOWER_FROST_SLOW;
          }
        }
      }

      // Find best target in tower range
      let best: Enemy | null = null;
      let bestScore = -1;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        const d = Math.hypot(e.x - tower.x, e.y - tower.y);
        if (d > tower.range) continue;
        let score = e.waypointIndex * 100;
        if (e.kind === 'final_boss' || e.kind === 'stage_boss') score += 5000;
        else if (e.kind === 'gold_pig') score += 4500;
        if (e.stunTimer <= 0) score += 800; // Prefer unstunned targets so 2 towers alternate stun!
        if (score > bestScore) {
          bestScore = score;
          best = e;
        }
      }

      if (!best) continue;

      // 2. Storm Bolt (2.5s stun, 6s CD)
      if (tower.hasStormBolt && tower.stormBoltCooldown <= 0) {
        tower.stormBoltCooldown = TOWER_STORM_BOLT_CD;
        sfx.playStormBolt();
        this.spawnProjectile({
          kind: 'storm_bolt',
          x: tower.x,
          y: tower.y - 24,
          targetId: best.id,
          angle: Math.atan2(best.y - tower.y, best.x - tower.x),
          damage: Math.max(250, this.derived.totalAtk * 0.4),
          isCrit: false,
          ignoresArmor: true,
          speed: 520,
          maxLife: 1.2,
          stunDuration: TOWER_STORM_BOLT_STUN,
          color: '#facc15',
        });
      }

      // 3. Regular Guard Arrow
      if (tower.attackCooldown <= 0) {
        tower.attackCooldown = 0.9;
        this.spawnProjectile({
          kind: 'tower_arrow',
          x: tower.x,
          y: tower.y - 22,
          targetId: best.id,
          angle: Math.atan2(best.y - tower.y, best.x - tower.x),
          damage: 35 + this.state.wave * 25,
          isCrit: false,
          ignoresArmor: false,
          speed: 620,
          maxLife: 1.0,
          stunDuration: 0,
          color: tower.hasFrostAura ? '#38bdf8' : '#cbd5e1',
        });
      }
    }
  }

  private updateProjectiles(dt: number) {
    const { mine } = this.state;

    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      if (p.kind === 'agi_wave' || p.kind === 'int_wave') {
        // Piercing directional energy wave (ignores armor!)
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        for (let j = 0; j < this.enemies.length; j++) {
          const e = this.enemies[j];
          if (!e.active || e.invulnerable) continue;
          if (p.hitIds.includes(e.id)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d <= e.radius + 16) {
            p.hitIds.push(e.id);
            this.applyDamageToEnemy(e, p.damage, true, p.isCrit, p.kind === 'agi_wave' ? '#fb923c' : '#38bdf8');
          }
        }
        continue;
      }

      // Homing projectile (dagger, tower_arrow, storm_bolt)
      if (p.targetId === -1) {
        // Homing to Gold Mine
        const dx = mine.x - p.x;
        const dy = mine.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= p.speed * dt + 18) {
          p.active = false;
          this.onThiefHitMine();
        } else {
          p.x += (dx / dist) * p.speed * dt;
          p.y += (dy / dist) * p.speed * dt;
          p.angle = Math.atan2(dy, dx);
        }
        continue;
      }

      const target = this.findEnemyById(p.targetId);
      if (!target) {
        p.active = false;
        continue;
      }

      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= p.speed * dt + target.radius * 0.75) {
        p.active = false;
        if (p.kind === 'dagger') {
          this.onThiefHitEnemy(target, p.damage);
        } else if (p.kind === 'storm_bolt') {
          target.stunTimer = Math.max(target.stunTimer, p.stunDuration);
          this.spawnShockwave(target.x, target.y, 48, '#facc15');
          this.spawnFloatingText(target.x, target.y - 28, '眩晕 2.5s!', '#fde047', 1.0, false, false);
          if (!target.invulnerable) {
            this.applyDamageToEnemy(target, p.damage, true, false, '#facc15');
          }
        } else {
          if (!target.invulnerable) {
            this.applyDamageToEnemy(target, p.damage, false, false, '#cbd5e1');
          }
        }
      } else {
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
        p.angle = Math.atan2(dy, dx);
      }
    }
  }

  private onThiefHitMine() {
    const { state, derived } = this;
    const stolen = derived.goldStealMine;
    state.gold += stolen;
    state.thief.totalGoldStolen += stolen;
    state.thief.totalHits++;
    state.mine.hitFlashTimer = 0.07;

    if (derived.woodPerHit > 0) {
      state.wood += derived.woodPerHit * (1 + derived.woodBonusPct);
    }

    sfx.playCoin(false);
    this.spawnFloatingText(
      state.mine.x + (Math.random() - 0.5) * 28,
      state.mine.y - 24,
      `+${formatNumber(stolen)}`,
      '#fde047',
      0.95,
      false,
      true
    );
    this.spawnFlyingCoin(state.mine.x, state.mine.y - 12, false);
    this.spawnBurstParticles(state.mine.x, state.mine.y - 8, '#fbbf24', 3);
  }

  private onThiefHitEnemy(enemy: Enemy, rawWhiteDmg: number) {
    const { state, derived } = this;
    state.thief.totalHits++;

    // 1. Gold Steal (Golden Pig = 30x!)
    const isPig = enemy.kind === 'gold_pig';
    const stolen = isPig
      ? derived.goldStealPig
      : Math.max(1, Math.round(derived.goldStealCreep * enemy.goldStealMult));

    state.gold += stolen;
    state.thief.totalGoldStolen += stolen;

    if (derived.woodPerHit > 0) {
      state.wood += derived.woodPerHit * (1 + derived.woodBonusPct);
    }

    enemy.hitFlashTimer = 0.045; // 40ms crisp white Hit-Flash
    enemy.squashTimer = 0.09;

    sfx.playCoin(isPig);

    if (isPig) {
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 32,
        enemy.y - 30,
        `+${formatNumber(stolen)}`,
        '#fef08a',
        1.25,
        true,
        true
      );
      this.spawnFlyingCoin(enemy.x, enemy.y - 14, true);
      this.spawnFlyingCoin(enemy.x + 8, enemy.y - 8, true);
      this.spawnBurstParticles(enemy.x, enemy.y, '#fde047', 6);
    } else {
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 20,
        enemy.y - 22,
        `+${formatNumber(stolen)}`,
        '#fde047',
        0.88,
        false,
        true
      );
      if (Math.random() < 0.55) {
        this.spawnFlyingCoin(enemy.x, enemy.y - 8, false);
      }
    }

    // 2. White basic attack damage (subject to Armor Reduction!)
    if (!enemy.invulnerable) {
      this.applyDamageToEnemy(enemy, rawWhiteDmg, false, false, '#ffffff');
    }
  }

  private applyDamageToEnemy(
    enemy: Enemy,
    damage: number,
    ignoresArmor: boolean,
    isCrit: boolean,
    color: string
  ) {
    if (!enemy.active || enemy.invulnerable) return;
    const finalDmg = ignoresArmor
      ? damage
      : damage * (1 - getArmorReduction(enemy.armor));

    enemy.hp -= finalDmg;
    enemy.hitFlashTimer = 0.045;
    enemy.squashTimer = 0.08;

    if (ignoresArmor || isCrit) {
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 24,
        enemy.y - 12,
        `${isCrit ? '暴击 ' : ''}${formatNumber(finalDmg)}`,
        isCrit ? '#f87171' : color,
        isCrit ? 1.15 : 0.9,
        isCrit,
        false
      );
    }

    if (enemy.hp <= 0) {
      this.onEnemyKilled(enemy);
    }
  }

  private onEnemyKilled(enemy: Enemy) {
    const { state, derived } = this;
    enemy.active = false;
    state.totalKillsCount++;

    // Rewards
    if (enemy.rewardGold > 0) {
      state.gold += enemy.rewardGold;
      this.spawnFlyingCoin(enemy.x, enemy.y, enemy.rewardGold >= 10_000);
    }
    if (enemy.rewardWood > 0) {
      const woodGain = Math.round(enemy.rewardWood * (1 + derived.woodBonusPct));
      state.wood += woodGain;
      this.spawnFloatingText(enemy.x, enemy.y - 28, `+${formatNumber(woodGain)}木`, '#4ade80', 1.0, false, false);
    }
    if (enemy.rewardKills > 0) {
      // CRITICAL GDD RULE: Kill Challenge (+50) ignores killEfficiencyPct!
      const mult = enemy.rewardKillsIgnoreEff ? 1 : 1 + derived.killEfficiencyPct;
      const gain = enemy.rewardKills * mult;
      state.killsFrac += gain;
      const whole = Math.floor(state.killsFrac);
      if (whole > 0) {
        state.kills += whole;
        state.killsFrac -= whole;
      }
      if (enemy.rewardKills >= 10) {
        this.spawnFloatingText(enemy.x, enemy.y - 40, `+${Math.round(gain)}杀敌`, '#f87171', 1.0, false, false);
      }
    }
    if (enemy.rewardPop > 0 && state.popTotalEarned < state.maxPop) {
      const add = Math.min(enemy.rewardPop, state.maxPop - state.popTotalEarned);
      state.pop += add;
      state.popTotalEarned += add;
      this.spawnFloatingText(enemy.x, enemy.y - 42, `+${add}人口`, '#60a5fa', 1.05, true, false);
    }
    if (enemy.rewardCrystals > 0) {
      state.crystals += enemy.rewardCrystals;
      this.spawnFloatingText(enemy.x, enemy.y - 52, `+${enemy.rewardCrystals}水晶`, '#c084fc', 1.05, true, false);
    }
    if (enemy.rewardStatType && enemy.rewardStatAmount) {
      const amt = enemy.rewardStatAmount;
      if (enemy.rewardStatType === 'str' || enemy.rewardStatType === 'all') state.thief.baseStr += amt;
      if (enemy.rewardStatType === 'agi' || enemy.rewardStatType === 'all') state.thief.baseAgi += amt;
      if (enemy.rewardStatType === 'int' || enemy.rewardStatType === 'all') state.thief.baseInt += amt;
    }

    // Per-kill STR/AGI/INT growth tech
    if (derived.killStrGain > 0) state.thief.baseStr += derived.killStrGain;
    if (derived.killAgiGain > 0) state.thief.baseAgi += derived.killAgiGain;
    if (derived.killIntGain > 0) state.thief.baseInt += derived.killIntGain;

    this.spawnBurstParticles(enemy.x, enemy.y, enemy.isChallenge ? '#c084fc' : '#f87171', 8);
  }

  private updateEnemies(dt: number) {
    const { state } = this;
    let aliveCount = 0;
    let pigActive = false;
    let pigRemaining = 0;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;

      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      if (e.squashTimer > 0) e.squashTimer = Math.max(0, e.squashTimer - dt);
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer === 0) e.slowFactor = 0;
      }
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

      // Golden Pig 30s lifetime
      if (e.kind === 'gold_pig') {
        e.lifetime -= dt;
        if (e.lifetime <= 0) {
          e.active = false;
          this.spawnBurstParticles(e.x, e.y, '#fde047', 16);
          this.showToast('无敌金猪时间结束，满载而归！');
          continue;
        }
        pigActive = true;
        pigRemaining = Math.max(pigRemaining, e.lifetime);
      }

      aliveCount++;

      // Move along waypoints if not stunned
      if (e.stunTimer <= 0) {
        const speed = e.baseSpeed * (1 - e.slowFactor);
        const wp = ROAD_WAYPOINTS[e.waypointIndex];
        if (wp) {
          const dx = wp.x - e.x;
          const dy = wp.y - e.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= speed * dt) {
            e.x = wp.x;
            e.y = wp.y;
            e.waypointIndex++;
            if (e.waypointIndex >= ROAD_WAYPOINTS.length) {
              // Loop Golden Pig so player gets full 30s if it reaches end, otherwise leak!
              if (e.kind === 'gold_pig') {
                e.waypointIndex = 1;
                e.x = ROAD_WAYPOINTS[0].x;
                e.y = ROAD_WAYPOINTS[0].y;
              } else {
                this.onEnemyLeaked(e);
                aliveCount--;
              }
            }
          } else {
            e.x += (dx / dist) * speed * dt;
            e.y += (dy / dist) * speed * dt;
          }
        }
      }
    }

    state.enemiesAlive = aliveCount;
    state.activePig.active = pigActive;
    state.activePig.remaining = pigRemaining;
  }

  private onEnemyLeaked(enemy: Enemy) {
    const { state } = this;
    enemy.active = false;

    if (enemy.leakDamage <= 0) return;

    state.baseHp = Math.max(0, state.baseHp - enemy.leakDamage);
    if (enemy.kind === 'stage_boss' || enemy.kind === 'final_boss') {
      state.bossesLeaked++;
      this.showToast(
        enemy.kind === 'final_boss'
          ? '终极BOSS突破防线！基地沦陷 (-32生命)'
          : `阶段BOSS逃脱！扣除 ${enemy.leakDamage} 点基地生命 (剩余 ${state.baseHp}/${state.maxBaseHp})`
      );
    }

    if (state.baseHp <= 0) {
      state.phase = 'defeat';
      sfx.playBossHorn();
      this.notify();
    }
  }

  private updateVfx(dt: number) {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const f = this.floatingTexts[i];
      if (!f.active) continue;
      f.life += dt;
      f.y += f.vy * dt;
      f.vy *= 0.96;
      if (f.life >= f.maxLife) f.active = false;
    }

    for (let i = 0; i < this.flyingCoins.length; i++) {
      const c = this.flyingCoins[i];
      if (!c.active) continue;
      c.t += dt / c.duration;
      if (c.t >= 1) {
        c.active = false;
        this.state.goldHudPulse = 1.0; // Triggers top HUD 1.0 -> 1.22 -> 1.0 pulse!
      }
    }

    for (let i = 0; i < this.slashArcs.length; i++) {
      const s = this.slashArcs[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) s.active = false;
    }

    for (let i = 0; i < this.afterimages.length; i++) {
      const a = this.afterimages[i];
      if (!a.active) continue;
      a.life += dt;
      if (a.life >= a.maxLife) a.active = false;
    }

    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.life += dt;
      if (sw.life >= sw.maxLife) sw.active = false;
    }

    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life >= pt.maxLife) pt.active = false;
    }
  }

  // ============================================================
  // Pool Allocators
  // ============================================================
  private allocEnemy(cfg: {
    kind: EnemyKind;
    sprite: SpriteKey;
    name: string;
    hp: number;
    armor: number;
    baseSpeed: number;
    radius: number;
    scale: number;
    invulnerable: boolean;
    lifetime: number;
    leakDamage: number;
    rewardGold: number;
    rewardWood: number;
    rewardKills: number;
    rewardKillsIgnoreEff: boolean;
    rewardPop: number;
    rewardCrystals: number;
    rewardStatType?: 'str' | 'agi' | 'int' | 'all';
    rewardStatAmount?: number;
    isChallenge: boolean;
    goldStealMult: number;
    startX?: number;
    startY?: number;
    startWaypoint?: number;
  }): Enemy | null {
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) {
        e.id = this.nextEnemyId++;
        e.active = true;
        e.kind = cfg.kind;
        e.sprite = cfg.sprite;
        e.name = cfg.name;
        e.x = cfg.startX ?? ROAD_WAYPOINTS[0].x;
        e.y = cfg.startY ?? ROAD_WAYPOINTS[0].y;
        e.waypointIndex = cfg.startWaypoint ?? 1;
        e.hp = cfg.hp;
        e.maxHp = cfg.hp;
        e.armor = cfg.armor;
        e.baseSpeed = cfg.baseSpeed;
        e.radius = cfg.radius;
        e.scale = cfg.scale;
        e.invulnerable = cfg.invulnerable;
        e.lifetime = cfg.lifetime;
        e.maxLifetime = cfg.lifetime;
        e.leakDamage = cfg.leakDamage;
        e.hitFlashTimer = 0;
        e.squashTimer = 0;
        e.slowTimer = 0;
        e.slowFactor = 0;
        e.stunTimer = 0;
        e.rewardGold = cfg.rewardGold;
        e.rewardWood = cfg.rewardWood;
        e.rewardKills = cfg.rewardKills;
        e.rewardKillsIgnoreEff = cfg.rewardKillsIgnoreEff;
        e.rewardPop = cfg.rewardPop;
        e.rewardCrystals = cfg.rewardCrystals;
        e.rewardStatType = cfg.rewardStatType;
        e.rewardStatAmount = cfg.rewardStatAmount;
        e.isChallenge = cfg.isChallenge;
        e.goldStealMult = cfg.goldStealMult;
        return e;
      }
    }
    return null;
  }

  private findEnemyById(id: number | null): Enemy | null {
    if (id === null || id <= 0) return null;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.active && e.id === id) return e;
    }
    return null;
  }

  private spawnProjectile(cfg: {
    kind: Projectile['kind'];
    x: number;
    y: number;
    targetId: number | null;
    angle: number;
    damage: number;
    isCrit: boolean;
    ignoresArmor: boolean;
    speed: number;
    maxLife: number;
    stunDuration: number;
    color: string;
  }) {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) {
        p.active = true;
        p.kind = cfg.kind;
        p.x = cfg.x;
        p.y = cfg.y;
        p.angle = cfg.angle;
        p.vx = Math.cos(cfg.angle) * cfg.speed;
        p.vy = Math.sin(cfg.angle) * cfg.speed;
        p.targetId = cfg.targetId;
        p.damage = cfg.damage;
        p.isCrit = cfg.isCrit;
        p.ignoresArmor = cfg.ignoresArmor;
        p.speed = cfg.speed;
        p.life = 0;
        p.maxLife = cfg.maxLife;
        p.hitIds.length = 0;
        p.stunDuration = cfg.stunDuration;
        p.color = cfg.color;
        return;
      }
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale: number,
    isCrit: boolean,
    isGold: boolean
  ) {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const f = this.floatingTexts[i];
      if (!f.active) {
        f.active = true;
        f.x = x;
        f.y = y;
        f.vy = isCrit ? -58 : -40;
        f.text = text;
        f.color = color;
        f.scale = scale;
        f.life = 0;
        f.maxLife = isCrit ? 1.05 : 0.8;
        f.isCrit = isCrit;
        f.isGold = isGold;
        return;
      }
    }
  }

  private spawnFlyingCoin(x: number, y: number, isJackpot: boolean) {
    for (let i = 0; i < this.flyingCoins.length; i++) {
      const c = this.flyingCoins[i];
      if (!c.active) {
        c.active = true;
        c.startX = x;
        c.startY = y;
        c.ctrlX = x + (Math.random() - 0.5) * 180;
        c.ctrlY = Math.min(y, COIN_TARGET_WORLD_Y) - 60 - Math.random() * 90;
        c.endX = COIN_TARGET_WORLD_X;
        c.endY = COIN_TARGET_WORLD_Y;
        c.t = 0;
        c.duration = isJackpot ? 0.62 : 0.72;
        c.spinOffset = Math.random() * Math.PI * 2;
        c.size = isJackpot ? 9 : 7;
        c.isJackpot = isJackpot;
        return;
      }
    }
  }

  private spawnSlashArc(x: number, y: number, angle: number, color: string) {
    for (let i = 0; i < this.slashArcs.length; i++) {
      const s = this.slashArcs[i];
      if (!s.active) {
        s.active = true;
        s.x = x;
        s.y = y;
        s.angle = angle;
        s.radius = 30;
        s.life = 0;
        s.maxLife = 0.2;
        s.color = color;
        return;
      }
    }
  }

  private spawnAfterimage(x: number, y: number, facing: 1 | -1, sprite: SpriteKey) {
    for (let i = 0; i < this.afterimages.length; i++) {
      const a = this.afterimages[i];
      if (!a.active) {
        a.active = true;
        a.x = x;
        a.y = y;
        a.facing = facing;
        a.sprite = sprite;
        a.life = 0;
        a.maxLife = 0.36;
        return;
      }
    }
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string) {
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) {
        sw.active = true;
        sw.x = x;
        sw.y = y;
        sw.maxRadius = maxRadius;
        sw.life = 0;
        sw.maxLife = 0.48;
        sw.color = color;
        return;
      }
    }
  }

  private spawnBurstParticles(x: number, y: number, color: string, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 110;
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.vx = Math.cos(a) * spd;
        pt.vy = Math.sin(a) * spd;
        pt.size = 2.5 + Math.random() * 3;
        pt.color = color;
        pt.life = 0;
        pt.maxLife = 0.35 + Math.random() * 0.25;
        spawned++;
      }
    }
  }

  // ============================================================
  // Player Interactive Actions (Modules 1, 3, 4, 5, 6, 8)
  // ============================================================

  /** Tap on Battlefield Canvas: select Mine/Tower or Blink Thief (0-frame + 0.15s pause) */
  public handleCanvasTap(worldX: number, worldY: number) {
    sfx.unlock();
    const { mine, towers } = this.state;

    // Check Gold Mine click
    if (Math.hypot(worldX - mine.x, worldY - mine.y) <= mine.radius + 14) {
      this.state.selectedWorldEntity =
        this.state.selectedWorldEntity === 'mine' ? null : 'mine';
      sfx.playUpgrade();
      this.notify();
      return;
    }

    // Check 2 Guard Towers click
    if (Math.hypot(worldX - towers[0].x, worldY - towers[0].y) <= 44) {
      this.state.selectedWorldEntity =
        this.state.selectedWorldEntity === 'tower1' ? null : 'tower1';
      sfx.playUpgrade();
      this.notify();
      return;
    }
    if (Math.hypot(worldX - towers[1].x, worldY - towers[1].y) <= 44) {
      this.state.selectedWorldEntity =
        this.state.selectedWorldEntity === 'tower2' ? null : 'tower2';
      sfx.playUpgrade();
      this.notify();
      return;
    }

    // Dismiss popover if open and blink Thief!
    this.state.selectedWorldEntity = null;
    this.blinkTo(worldX, worldY);
  }

  public dismissWorldSelection() {
    this.state.selectedWorldEntity = null;
    this.notify();
  }

  public blinkTo(worldX: number, worldY: number) {
    const { thief } = this.state;
    const clampedX = Math.max(COURTYARD_BOUNDS.minX, Math.min(COURTYARD_BOUNDS.maxX, worldX));
    const clampedY = Math.max(COURTYARD_BOUNDS.minY, Math.min(COURTYARD_BOUNDS.maxY, worldY));

    const sprite: SpriteKey = thief.evoLevel >= 6 ? 'thief_evolved' : 'thief_base';
    // Leave 3 fading afterimages along blink trajectory
    for (let k = 0; k < 3; k++) {
      const f = k / 3;
      this.spawnAfterimage(
        thief.x + (clampedX - thief.x) * f,
        thief.y + (clampedY - thief.y) * f,
        thief.facing,
        sprite
      );
    }

    thief.facing = clampedX >= thief.x ? 1 : -1;
    thief.x = clampedX;
    thief.y = clampedY;
    thief.blinkPauseTimer = THIEF_BLINK_PAUSE; // Exact 0.15s attack pause
    this.spawnShockwave(clampedX, clampedY, 38, '#38bdf8');
    this.spawnBurstParticles(clampedX, clampedY, '#38bdf8', 7);
    sfx.playBlink();
    this.notify();
  }

  /** Module 3: F · Potential Evolution (Wood=200*n^2, Gold=40000*n^2, max 51) */
  public evolveThief(silent = false): boolean {
    sfx.unlock();
    const { state } = this;
    const repeat = silent ? 1 : state.bulkMode;
    let evolved = 0;

    for (let i = 0; i < repeat; i++) {
      if (state.thief.evoLevel >= THIEF_MAX_EVO) break;
      const nextLv = state.thief.evoLevel + 1;
      const cost = getEvoCost(nextLv);
      if (state.wood < cost.wood || state.gold < cost.gold) break;
      state.wood -= cost.wood;
      state.gold -= cost.gold;
      state.thief.evoLevel = nextLv;
      evolved++;
    }

    if (evolved > 0) {
      sfx.playEvolution();
      this.spawnShockwave(state.thief.x, state.thief.y, 95, '#fde047');
      this.spawnBurstParticles(state.thief.x, state.thief.y, '#fde047', 16);
      this.spawnFloatingText(
        state.thief.x,
        state.thief.y - 45,
        `进化 Lv.${state.thief.evoLevel}！`,
        '#fef08a',
        1.25,
        true,
        false
      );
      this.notify();
      return true;
    }

    if (!silent) {
      sfx.playError();
      this.showToast('木材或金币不足，无法进化');
      this.notify();
    }
    return false;
  }

  /** Module 3: Z · Earthquake Stomp (5s AoE Stun, 180s CD) */
  public castStomp(): boolean {
    sfx.unlock();
    const { thief } = this.state;
    if (thief.stompCooldown > 0) {
      sfx.playError();
      return false;
    }

    thief.stompCooldown = THIEF_STOMP_CD;
    sfx.playStomp();
    this.spawnShockwave(thief.x, thief.y, THIEF_STOMP_RADIUS, '#f59e0b');
    this.spawnBurstParticles(thief.x, thief.y, '#fbbf24', 20);

    let hitCount = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      if (Math.hypot(e.x - thief.x, e.y - thief.y) <= THIEF_STOMP_RADIUS + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, THIEF_STOMP_STUN);
        hitCount++;
      }
    }

    this.spawnFloatingText(
      thief.x,
      thief.y - 42,
      `震地眩晕 5s (${hitCount}目标)`,
      '#fde047',
      1.15,
      true,
      false
    );
    this.notify();
    return true;
  }

  /** Module 3: 敏捷强化 / 智慧强化 Gamble Affix (Lv.1=1000万, Lv.2=4500万) */
  public gambleAffix(branch: 'agi' | 'int'): boolean {
    sfx.unlock();
    const { state } = this;
    const currentLv = branch === 'agi' ? state.thief.agiGambleLevel : state.thief.intGambleLevel;
    if (currentLv >= 2) {
      sfx.playError();
      return false;
    }

    const cost = currentLv === 0 ? GAMBLE_COSTS[0] : GAMBLE_COSTS[1];
    if (state.gold < cost) {
      sfx.playError();
      this.showToast(`金币不足（需 ${formatNumber(cost)}）`);
      this.notify();
      return false;
    }

    state.gold -= cost;
    const nextLv = (currentLv + 1) as 1 | 2;
    if (branch === 'agi') state.thief.agiGambleLevel = nextLv;
    else state.thief.intGambleLevel = nextLv;

    const statLabel = branch === 'agi' ? '敏捷' : '智力';
    const waveLabel = branch === 'agi' ? '敏捷波' : '智力波';
    const mult = nextLv === 2 ? 1.5 : 1.0;

    const pool: Array<{ type: AffixType; label: string; value: number; statTarget?: 'agi' | 'int' }> = [
      { type: 'gold_pct', label: `打金收益 +${Math.round(20 * mult)}%`, value: 0.2 * mult },
      { type: 'wood_pct', label: `木材收益 +${Math.round(20 * mult)}%`, value: 0.2 * mult },
      { type: 'kill_pct', label: `杀敌收益 +${Math.round(20 * mult)}%`, value: 0.2 * mult },
      { type: 'gold_per_sec', label: `每秒金币 +${formatNumber(8000 * mult)}`, value: 8000 * mult },
      { type: 'stat_per_kill', label: `杀敌${statLabel} +${Math.round(15 * mult)}`, value: 15 * mult, statTarget: branch },
      { type: 'stat_per_sec', label: `每秒${statLabel} +${Math.round(10 * mult)}`, value: 10 * mult, statTarget: branch },
      { type: 'wave_dmg_pct', label: `${waveLabel}增伤 +${Math.round(25 * mult)}%`, value: 0.25 * mult },
    ];

    const pick = pool[Math.floor(Math.random() * pool.length)];
    const rolled: RolledAffix = {
      id: `af_${this.nextAffixId++}`,
      source: branch,
      level: nextLv,
      type: pick.type,
      label: pick.label,
      value: pick.value,
      statTarget: pick.statTarget,
    };

    state.thief.affixes.push(rolled);
    sfx.playEvolution();
    this.showToast(`赌词条成功！获得【${rolled.label}】`);
    this.spawnFloatingText(state.thief.x, state.thief.y - 50, rolled.label, '#f5d0fe', 1.15, true, false);
    this.notify();
    return true;
  }

  /** Module 4: Trigger Row 1 or Row 2 Challenge */
  public triggerChallenge(key: ChallengeKey, silent = false): boolean {
    if (!silent) sfx.unlock();
    const { state } = this;
    const meta = CHALLENGE_META[key];

    if (state.challenges.cooldowns[key] > 0) {
      if (!silent) sfx.playError();
      return false;
    }
    if (key === 'pop' && state.popTotalEarned >= state.maxPop) {
      if (!silent) {
        sfx.playError();
        this.showToast('人口已达 60 上限！');
        this.notify();
      }
      return false;
    }

    state.challenges.cooldowns[key] = meta.cooldown;
    state.challenges.clears[key]++;

    const waveRef = Math.max(1, state.wave);
    const preset = this.getDifficultyPreset();
    const hp = 140 * Math.pow(1.25, waveRef - 1) * meta.hpMult * preset.hpMult;
    const armor = Math.floor(meta.armorBase + waveRef * 0.9 + preset.armorBonus);
    const stageScale = 1 + Math.floor(waveRef / 5) * 0.45;

    let rewardGold = 0;
    let rewardWood = 0;
    let rewardKills = 0;
    let rewardKillsIgnoreEff = false;
    let rewardPop = 0;
    let rewardCrystals = 0;
    let rewardStatType: 'str' | 'agi' | 'int' | 'all' | undefined;
    let rewardStatAmount = 0;

    switch (key) {
      case 'gold':
        rewardGold = Math.round(10_000 * stageScale);
        break;
      case 'wood':
        rewardWood = 250;
        break;
      case 'kill':
        rewardKills = 50 + (state.difficulty >= 10 ? 25 : 0);
        rewardKillsIgnoreEff = true; // Exact GDD: fixed value, does NOT benefit from killEfficiency%
        break;
      case 'pop':
        rewardPop = 1;
        break;
      case 'ogre':
        rewardGold = Math.round(65_000 * stageScale);
        rewardWood = 520;
        rewardStatType = 'str';
        rewardStatAmount = Math.round(120 * stageScale);
        rewardCrystals = preset.crystalUnlocked ? meta.crystalsBase : 0;
        break;
      case 'warlock':
        rewardGold = Math.round(110_000 * stageScale);
        rewardWood = 800;
        rewardStatType = 'int';
        rewardStatAmount = Math.round(160 * stageScale);
        rewardCrystals = preset.crystalUnlocked ? meta.crystalsBase : 0;
        break;
      case 'dreadlord':
        rewardGold = Math.round(220_000 * stageScale);
        rewardWood = 1_300;
        rewardStatType = 'agi';
        rewardStatAmount = Math.round(220 * stageScale);
        rewardCrystals = preset.crystalUnlocked ? meta.crystalsBase : 0;
        break;
      case 'ghoul':
        rewardGold = Math.round(450_000 * stageScale);
        rewardWood = 2_000;
        rewardStatType = 'all';
        rewardStatAmount = Math.round(260 * stageScale);
        rewardCrystals = preset.crystalUnlocked ? meta.crystalsBase : 0;
        break;
    }

    const challengeKindMap: Record<ChallengeKey, EnemyKind> = {
      gold: 'challenge_gold',
      wood: 'challenge_wood',
      kill: 'challenge_kill',
      pop: 'challenge_pop',
      ogre: 'elite_ogre',
      warlock: 'elite_warlock',
      dreadlord: 'elite_dreadlord',
      ghoul: 'elite_ghoul',
    };

    // Spawn challenge mob on middle corridor right near Thief so it engages quickly!
    this.allocEnemy({
      kind: challengeKindMap[key],
      sprite: meta.sprite,
      name: meta.name,
      hp,
      armor,
      baseSpeed: meta.row === 2 ? 46 : 54,
      radius: meta.row === 2 ? 23 : 18,
      scale: meta.row === 2 ? 1.15 : 0.92,
      invulnerable: false,
      lifetime: 0,
      leakDamage: 0, // Challenge mobs don't leak base HP
      rewardGold,
      rewardWood,
      rewardKills,
      rewardKillsIgnoreEff,
      rewardPop,
      rewardCrystals,
      rewardStatType,
      rewardStatAmount,
      isChallenge: true,
      goldStealMult: meta.row === 2 ? 1.5 : 1.0,
      startX: 760,
      startY: 274,
      startWaypoint: 3, // Walks right past Golden Spot & Guard Towers!
    });

    if (!silent) {
      sfx.playUpgrade();
      this.notify();
    }
    return true;
  }

  /** Module 4: 金猪挑战 (Z) — Spawns 30s INVULNERABLE Golden Pig (30x Gold Steal!) */
  public triggerGoldPig(): boolean {
    sfx.unlock();
    const { challenges } = this.state;
    if (challenges.pigCharges <= 0) {
      sfx.playError();
      this.showToast('金猪充能冷却中（每240秒+1次，最多存3次）');
      this.notify();
      return false;
    }

    challenges.pigCharges--;
    if (challenges.pigCharges === GOLD_PIG_MAX_CHARGES - 1 && challenges.pigRechargeTimer <= 0) {
      challenges.pigRechargeTimer = GOLD_PIG_RECHARGE_TIME;
    }

    // Spawns on middle corridor right next to the Golden Standing Spot so Thief gets instant 30x hits!
    this.allocEnemy({
      kind: 'gold_pig',
      sprite: 'gold_pig',
      name: '无敌黄金猪 (30x)',
      hp: 999_999_999,
      armor: 0,
      baseSpeed: 28, // Slow stroll so Thief + Stun maximizes 30s jackpot!
      radius: 26,
      scale: 1.26,
      invulnerable: true,
      lifetime: GOLD_PIG_DURATION,
      leakDamage: 0,
      rewardGold: 0,
      rewardWood: 0,
      rewardKills: 0,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 0,
      isChallenge: true,
      goldStealMult: GOLD_PIG_STEAL_MULT,
      startX: 600,
      startY: 274,
      startWaypoint: 3,
    });

    sfx.playPigSpawn();
    this.spawnShockwave(600, 274, 110, '#fde047');
    this.showToast('无敌金猪现身！30秒内每次普攻30倍偷金！');
    this.notify();
    return true;
  }

  public toggleAutoChallenge(row: 1 | 2) {
    sfx.unlock();
    if (row === 1) {
      this.state.challenges.autoChallenge1 = !this.state.challenges.autoChallenge1;
    } else {
      this.state.challenges.autoChallenge2 = !this.state.challenges.autoChallenge2;
    }
    sfx.playUpgrade();
    this.notify();
  }

  /** Module 5: 4-Tier White Attack Tech */
  public upgradeAttackTech(tier: AttackTechTier): boolean {
    sfx.unlock();
    const { state } = this;
    const keyMap: Record<AttackTechTier, 'basicAtk' | 'advancedAtk' | 'superAtk' | 'divineAtk'> = {
      basic: 'basicAtk',
      advanced: 'advancedAtk',
      super: 'superAtk',
      divine: 'divineAtk',
    };
    const key = keyMap[tier];
    let bought = 0;

    for (let i = 0; i < state.bulkMode; i++) {
      const nextLv = state.attrTech[key] + 1;
      const cost = getAttackTechCost(tier, nextLv);
      if (state.gold < cost) break;
      state.gold -= cost;
      state.attrTech[key] = nextLv;
      bought++;
    }

    if (bought > 0) {
      sfx.playUpgrade();
      this.notify();
      return true;
    }
    sfx.playError();
    return false;
  }

  /** Module 5: Attack Speed / Range / Multishot */
  public upgradeCombatUtility(kind: 'attackSpeed' | 'attackRange' | 'multishot'): boolean {
    sfx.unlock();
    const { state } = this;
    const maxMap = {
      attackSpeed: MAX_ASPD_LV,
      attackRange: MAX_RANGE_LV,
      multishot: MAX_MULTISHOT_LV,
    };
    let bought = 0;

    for (let i = 0; i < state.bulkMode; i++) {
      const current = state.attrTech[kind];
      if (current >= maxMap[kind]) break;
      const nextLv = current + 1;
      const cost =
        kind === 'attackSpeed'
          ? getAttackSpeedCost(nextLv)
          : kind === 'attackRange'
          ? getRangeTechCost(nextLv)
          : getMultishotTechCost(nextLv);
      if (state.gold < cost) break;
      state.gold -= cost;
      state.attrTech[kind] = nextLv;
      bought++;
    }

    if (bought > 0) {
      sfx.playUpgrade();
      this.notify();
      return true;
    }
    sfx.playError();
    return false;
  }

  /** Module 5: Per-Sec & Per-Kill STR / AGI / INT Growth Tech */
  public upgradeGrowthStat(key: GrowthStatKey): boolean {
    sfx.unlock();
    const { state } = this;
    let bought = 0;

    for (let i = 0; i < state.bulkMode; i++) {
      const nextLv = state.attrTech[key] + 1;
      const cost = getGrowthTechCost(nextLv);
      if (state.gold < cost) break;
      state.gold -= cost;
      state.attrTech[key] = nextLv;
      bought++;
    }

    if (bought > 0) {
      sfx.playUpgrade();
      this.notify();
      return true;
    }
    sfx.playError();
    return false;
  }

  /** Module 6: Resource Tech (Kill-count currency) */
  public upgradeResTech(key: ResTechKey): boolean {
    sfx.unlock();
    const { state } = this;
    const cfg = RES_TECH_CONFIGS.find((c) => c.key === key)!;
    let bought = 0;

    for (let i = 0; i < state.bulkMode; i++) {
      const current = state.resTech[key];
      if (cfg.maxLevel !== null && current >= cfg.maxLevel) break;
      const nextLv = current + 1;
      const cost = getResTechCost(key, nextLv);
      if (state.kills < cost) break;
      state.kills -= cost;
      state.resTech[key] = nextLv;
      bought++;
    }

    if (bought > 0) {
      sfx.playUpgrade();
      this.notify();
      return true;
    }
    sfx.playError();
    return false;
  }

  /** Module 6: High Shop (Gold + Pop) */
  public buyHighShop(kind: 'wood' | 'kill'): boolean {
    sfx.unlock();
    const { state } = this;
    let bought = 0;

    for (let i = 0; i < state.bulkMode; i++) {
      const nextLv = kind === 'wood' ? state.highShop.woodPerSecLv + 1 : state.highShop.killPerSecLv + 1;
      const cost = kind === 'wood' ? getHighShopWoodCost(nextLv) : getHighShopKillCost(nextLv);
      if (state.gold < cost.gold || state.pop < cost.pop) break;
      state.gold -= cost.gold;
      state.pop -= cost.pop;
      if (kind === 'wood') state.highShop.woodPerSecLv = nextLv;
      else state.highShop.killPerSecLv = nextLv;
      bought++;
    }

    if (bought > 0) {
      sfx.playUpgrade();
      this.notify();
      return true;
    }
    sfx.playError();
    return false;
  }

  /** Module 8: Upgrade Gold Mine (Lv.1 100% -> Lv.5 150%) */
  public upgradeGoldMine(): boolean {
    sfx.unlock();
    const { state } = this;
    if (state.mine.level >= GOLD_MINE_LEVELS.length) {
      sfx.playError();
      return false;
    }
    const nextCfg = GOLD_MINE_LEVELS[state.mine.level]; // 0-indexed next level
    if (state.gold < nextCfg.cost) {
      sfx.playError();
      this.showToast(`金币不足（升级金矿需 ${formatNumber(nextCfg.cost)}）`);
      this.notify();
      return false;
    }

    state.gold -= nextCfg.cost;
    state.mine.level = nextCfg.level;
    sfx.playEvolution();
    this.spawnShockwave(state.mine.x, state.mine.y, 85, '#fde047');
    this.spawnBurstParticles(state.mine.x, state.mine.y, '#fde047', 16);
    this.showToast(`金矿升级至 Lv.${nextCfg.level}（偷金率 ${nextCfg.label}）！`);
    this.notify();
    return true;
  }

  /** Module 8: Buy Guard Tower Skill (Frost Aura 200w / Storm Bolt 200w) */
  public buyTowerSkill(towerId: 1 | 2, skill: 'frost' | 'storm'): boolean {
    sfx.unlock();
    const { state } = this;
    const tower = state.towers[towerId - 1];
    if (skill === 'frost' && tower.hasFrostAura) return false;
    if (skill === 'storm' && tower.hasStormBolt) return false;

    const cost = skill === 'frost' ? TOWER_FROST_AURA_COST : TOWER_STORM_BOLT_COST;
    if (state.gold < cost) {
      sfx.playError();
      this.showToast(`金币不足（需 ${formatNumber(cost)}）`);
      this.notify();
      return false;
    }

    state.gold -= cost;
    if (skill === 'frost') {
      tower.hasFrostAura = true;
      this.spawnShockwave(tower.x, tower.y, tower.range * 0.55, '#38bdf8');
      this.showToast(`${tower.name} 已习得【减速光环 -45%】！`);
    } else {
      tower.hasStormBolt = true;
      this.spawnShockwave(tower.x, tower.y, 75, '#facc15');
      this.showToast(`${tower.name} 已习得【风暴之锤 2.5s眩晕】！`);
    }
    sfx.playEvolution();
    this.notify();
    return true;
  }

  // ============================================================
  // Controls & Settings
  // ============================================================
  public setSpeed(speed: GameSpeed) {
    sfx.unlock();
    this.state.speed = speed;
    sfx.playUpgrade();
    this.notify();
  }

  public cycleSpeed() {
    const next: GameSpeed = this.state.speed === 1 ? 2 : this.state.speed === 2 ? 3 : 1;
    this.setSpeed(next);
  }

  public setBulkMode(mode: BulkBuyMode) {
    sfx.unlock();
    this.state.bulkMode = mode;
    sfx.playUpgrade();
    this.notify();
  }

  public toggleBulkMode() {
    this.setBulkMode(this.state.bulkMode === 1 ? 10 : 1);
  }

  public setDifficulty(n: number) {
    sfx.unlock();
    if (this.state.phase === 'countdown') {
      this.state.difficulty = n;
      this.showToast(`已切换难度至 N${n}${n >= 6 ? '（天书水晶已开放）' : ''}`);
      sfx.playUpgrade();
      this.notify();
    } else {
      this.restart(n);
    }
  }

  public skipCountdown() {
    if (this.state.phase === 'countdown') {
      sfx.unlock();
      this.state.countdownTimer = 0;
      this.state.phase = 'playing';
      this.startNextWave();
    }
  }

  public setMuted(muted: boolean) {
    sfx.setMuted(muted);
    this.state.settings.muted = muted;
    this.notify();
  }

  public setAutoEvolve(enabled: boolean) {
    sfx.unlock();
    this.state.settings.autoEvolve = enabled;
    sfx.playUpgrade();
    this.notify();
  }

  public setShowRangeRing(show: boolean) {
    this.state.settings.showRangeRing = show;
    this.notify();
  }

  public restart(difficulty = this.state.difficulty) {
    sfx.unlock();
    const prevSettings = { ...this.state.settings };
    this.clearPools();
    this.state = this.createInitialState(difficulty);
    this.state.settings = prevSettings;
    this.derived = computeDerivedStats(this.state);
    this.showToast(`新对局开始 · 难度 N${difficulty}（15秒备战倒计时）`);
    this.notify();
  }
}
