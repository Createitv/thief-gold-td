import { sfx } from '../audio/sfx';
import {
  CHALLENGE_META,
  COMBAT_AURAS,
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
  GOLDEN_SPOT,
  INITIAL_BASE_HP,
  INITIAL_START_GOLD,
  MAX_ASPD_LV,
  MAX_AURA_LV,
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
import { getEvoAppearance } from './evoAppearance';
import { formatNumber } from './format';
import {
  computeDerivedStats,
  getArmorReduction,
  getAttackSpeedCost,
  getAttackTechCost,
  getAuraUpgradeCost,
  getEvoCost,
  getEvoStealMult,
  getGrowthTechCost,
  getHighShopKillCost,
  getHighShopWoodCost,
  getMultishotTechCost,
  getRangeTechCost,
  getResTechCost,
  getVisualRangeRadius,
} from './formulas';
import { haptics } from './haptics';
import { metaStore } from './metaStore';
import { getWaveDefinition } from './waveCatalog';
import {
  AMP_TECH_CONFIGS,
  EQUIP_AUTO_SORT_INTERVAL,
  EQUIP_BUY_N_COST,
  EQUIP_BUY_R_COST,
  EQUIP_BUY_Y_COST,
  EQUIP_DEFS,
  EQUIP_DEVOUR_MAX,
  EQUIP_REFORGE_COST,
  EQUIP_SAINT_COST,
  EQUIP_TIERS,
  FIRST_TREASURE_TIME,
  INVEST_COOLDOWN,
  LEAP_DRAW_COOLDOWN,
  PHANTOM_BEASTS,
  SACRED_AFFIX_POOL,
  TALENT_POOL,
  TIANSHU_COMPREHEND_COST,
  TIANSHU_SKILLS,
  TREASURE_INTERVAL,
  TREASURE_POOL,
  getAmpTechCost,
  getTianShuUpgradeCost,
} from './stage2Data';
import type {
  AffixType,
  Afterimage,
  AmpTechKey,
  AttackTechTier,
  BulkBuyMode,
  ChallengeKey,
  CombatAuraId,
  DerivedStats,
  Enemy,
  EnemyKind,
  EquipKind,
  EquipmentInstance,
  FloatingText,
  FlyingCoin,
  GameMode,
  GameSpeed,
  GameState,
  GrowthStatKey,
  LightPillarVfx,
  LightningChainVfx,
  LuckyStatKey,
  Particle,
  PhantomBeastId,
  Projectile,
  ResTechKey,
  RolledAffix,
  Shockwave,
  SlashArc,
  SpriteKey,
  TalentId,
  TianShuSkillId,
  TierMultiplier,
  TreasureId,
  TrialId,
} from './types';

// Zero-GC 60fps Pool Capacities
const MAX_ENEMIES = 160;
const MAX_PROJECTILES = 180;
const MAX_FLOATING_TEXTS = 90;
const MAX_FLYING_COINS = 90;
const MAX_SLASH_ARCS = 40;
const MAX_AFTERIMAGES = 16;
const MAX_SHOCKWAVES = 24;
const MAX_PARTICLES = 200;
const MAX_LIGHTNING_CHAINS = 16;
const MAX_LIGHT_PILLARS = 16;

const COIN_TARGET_WORLD_X = 92;
const COIN_TARGET_WORLD_Y = 26;

export interface RunConfig {
  mode: GameMode;
  difficulty: number;
  tierMult: TierMultiplier;
  activeTrials: TrialId[];
}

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
  public readonly lightningChains: LightningChainVfx[] = [];
  public readonly lightPillars: LightPillarVfx[] = [];

  private nextEnemyId = 1;
  private nextAffixId = 1;
  private nextEquipId = 1;
  private passiveAccum = 0;
  private autoChallengeTimer = 0;
  private crystalWandTimer = 0;
  private summonedPigThisRun = false;
  private hasBlinkedThisRun = false;
  private listeners = new Set<() => void>();

  constructor(difficulty = 1) {
    this.initPools();
    this.state = this.createInitialState({
      mode: 'main',
      difficulty,
      tierMult: 1,
      activeTrials: [],
    });
    this.derived = computeDerivedStats(this.state);

    // Keep archiveHook synchronized whenever player pulls gacha, claims BP, redeems codes, or kills beasts
    metaStore.subscribe(() => {
      this.syncArchiveBonuses();
      this.notify();
    });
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
        shieldCycleTimer: 0,
        shieldActiveTimer: 0,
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
        waveNum: 0,
        barrierHp: 0,
        maxBarrierHp: 0,
        hasteTimer: 0,
        frenzied: false,
        armorShredTimer: 0,
      });
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles.push({
        active: false,
        kind: 'coin',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        spinPhase: 0,
        targetId: null,
        damage: 0,
        isCrit: false,
        ignoresArmor: false,
        damageType: 'basic',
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
        isCoinSpark: false,
        spinOffset: 0,
      });
    }
    for (let i = 0; i < MAX_LIGHTNING_CHAINS; i++) {
      this.lightningChains.push({
        active: false,
        points: [],
        color: '#c084fc',
        life: 0,
        maxLife: 0.34,
      });
    }
    for (let i = 0; i < MAX_LIGHT_PILLARS; i++) {
      this.lightPillars.push({
        active: false,
        x: 0,
        y: 0,
        width: 44,
        color: '#c084fc',
        kind: 'meteor',
        life: 0,
        maxLife: 0.55,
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
    for (const lc of this.lightningChains) lc.active = false;
    for (const lp of this.lightPillars) lp.active = false;
  }

  private rollTalentChoices(): TalentId[] {
    const all = TALENT_POOL.map((t) => t.id);
    // Guarantee 3 distinct talents, with high chance to include T0 窃锋渐长
    const shuffled = [...all].sort(() => Math.random() - 0.5);
    if (!shuffled.slice(0, 3).includes('qiefeng') && Math.random() < 0.75) {
      shuffled[0] = 'qiefeng';
    }
    return shuffled.slice(0, 3);
  }

  private rollTreasureChoices(): TreasureId[] {
    const all = TREASURE_POOL.map((t) => t.id);
    return [...all].sort(() => Math.random() - 0.5).slice(0, 3);
  }

  private createInitialState(cfg: RunConfig): GameState {
    const hasTrial5 = cfg.activeTrials.includes('trial5');
    const maxHp = cfg.mode === 'casual' ? 48 : hasTrial5 ? 16 : INITIAL_BASE_HP;
    const maxWaves = cfg.mode === 'endless' ? 100 : TOTAL_WAVES;
    const archive = metaStore.computeBonuses();

    return {
      phase: 'countdown',
      mode: cfg.mode,
      difficulty: cfg.difficulty,
      tierMult: cfg.tierMult,
      activeTrials: [...cfg.activeTrials],
      endlessFloor: 0,
      elapsedTime: 0,
      countdownTimer: PRE_GAME_COUNTDOWN,
      wave: 0,
      maxWaves,
      waveTimer: PRE_GAME_COUNTDOWN,
      waveCreepsRemaining: 0,
      waveSpawnTimer: 0,
      baseHp: maxHp,
      maxBaseHp: maxHp,
      speed: 1,
      paused: false,
      bulkMode: 1,

      gold: cfg.mode === 'casual' ? 20_000 : INITIAL_START_GOLD,
      wood: 0,
      kills: 0,
      killsFrac: 0,
      pop: 0,
      popTotalEarned: 0,
      maxPop: 60,
      crystals: 0,

      thief: {
        x: GOLDEN_SPOT.x,
        y: GOLDEN_SPOT.y,
        facing: 1,
        evoLevel: 0,
        baseStr: 0,
        baseAgi: 0,
        baseInt: 0,
        bonusPerSecAtkAccum: 0,
        attackCooldown: 0,
        blinkPauseTimer: 0,
        attackAnimTimer: 0,
        stompCooldown: 0,
        agiGambleLevel: 0,
        intGambleLevel: 0,
        affixes: [],
        auras: {
          active: 'gold',
          levels: {
            gold: 1,
            frost: 0,
            haste: 0,
            crit: 0,
          },
        },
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
        pigCharges: 1,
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
        autoMergeEquip: false,
        showRangeRing: true,
        hideFloatingText: false,
        hapticsEnabled: true,
      },
      ampTech: {
        physDmgLv: 0,
        physCritDmgLv: 0,
        agiWaveDmgLv: 0,
        magicDmgLv: 0,
        magicCritDmgLv: 0,
        intWaveDmgLv: 0,
        basicAtkDmgLv: 0,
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
      equipment: {
        equipped: [null, null, null, null, null, null],
        reserve: [null, null, null, null, null, null],
        bag: new Array<EquipmentInstance | null>(24).fill(null),
        devoured: [],
        autoSortTimer: EQUIP_AUTO_SORT_INTERVAL,
        activeSetLabel: '打钱套',
        selectedItem: null,
      },
      roguelike: {
        talentId: null,
        talentChoices: this.rollTalentChoices(),
        talentModalOpen: true,
        investCooldown: 0, // First 3:00 window available immediately, then 180s CD
        activeInvestment: null,
        leapDrawCooldown: 0, // First 3:00 draw available immediately, then 180s CD
        lastLeapDrawItem: null,
        luckyPoints: 1, // 1 starter lucky point so player experiences Lucky Stats early
        luckyEarnedFromKills: 0,
        luckyEarnedFromWaves: 0,
        luckyStats: {
          secKills: 0,
          allResPct: 0,
          killAllStats: 0,
          secAllStats: 0,
        },
        nextTreasureTime: FIRST_TREASURE_TIME,
        treasureWave16Triggered: false,
        treasureModalOpen: false,
        treasureChoices: this.rollTreasureChoices(),
        treasureRerolls: 0,
        goldBuffMult: 1,
        goldBuffTimer: 0,
        treasureCritBonus: 0,
        treasureAtkPctBonus: 0,
      },
      archiveHook: archive,
      goldHudPulse: 0,
      screenShakeTimer: 0,
      screenShakeIntensity: 0,
      waveBannerText: null,
      waveBannerSub: null,
      waveBannerColor: '#fde047',
      waveBannerTimer: 0,
      bossWarningText: null,
      bossWarningTimer: 0,
      toastText: null,
      toastTimer: 0,
      selectedWorldEntity: null,
      activePig: { active: false, remaining: 0, maxLifetime: GOLD_PIG_DURATION },
      enemiesAlive: 0,
      totalKillsCount: 0,
      bossesLeaked: 0,
      matchRecorded: false,
    };
  }

  public syncArchiveBonuses() {
    this.state.archiveHook = metaStore.computeBonuses();
    this.derived = computeDerivedStats(this.state);
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public notify() {
    this.derived = computeDerivedStats(this.state);
    for (const fn of this.listeners) fn();
  }

  public showToast(msg: string) {
    this.state.toastText = msg;
    this.state.toastTimer = 2.6;
  }

  private triggerHaptic(type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error') {
    if (!this.state.settings.hapticsEnabled) return;
    if (type === 'light') haptics.impactLight();
    else if (type === 'medium') haptics.impactMedium();
    else if (type === 'heavy') haptics.impactHeavy();
    else if (type === 'success') haptics.notifySuccess();
    else if (type === 'warning') haptics.notifyWarning();
    else haptics.notifyError();
  }

  public getDifficultyPreset() {
    const base =
      DIFFICULTY_PRESETS.find((d) => d.n === this.state.difficulty) ?? {
        n: this.state.difficulty,
        label: `N${this.state.difficulty}`,
        desc: '',
        hpMult: Math.pow(1.42, this.state.difficulty - 1),
        armorBonus: (this.state.difficulty - 1) * 3,
        crystalUnlocked: true,
      };
    const tierScale = [1, 1.75, 3.1, 5.2][this.state.tierMult - 1] ?? 1;
    const modeScale = this.state.mode === 'casual' ? 0.55 : this.state.mode === 'endless' ? 1.2 : 1.0;
    const trialHpScale = this.state.activeTrials.includes('trial3') ? 1.5 : 1.0;
    const trialArmorBonus = this.state.activeTrials.includes('trial2') ? 30 : 0;

    return {
      ...base,
      hpMult: base.hpMult * tierScale * modeScale * trialHpScale,
      armorBonus: base.armorBonus + trialArmorBonus,
    };
  }

  // ============================================================
  // Fixed-step Simulation Tick (supports 1x / 2x / 3x cleanly)
  // ============================================================
  public update(realDt: number) {
    const clampedReal = Math.min(realDt, 0.1);
    const { state } = this;

    if (state.goldHudPulse > 0) state.goldHudPulse = Math.max(0, state.goldHudPulse - clampedReal * 4.5);
    if (state.screenShakeTimer > 0) {
      state.screenShakeTimer = Math.max(0, state.screenShakeTimer - clampedReal);
      if (state.screenShakeTimer <= 0) state.screenShakeIntensity = 0;
    }
    if (state.waveBannerTimer > 0) {
      state.waveBannerTimer -= clampedReal;
      if (state.waveBannerTimer <= 0) {
        state.waveBannerText = null;
        state.waveBannerSub = null;
      }
    }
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

    if (state.paused) {
      return;
    }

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

    // 1. Pre-game countdown & Wave Spawner (paused in Archive Plaza)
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

    // 2. Passive currencies, stat growth, equipment auto-sort/merge, roguelike timers
    this.updatePassives(dt);

    // 3. Challenge cooldowns, Gold Pig recharge, Auto-Challenge 1 & 2
    this.updateChallengesAndAutomation(dt);

    // 4. Thief combat
    this.updateThief(dt);

    // 5. Guard Towers
    this.updateTowers(dt);

    // 6. Projectiles, Energy Waves & Sword Slash
    this.updateProjectiles(dt);

    // 7. Enemies movement, Trial 6 shield cycles, leaks
    this.updateEnemies(dt);

    // 8. Check Victory after Final Wave cleared
    if (
      state.phase === 'playing' &&
      state.wave >= state.maxWaves &&
      state.waveCreepsRemaining <= 0 &&
      state.enemiesAlive === 0
    ) {
      state.phase = 'victory';
      if (!state.matchRecorded) {
        state.matchRecorded = true;
        metaStore.recordMatchCompleted(
          state.difficulty,
          state.activeTrials,
          true,
          state.mode === 'endless' ? state.wave : 0
        );
      }
      sfx.playEvolution();
      this.triggerHaptic('success');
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

    // Ice Overlord Archive: passive ATK per sec
    if (state.archiveHook.bonusAtkPerSec > 0) {
      state.thief.bonusPerSecAtkAccum += state.archiveHook.bonusAtkPerSec * dt;
    }

    // Crystal Wand UR: +5 crystals every 10s
    if (state.archiveHook.hasCrystalWand) {
      this.crystalWandTimer += dt;
      if (this.crystalWandTimer >= 10) {
        this.crystalWandTimer -= 10;
        state.crystals += 5;
      }
    }

    // Module 9: Yellow-Brick Bag Auto-Sort every 10s
    state.equipment.autoSortTimer -= dt;
    if (state.equipment.autoSortTimer <= 0) {
      state.equipment.autoSortTimer = EQUIP_AUTO_SORT_INTERVAL;
      this.sortEquipBag(true);
      if (state.settings.autoMergeEquip) {
        this.mergeAllEquip(true);
      }
    }

    // Module 10: Investment, Leap Draw, Gold Buff & 12:00 Treasure Timers
    const rl = state.roguelike;
    if (rl.investCooldown > 0) rl.investCooldown = Math.max(0, rl.investCooldown - dt);
    if (rl.leapDrawCooldown > 0) rl.leapDrawCooldown = Math.max(0, rl.leapDrawCooldown - dt);

    if (rl.activeInvestment) {
      rl.activeInvestment.remainingTimer -= dt;
      if (rl.activeInvestment.remainingTimer <= 0) {
        const payout = rl.activeInvestment.payoutGold;
        state.gold += payout;
        rl.activeInvestment = null;
        sfx.playPigSpawn();
        this.triggerHaptic('success');
        this.showToast(`稳健投资到期结算！获得 ${formatNumber(payout)} 金币！`);
        this.notify();
      }
    }

    if (rl.goldBuffTimer > 0) {
      rl.goldBuffTimer = Math.max(0, rl.goldBuffTimer - dt);
      if (rl.goldBuffTimer === 0) rl.goldBuffMult = 1;
    }

    // 12:00 Treasure Modal trigger (720s OR Wave 16, then every 4 min)
    if (state.phase === 'playing' && !rl.treasureModalOpen) {
      const hitWave16 = state.wave >= 16 && !rl.treasureWave16Triggered;
      const hitTime = state.elapsedTime >= rl.nextTreasureTime;
      if (hitWave16 || hitTime) {
        if (hitWave16) rl.treasureWave16Triggered = true;
        rl.nextTreasureTime = Math.max(state.elapsedTime, rl.nextTreasureTime) + TREASURE_INTERVAL;
        rl.treasureChoices = this.rollTreasureChoices();
        rl.treasureModalOpen = true;
        sfx.playPigSpawn();
        this.triggerHaptic('medium');
        this.notify();
      }
    }

    // Periodic checks (0.2s): Auto-Evolve, Beginner Guide progress, Lucky points
    this.passiveAccum += dt;
    if (this.passiveAccum >= 0.2) {
      this.passiveAccum = 0;

      if (state.settings.autoEvolve && state.thief.evoLevel < THIEF_MAX_EVO) {
        const cost = getEvoCost(state.thief.evoLevel + 1);
        if (state.wood >= cost.wood && state.gold >= cost.gold) {
          this.evolveThief(true);
        }
      }

      // Beginner Guide 4-step live detection
      const bg = metaStore.data.beginner;
      if (!bg.step1Done && this.hasBlinkedThisRun) {
        metaStore.updateBeginnerStep(1);
      }
      if (!bg.step2Done && state.challenges.autoChallenge1 && state.attrTech.attackSpeed >= 1) {
        metaStore.updateBeginnerStep(2);
      }
      if (!bg.step3Done && state.thief.evoLevel >= 1) {
        metaStore.updateBeginnerStep(3);
      }
      if (!bg.step4Done && this.summonedPigThisRun && state.wave >= 5) {
        metaStore.updateBeginnerStep(4);
      }
    }
  }

  private updateWaveSpawner(dt: number) {
    const { state } = this;

    if (state.waveCreepsRemaining > 0) {
      state.waveSpawnTimer -= dt;
      if (state.waveSpawnTimer <= 0) {
        const waveDef = getWaveDefinition(state.wave);
        const interval =
          waveDef.buff.mechanic === 'swarm' ? CREEP_SPAWN_INTERVAL * 0.72 : CREEP_SPAWN_INTERVAL;
        state.waveSpawnTimer += interval;
        state.waveCreepsRemaining--;
        this.spawnWaveCreep(state.wave);
        if (state.waveCreepsRemaining === 0 && state.wave % 5 === 0) {
          this.spawnWaveBoss(state.wave);
          // Trial 4: Double Stage Boss!
          if (state.activeTrials.includes('trial4') && state.wave < state.maxWaves) {
            this.spawnWaveBoss(state.wave);
          }
        }
      }
    }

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
    if (state.mode === 'endless') {
      state.endlessFloor = state.wave;
    }
    state.waveCreepsRemaining = CREEPS_PER_WAVE;
    state.waveSpawnTimer = 0.25;
    state.waveTimer = state.wave < state.maxWaves ? WAVE_DURATION : 0;

    // Lucky Point milestone every 2 waves
    const waveLuckyTarget = Math.floor(state.wave / 2);
    if (waveLuckyTarget > state.roguelike.luckyEarnedFromWaves) {
      const add = waveLuckyTarget - state.roguelike.luckyEarnedFromWaves;
      state.roguelike.luckyEarnedFromWaves = waveLuckyTarget;
      state.roguelike.luckyPoints += add;
    }

    const waveDef = getWaveDefinition(state.wave);
    const waveUnit = state.mode === 'endless' ? '层' : '波';
    state.waveBannerText = `第${state.wave}${waveUnit} · ${waveDef.name} [${waveDef.buff.tag}]`;
    state.waveBannerSub = `${waveDef.buff.name}：${waveDef.buff.desc}`;
    state.waveBannerColor = waveDef.buff.color;
    state.waveBannerTimer = 3.8;

    if (state.wave === state.maxWaves) {
      const finalName = waveDef.bossName ?? '[终极魔王] 灭世深渊领主';
      state.bossWarningText =
        state.mode === 'endless'
          ? `无尽第${state.wave}层 · ${finalName} 降临！`
          : `第40波 · ${finalName} 降临（漏掉-32生命！）`;
      state.bossWarningTimer = 5.0;
      sfx.playBossHorn();
    } else if (state.wave % 5 === 0) {
      const bossLabel = waveDef.bossName ?? `第${state.wave}波首领`;
      state.bossWarningText = `第${state.wave}${waveUnit} · ${bossLabel} 来袭（漏掉-10生命）`;
      state.bossWarningTimer = 4.0;
      sfx.playBossHorn();
    }
    this.notify();
  }

  private spawnWaveCreep(wave: number) {
    const preset = this.getDifficultyPreset();
    const waveDef = getWaveDefinition(wave);
    const mech = waveDef.buff.mechanic;

    let speedMult = this.state.activeTrials.includes('trial1') ? 1.25 : 1.0;
    let baseHp = 80 * Math.pow(1.27, wave - 1) * preset.hpMult;
    let armor = Math.floor(wave * 0.9 + preset.armorBonus);
    let scale = waveDef.scale;
    let goldStealMult = 1.0;
    let rewardGold = Math.round(38 * Math.pow(1.16, Math.min(wave - 1, 60)));
    let barrierHp = 0;

    if (mech === 'swift') speedMult *= 1.22;
    else if (mech === 'ironclad') armor += 5 + Math.floor(wave * 0.4);
    else if (mech === 'bone_guard') armor += 6 + Math.floor(wave * 0.35);
    else if (mech === 'colossus') {
      baseHp *= 1.4;
      speedMult *= 0.88;
      scale = Math.min(1.35, scale * 1.1);
    } else if (mech === 'barrier') {
      barrierHp = Math.round(baseHp * 0.15);
    } else if (mech === 'treasure') {
      goldStealMult = 1.35;
      rewardGold = Math.round(rewardGold * 1.4);
    } else if (mech === 'swarm') {
      speedMult *= 1.08;
    }

    this.allocEnemy({
      kind: 'creep',
      sprite: waveDef.sprite,
      name: waveDef.name,
      hp: baseHp,
      armor,
      baseSpeed: (56 + Math.min(26, wave * 0.52)) * speedMult,
      radius: Math.round(16 * Math.max(0.9, scale)),
      scale,
      invulnerable: false,
      lifetime: 0,
      leakDamage: 1,
      rewardGold,
      rewardWood: 0,
      rewardKills: 1,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 0,
      isChallenge: false,
      goldStealMult,
      waveNum: wave,
      visualOverlay: waveDef.overlay,
      themeColor: waveDef.themeColor,
      accentColor: waveDef.accentColor,
      buffMechanic: mech,
      buffTag: waveDef.buff.tag,
      barrierHp,
    });
  }

  private spawnWaveBoss(wave: number) {
    const preset = this.getDifficultyPreset();
    const waveDef = getWaveDefinition(wave);
    const mech = waveDef.buff.mechanic;
    const isFinal = wave === this.state.maxWaves;

    let speedMult = this.state.activeTrials.includes('trial1') ? 1.25 : 1.0;
    const bossHpMult = isFinal ? 48 : wave <= 5 ? 14 : wave <= 10 ? 18 : 22;
    let baseHp = 80 * Math.pow(1.27, wave - 1) * preset.hpMult * bossHpMult;
    let armor = Math.floor(wave * 1.4 + preset.armorBonus * 1.5 + (isFinal ? 30 : 4));
    let goldStealMult = 1.6;
    let barrierHp = 0;

    if (mech === 'swift') speedMult *= 1.15;
    else if (mech === 'ironclad') armor += 6 + Math.floor(wave * 0.35);
    else if (mech === 'bone_guard') armor += 7 + Math.floor(wave * 0.3);
    else if (mech === 'colossus') {
      baseHp *= 1.25;
      speedMult *= 0.9;
    } else if (mech === 'barrier') {
      barrierHp = Math.round(baseHp * 0.15);
    } else if (mech === 'treasure') {
      goldStealMult = 2.1;
    }

    const crystalDrop = Math.round(25 * (wave / 5)) + this.state.archiveHook.crystalBonus;

    this.allocEnemy({
      kind: isFinal ? 'final_boss' : 'stage_boss',
      sprite: waveDef.bossSprite ?? (isFinal ? 'beast_mammoth' : 'boss_demon'),
      name: waveDef.bossName ?? (isFinal ? '[终极魔王] 灭世深渊领主' : `[首领] 第${wave}波魔王`),
      hp: baseHp,
      armor,
      baseSpeed: (isFinal ? 38 : 43) * speedMult,
      radius: isFinal ? 30 : 25,
      scale: isFinal ? 1.48 : 1.28,
      invulnerable: false,
      lifetime: 0,
      leakDamage: isFinal ? this.state.maxBaseHp : 10,
      rewardGold: Math.round(14_000 * Math.pow(1.32, Math.min(wave / 5, 16))),
      rewardWood: Math.round(160 * (wave / 5)),
      rewardKills: 15,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: crystalDrop,
      isChallenge: false,
      goldStealMult,
      waveNum: wave,
      visualOverlay: waveDef.overlay,
      themeColor: waveDef.themeColor,
      accentColor: waveDef.accentColor,
      buffMechanic: mech,
      buffTag: waveDef.buff.tag,
      barrierHp,
    });
  }

  private updateChallengesAndAutomation(dt: number) {
    const { challenges } = this.state;

    const keys = Object.keys(challenges.cooldowns) as ChallengeKey[];
    for (const k of keys) {
      if (challenges.cooldowns[k] > 0) {
        challenges.cooldowns[k] = Math.max(0, challenges.cooldowns[k] - dt);
      }
    }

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

    this.autoChallengeTimer += dt;
    if (this.autoChallengeTimer >= 0.65) {
      this.autoChallengeTimer = 0;
      if (challenges.autoChallenge1) {
        for (const k of ROW1_CHALLENGES) {
          if (k === 'pop' && this.state.popTotalEarned >= this.state.maxPop) continue;
          if (challenges.cooldowns[k] <= 0) {
            this.triggerChallenge(k, true);
            break;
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

    const rangePx = getVisualRangeRadius(derived.attackRange);

    // Always-active Combat Aura passive field (Frost slow / Crit armor shred) within Thief's attack range!
    if (derived.activeAura === 'frost' && derived.auraFrostSlow > 0) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - thief.x, e.y - thief.y) <= rangePx + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 0.35);
          e.slowFactor = Math.max(e.slowFactor, derived.auraFrostSlow);
        }
      }
    } else if (derived.activeAura === 'crit' && derived.auraArmorShredPct > 0) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - thief.x, e.y - thief.y) <= rangePx + e.radius) {
          e.armorShredTimer = Math.max(e.armorShredTimer, 0.35);
        }
      }
    }

    if (thief.blinkPauseTimer > 0) {
      thief.blinkPauseTimer = Math.max(0, thief.blinkPauseTimer - dt);
      return;
    }

    thief.attackCooldown -= dt;
    if (thief.attackCooldown > 0) return;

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
      const aBoss =
        a.kind === 'final_boss' || a.kind === 'stage_boss' || a.kind === 'phantom_beast';
      const bBoss =
        b.kind === 'final_boss' || b.kind === 'stage_boss' || b.kind === 'phantom_beast';
      if (aBoss && !bBoss) return -1;
      if (bBoss && !aBoss) return 1;
      return b.waypointIndex - a.waypointIndex;
    });

    const maxTargets = derived.multishotTargets;
    const chosen = inRange.slice(0, maxTargets);
    const mineDist = Math.hypot(mine.x - thief.x, mine.y - thief.y);
    const canHitMine = mineDist <= rangePx + mine.radius;

    const hitMine = canHitMine && chosen.length < maxTargets;

    if (chosen.length === 0 && !hitMine) {
      thief.attackCooldown = 0.06;
      return;
    }

    thief.attackCooldown = 1 / Math.max(0.2, derived.attacksPerSec);
    thief.attackAnimTimer = 0.14;
    sfx.playSlash();

    const firstX = chosen.length > 0 ? chosen[0].x : mine.x;
    const firstY = chosen.length > 0 ? chosen[0].y : mine.y;
    thief.facing = firstX >= thief.x ? 1 : -1;
    const primaryAngle = Math.atan2(firstY - thief.y, firstX - thief.x);

    this.spawnSlashArc(
      thief.x + Math.cos(primaryAngle) * 20,
      thief.y + Math.sin(primaryAngle) * 20,
      primaryAngle,
      '#fde047'
    );

    // Throw gleaming spinning Gold Coins at each target (white basic damage uses basicAtkDmgMult, NEVER affects steal!)
    for (let i = 0; i < chosen.length; i++) {
      const target = chosen[i];
      this.spawnProjectile({
        kind: 'coin',
        x: thief.x,
        y: thief.y - 8,
        targetId: target.id,
        angle: Math.atan2(target.y - thief.y, target.x - thief.x),
        damage: derived.totalAtk * derived.basicAtkDmgMult,
        isCrit: false,
        ignoresArmor: false,
        damageType: 'basic',
        speed: 700,
        maxLife: 0.78,
        stunDuration: 0,
        color: '#facc15',
      });
    }

    if (hitMine) {
      this.spawnProjectile({
        kind: 'coin',
        x: thief.x,
        y: thief.y - 8,
        targetId: -1,
        angle: Math.atan2(mine.y - thief.y, mine.x - thief.x),
        damage: 0,
        isCrit: false,
        ignoresArmor: true,
        damageType: 'basic',
        speed: 700,
        maxLife: 0.78,
        stunDuration: 0,
        color: '#fde047',
      });
    }

    if (derived.totalAgi > 0 && Math.random() < 0.1) {
      this.fireEnergyWaveFan('agi_wave', primaryAngle, derived.agiWaveDamage);
      sfx.playWaveProc('agi');
    }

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
        ignoresArmor: true,
        damageType: isPhys ? 'phys' : 'magic',
        speed: isPhys ? 470 : 430,
        maxLife: 0.95,
        stunDuration: 0,
        color: isPhys ? '#fb923c' : '#38bdf8',
      });
    }
  }

  // ============================================================
  // Module 7: TianShu 4-Skill Combat Procs (15% on basic & multishot hits)
  // ============================================================
  private tryProcTianShuSkills(primaryTarget: Enemy) {
    const { state, derived } = this;
    const procChance = derived.tianshuProcChance;

    for (let s = 0; s < state.tianshuSlots.length; s++) {
      const slot = state.tianshuSlots[s];
      if (!slot.skillId || slot.level <= 0) continue;
      if (Math.random() >= procChance) continue;

      this.executeTianShuSkill(slot.skillId, slot.level, primaryTarget);
    }
  }

  private executeTianShuSkill(skillId: TianShuSkillId, level: number, target: Enemy) {
    const { derived, state } = this;
    const agi = Math.max(10, derived.totalAgi);
    const int = Math.max(10, derived.totalInt);

    if (skillId === 'purple_chain') {
      // 紫电连锁: chains up to 5 targets, AGI * 25 * lv, Phys, can crit
      const isCrit = Math.random() < derived.physCritChance;
      const dmg = agi * 25 * level * derived.physDmgMult * (isCrit ? derived.physCritMult : 1);
      const hitSet = new Set<number>();
      const points: Array<{ x: number; y: number }> = [{ x: state.thief.x, y: state.thief.y - 12 }];

      let current: Enemy | null = target;
      for (let hop = 0; hop < 5 && current; hop++) {
        hitSet.add(current.id);
        points.push({ x: current.x, y: current.y - 8 });
        this.applyDamageToEnemy(current, dmg, true, isCrit, '#c084fc', 'phys');
        this.spawnBurstParticles(current.x, current.y, '#c084fc', 4);

        // Find nearest next unhit enemy
        let nearest: Enemy | null = null;
        let bestDist = 240;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active || e.invulnerable || hitSet.has(e.id)) continue;
          const d = Math.hypot(e.x - current.x, e.y - current.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = e;
          }
        }
        current = nearest;
      }
      this.spawnLightningChain(points, '#d8b4fe');
      sfx.playWaveProc('agi');
    } else if (skillId === 'sword_slash') {
      // 剑气裂空: piercing golden-cyan slash wave, AGI * 40 * lv, Phys, can crit
      const isCrit = Math.random() < derived.physCritChance;
      const dmg = agi * 40 * level * derived.physDmgMult * (isCrit ? derived.physCritMult : 1);
      const angle = Math.atan2(target.y - state.thief.y, target.x - state.thief.x);
      this.spawnProjectile({
        kind: 'sword_slash',
        x: state.thief.x,
        y: state.thief.y - 6,
        targetId: null,
        angle,
        damage: dmg,
        isCrit,
        ignoresArmor: true,
        damageType: 'phys',
        speed: 560,
        maxLife: 1.0,
        stunDuration: 0,
        color: '#22d3ee',
      });
      sfx.playWaveProc('agi');
    } else if (skillId === 'arcane_meteor') {
      // 奥术星落: arcane meteor AoE, INT * 35 * lv, Magic, can crit
      const isCrit = Math.random() < derived.magicCritChance;
      const dmg = int * 35 * level * derived.magicDmgMult * (isCrit ? derived.magicCritMult : 1);
      const cx = target.x;
      const cy = target.y;
      this.spawnLightPillar(cx, cy, 48, '#a855f7', 'meteor');
      this.spawnShockwave(cx, cy, 115, '#c084fc');
      this.spawnBurstParticles(cx, cy, '#d8b4fe', 12);
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.invulnerable) continue;
        if (Math.hypot(e.x - cx, e.y - cy) <= 115 + e.radius) {
          this.applyDamageToEnemy(e, dmg, true, isCrit, '#c084fc', 'magic');
        }
      }
      sfx.playWaveProc('int');
    } else if (skillId === 'frost_nova') {
      // 玄冰新星: frost nova AoE, INT * 25 * lv + 1.5s chill slow, Magic, can crit
      const isCrit = Math.random() < derived.magicCritChance;
      const dmg = int * 25 * level * derived.magicDmgMult * (isCrit ? derived.magicCritMult : 1);
      const cx = target.x;
      const cy = target.y;
      this.spawnShockwave(cx, cy, 128, '#38bdf8');
      this.spawnBurstParticles(cx, cy, '#7dd3fc', 14);
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - cx, e.y - cy) <= 128 + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 1.5);
          e.slowFactor = Math.max(e.slowFactor, 0.45);
          if (!e.invulnerable) {
            this.applyDamageToEnemy(e, dmg, true, isCrit, '#38bdf8', 'magic');
          }
        }
      }
      sfx.playWaveProc('int');
    }
  }

  private updateTowers(dt: number) {
    const { towers } = this.state;

    for (let tIdx = 0; tIdx < towers.length; tIdx++) {
      const tower = towers[tIdx];
      tower.pulseTimer += dt;
      if (tower.attackCooldown > 0) tower.attackCooldown -= dt;
      if (tower.stormBoltCooldown > 0) tower.stormBoltCooldown -= dt;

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

      let best: Enemy | null = null;
      let bestScore = -1;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        const d = Math.hypot(e.x - tower.x, e.y - tower.y);
        if (d > tower.range) continue;
        let score = e.waypointIndex * 100;
        if (e.kind === 'final_boss' || e.kind === 'stage_boss' || e.kind === 'phantom_beast') score += 5000;
        else if (e.kind === 'gold_pig') score += 4500;
        if (e.stunTimer <= 0) score += 800;
        if (score > bestScore) {
          bestScore = score;
          best = e;
        }
      }

      if (!best) continue;

      if (tower.hasStormBolt && tower.stormBoltCooldown <= 0) {
        tower.stormBoltCooldown = TOWER_STORM_BOLT_CD;
        sfx.playStormBolt();
        this.spawnProjectile({
          kind: 'storm_bolt',
          x: tower.x,
          y: tower.y - 24,
          targetId: best.id,
          angle: Math.atan2(best.y - tower.y, best.x - tower.x),
          damage: Math.max(280, this.derived.totalAtk * 0.45),
          isCrit: false,
          ignoresArmor: true,
          damageType: 'magic',
          speed: 520,
          maxLife: 1.2,
          stunDuration: TOWER_STORM_BOLT_STUN,
          color: '#facc15',
        });
      }

      if (tower.attackCooldown <= 0) {
        const towerHaste = 1 + this.derived.auraHasteBonusPct;
        tower.attackCooldown = 0.85 / towerHaste;
        this.spawnProjectile({
          kind: 'tower_arrow',
          x: tower.x,
          y: tower.y - 22,
          targetId: best.id,
          angle: Math.atan2(best.y - tower.y, best.x - tower.x),
          damage: 45 + this.state.wave * 35 + Math.floor(this.derived.totalAtk * 0.12),
          isCrit: false,
          ignoresArmor: false,
          damageType: 'basic',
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

      if (p.kind === 'agi_wave' || p.kind === 'int_wave' || p.kind === 'sword_slash') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const hitPad = p.kind === 'sword_slash' ? 28 : 16;
        for (let j = 0; j < this.enemies.length; j++) {
          const e = this.enemies[j];
          if (!e.active || e.invulnerable) continue;
          if (p.hitIds.includes(e.id)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d <= e.radius + hitPad) {
            p.hitIds.push(e.id);
            const col =
              p.kind === 'sword_slash'
                ? '#22d3ee'
                : p.kind === 'agi_wave'
                ? '#fb923c'
                : '#38bdf8';
            this.applyDamageToEnemy(e, p.damage, true, p.isCrit, col, p.damageType);
          }
        }
        continue;
      }

      if (p.targetId === -1) {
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
        if (p.kind === 'coin' || p.kind === 'dagger') {
          this.onThiefHitEnemy(target, p.damage);
        } else if (p.kind === 'storm_bolt') {
          target.stunTimer = Math.max(target.stunTimer, p.stunDuration);
          this.spawnShockwave(target.x, target.y, 48, '#facc15');
          this.spawnFloatingText(target.x, target.y - 28, '眩晕 2.5s!', '#fde047', 1.0, false, false);
          if (!target.invulnerable && target.shieldActiveTimer <= 0) {
            this.applyDamageToEnemy(target, p.damage, true, false, '#facc15', 'magic');
          }
        } else {
          if (!target.invulnerable && target.shieldActiveTimer <= 0) {
            this.applyDamageToEnemy(target, p.damage, false, false, '#cbd5e1', 'basic');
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
      derived.activeAura === 'gold' ? '#fef08a' : '#fde047',
      0.95,
      false,
      true
    );
    this.spawnFlyingCoin(state.mine.x, state.mine.y - 12, false);
    this.spawnCoinSparks(state.mine.x, state.mine.y - 8, derived.activeAura === 'gold' ? 6 : 4);
  }

  private onThiefHitEnemy(enemy: Enemy, rawWhiteDmg: number) {
    const { state, derived } = this;
    state.thief.totalHits++;

    const isPig = enemy.kind === 'gold_pig';
    const stolen = isPig
      ? derived.goldStealPig
      : Math.max(1, Math.round(derived.goldStealCreep * enemy.goldStealMult));

    state.gold += stolen;
    state.thief.totalGoldStolen += stolen;

    if (derived.woodPerHit > 0) {
      state.wood += derived.woodPerHit * (1 + derived.woodBonusPct);
    }

    enemy.hitFlashTimer = 0.045;
    enemy.squashTimer = 0.09;

    sfx.playCoin(isPig);

    if (isPig) {
      this.triggerHaptic('light');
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
      this.spawnCoinSparks(enemy.x, enemy.y, 6);
    } else {
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 20,
        enemy.y - 22,
        `+${formatNumber(stolen)}`,
        enemy.buffMechanic === 'treasure' ? '#fef08a' : '#fde047',
        0.88,
        false,
        true
      );
      if (Math.random() < 0.55) {
        this.spawnFlyingCoin(enemy.x, enemy.y - 8, false);
      }
      this.spawnCoinSparks(enemy.x, enemy.y - 4, 4);
    }

    // White basic damage (blocked if invulnerable OR Trial 6 shield active!)
    if (!enemy.invulnerable) {
      this.applyDamageToEnemy(enemy, rawWhiteDmg, false, false, '#ffffff', 'basic');
    }

    // Module 7: TianShu 4-slot passive procs (15% on every basic & multishot hit!)
    if (!isPig) {
      this.tryProcTianShuSkills(enemy);
    }
  }

  private applyDamageToEnemy(
    enemy: Enemy,
    damage: number,
    ignoresArmor: boolean,
    isCrit: boolean,
    color: string,
    damageType: 'basic' | 'phys' | 'magic' = 'basic'
  ) {
    if (!enemy.active || enemy.invulnerable) return;

    // Trial 6: Golden Invulnerability Bubble Shield blocks all damage!
    if (enemy.shieldActiveTimer > 0) {
      if (Math.random() < 0.25) {
        this.spawnFloatingText(enemy.x, enemy.y - 20, '护盾免疫', '#fde047', 0.85, false, false);
      }
      return;
    }

    // Wave Buff: 幻影 (15% dodge damage while still having yielded stolen gold!)
    if (enemy.buffMechanic === 'phantom' && Math.random() < 0.15) {
      this.spawnFloatingText(enemy.x, enemy.y - 18, '闪避', '#67e8f9', 0.82, false, false);
      return;
    }

    let dmg = damage;
    // Wave Buff: 魔抗鳞 (-25% magic dmg) / 物抗骨 (+25% magic dmg taken)
    if (damageType === 'magic') {
      if (enemy.buffMechanic === 'spell_ward') dmg *= 0.75;
      else if (enemy.buffMechanic === 'bone_guard') dmg *= 1.25;
    }

    const effectiveArmor =
      enemy.armorShredTimer > 0 ? enemy.armor * (1 - this.derived.auraArmorShredPct) : enemy.armor;
    const finalDmg = ignoresArmor ? dmg : dmg * (1 - getArmorReduction(effectiveArmor));

    // Wave Buff: 护盾 absorbs damage into barrierHp first
    if (enemy.barrierHp > 0) {
      if (enemy.barrierHp >= finalDmg) {
        enemy.barrierHp -= finalDmg;
      } else {
        const overflow = finalDmg - enemy.barrierHp;
        enemy.barrierHp = 0;
        enemy.hp -= overflow;
      }
    } else {
      enemy.hp -= finalDmg;
    }

    // Wave Buff: 狂怒 triggers below 40% HP
    if (enemy.buffMechanic === 'frenzy' && !enemy.frenzied && enemy.hp > 0 && enemy.hp / enemy.maxHp <= 0.4) {
      enemy.frenzied = true;
      this.spawnFloatingText(enemy.x, enemy.y - 26, '狂怒!', '#fb7185', 0.9, false, false);
    }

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

    // Lucky Point milestone every 250 kills
    const killLuckyTarget = Math.floor(state.totalKillsCount / 250);
    if (killLuckyTarget > state.roguelike.luckyEarnedFromKills) {
      const add = killLuckyTarget - state.roguelike.luckyEarnedFromKills;
      state.roguelike.luckyEarnedFromKills = killLuckyTarget;
      state.roguelike.luckyPoints += add;
    }

    // Phantom Beast Archive Kill (Central Plaza!)
    if (enemy.kind === 'phantom_beast' && enemy.phantomBeastId) {
      const res = metaStore.recordBeastDefeated(enemy.phantomBeastId);
      sfx.playEvolution();
      this.triggerHaptic('success');
      if (res.counted) {
        this.showToast(
          `击败幻兽【${enemy.name}】！存档+1 (今日 ${res.todayKills}/8 · 累计 ${res.totalKills})`
        );
      } else {
        this.showToast(`击败幻兽【${enemy.name}】（今日已达 8/8 次上限）`);
      }
      this.notify();
    }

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

    if (derived.killStrGain > 0) state.thief.baseStr += derived.killStrGain;
    if (derived.killAgiGain > 0) state.thief.baseAgi += derived.killAgiGain;
    if (derived.killIntGain > 0) state.thief.baseInt += derived.killIntGain;

    // Wave Buff: 余烬 death pulse hastes nearby creeps for 2.5s
    if (enemy.buffMechanic === 'ember') {
      this.spawnShockwave(enemy.x, enemy.y, 88, '#fb923c');
      for (let i = 0; i < this.enemies.length; i++) {
        const other = this.enemies[i];
        if (!other.active || other.kind === 'gold_pig') continue;
        if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 135) {
          other.hasteTimer = Math.max(other.hasteTimer, 2.5);
        }
      }
    }

    this.spawnBurstParticles(enemy.x, enemy.y, enemy.isChallenge ? '#c084fc' : enemy.themeColor ?? '#f87171', 8);
  }

  private updateEnemies(dt: number) {
    const { state } = this;
    const hasTrial6 = state.activeTrials.includes('trial6');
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
      if (e.hasteTimer > 0) e.hasteTimer = Math.max(0, e.hasteTimer - dt);
      if (e.armorShredTimer > 0) e.armorShredTimer = Math.max(0, e.armorShredTimer - dt);

      // Wave Buff: 再生 (2% maxHP/s regeneration)
      if (e.buffMechanic === 'regen' && !e.invulnerable && e.hp > 0 && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02 * dt);
      }

      // Trial 6: Periodic Golden Invulnerability Bubble Shield (2.0s every 8.0s)
      if (hasTrial6 && e.kind !== 'gold_pig' && !e.invulnerable) {
        if (e.shieldActiveTimer > 0) {
          e.shieldActiveTimer = Math.max(0, e.shieldActiveTimer - dt);
        } else {
          e.shieldCycleTimer -= dt;
          if (e.shieldCycleTimer <= 0) {
            e.shieldActiveTimer = 2.0;
            e.shieldCycleTimer = 8.0;
          }
        }
      }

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

      if (e.stunTimer <= 0) {
        const frenzyMult = e.frenzied ? 1.35 : 1.0;
        const hasteMult = e.hasteTimer > 0 ? 1.2 : 1.0;
        const speed = e.baseSpeed * frenzyMult * hasteMult * (1 - Math.min(0.7, e.slowFactor));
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
              if (e.kind === 'gold_pig' || e.kind === 'phantom_beast') {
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
          ? '终极BOSS突破防线！基地沦陷'
          : `阶段BOSS逃脱！扣除 ${enemy.leakDamage} 点基地生命 (剩余 ${state.baseHp}/${state.maxBaseHp})`
      );
    }

    if (state.baseHp <= 0) {
      state.phase = 'defeat';
      if (!state.matchRecorded) {
        state.matchRecorded = true;
        metaStore.recordMatchCompleted(
          state.difficulty,
          state.activeTrials,
          false,
          state.mode === 'endless' ? state.wave : 0
        );
      }
      sfx.playBossHorn();
      this.triggerHaptic('error');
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
        this.state.goldHudPulse = 1.0;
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

    for (let i = 0; i < this.lightningChains.length; i++) {
      const lc = this.lightningChains[i];
      if (!lc.active) continue;
      lc.life += dt;
      if (lc.life >= lc.maxLife) lc.active = false;
    }

    for (let i = 0; i < this.lightPillars.length; i++) {
      const lp = this.lightPillars[i];
      if (!lp.active) continue;
      lp.life += dt;
      if (lp.life >= lp.maxLife) lp.active = false;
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
    phantomBeastId?: PhantomBeastId;
    waveNum?: number;
    visualOverlay?: string;
    themeColor?: string;
    accentColor?: string;
    buffMechanic?: string;
    buffTag?: string;
    barrierHp?: number;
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
        e.shieldCycleTimer = 3.5 + Math.random() * 4.0;
        e.shieldActiveTimer = 0;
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
        e.phantomBeastId = cfg.phantomBeastId;
        e.waveNum = cfg.waveNum ?? 0;
        e.visualOverlay = cfg.visualOverlay;
        e.themeColor = cfg.themeColor;
        e.accentColor = cfg.accentColor;
        e.buffMechanic = cfg.buffMechanic;
        e.buffTag = cfg.buffTag;
        e.barrierHp = cfg.barrierHp ?? 0;
        e.maxBarrierHp = cfg.barrierHp ?? 0;
        e.hasteTimer = 0;
        e.frenzied = false;
        e.armorShredTimer = 0;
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
    damageType?: 'basic' | 'phys' | 'magic';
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
        p.spinPhase = Math.random() * Math.PI * 2;
        p.vx = Math.cos(cfg.angle) * cfg.speed;
        p.vy = Math.sin(cfg.angle) * cfg.speed;
        p.targetId = cfg.targetId;
        p.damage = cfg.damage;
        p.isCrit = cfg.isCrit;
        p.ignoresArmor = cfg.ignoresArmor;
        p.damageType = cfg.damageType ?? 'basic';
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
    if (this.state.settings.hideFloatingText && !isCrit) return;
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
        pt.isCoinSpark = false;
        pt.spinOffset = 0;
        spawned++;
      }
    }
  }

  private spawnCoinSparks(x: number, y: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        const a = Math.random() * Math.PI * 2;
        const spd = 55 + Math.random() * 115;
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.vx = Math.cos(a) * spd;
        pt.vy = Math.sin(a) * spd - 24;
        pt.size = 3.2 + Math.random() * 2.2;
        pt.color = spawned % 2 === 0 ? '#fef08a' : '#facc15';
        pt.life = 0;
        pt.maxLife = 0.34 + Math.random() * 0.2;
        pt.isCoinSpark = true;
        pt.spinOffset = Math.random() * Math.PI * 2;
        spawned++;
      }
    }
  }

  private triggerScreenShake(intensity: number, duration = 0.24) {
    this.state.screenShakeIntensity = Math.max(this.state.screenShakeIntensity, intensity);
    this.state.screenShakeTimer = Math.max(this.state.screenShakeTimer, duration);
  }

  private spawnLightningChain(points: Array<{ x: number; y: number }>, color: string) {
    for (let i = 0; i < this.lightningChains.length; i++) {
      const lc = this.lightningChains[i];
      if (!lc.active) {
        lc.active = true;
        lc.points = points;
        lc.color = color;
        lc.life = 0;
        lc.maxLife = 0.34;
        return;
      }
    }
  }

  private spawnLightPillar(
    x: number,
    y: number,
    width: number,
    color: string,
    kind: 'meteor' | 'saint'
  ) {
    for (let i = 0; i < this.lightPillars.length; i++) {
      const lp = this.lightPillars[i];
      if (!lp.active) {
        lp.active = true;
        lp.x = x;
        lp.y = y;
        lp.width = width;
        lp.color = color;
        lp.kind = kind;
        lp.life = 0;
        lp.maxLife = kind === 'saint' ? 1.0 : 0.52;
        return;
      }
    }
  }

  // ============================================================
  // Stage 1 Player Actions (Canvas, Thief, Challenges, Attr/Res/Defense)
  // ============================================================
  public handleCanvasTap(worldX: number, worldY: number) {
    sfx.unlock();
    const { mine, towers } = this.state;

    if (Math.hypot(worldX - mine.x, worldY - mine.y) <= mine.radius + 14) {
      this.state.selectedWorldEntity =
        this.state.selectedWorldEntity === 'mine' ? null : 'mine';
      sfx.playUpgrade();
      this.notify();
      return;
    }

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
    thief.blinkPauseTimer = THIEF_BLINK_PAUSE;
    this.hasBlinkedThisRun = true;
    this.spawnShockwave(clampedX, clampedY, 38, '#38bdf8');
    this.spawnBurstParticles(clampedX, clampedY, '#38bdf8', 7);
    sfx.playBlink();
    this.notify();
  }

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
      // Talent: 天道酬勤 refunds 25% wood on evolution!
      if (state.roguelike.talentId === 'diligent') {
        state.wood += Math.round(cost.wood * 0.25);
      }
      state.thief.evoLevel = nextLv;
      evolved++;
    }

    if (evolved > 0) {
      const appearance = getEvoAppearance(state.thief.evoLevel);
      const nextMult = getEvoStealMult(state.thief.evoLevel).toFixed(1);
      sfx.playEvolution();
      this.triggerHaptic('medium');
      this.triggerScreenShake(5.5, 0.28);
      this.spawnLightPillar(state.thief.x, state.thief.y, 82, appearance.palette.glowColor, 'saint');
      this.spawnShockwave(state.thief.x, state.thief.y, 132, appearance.palette.glowColor);
      this.spawnCoinSparks(state.thief.x, state.thief.y - 10, 18);
      this.spawnBurstParticles(state.thief.x, state.thief.y, appearance.palette.nameColor, 18);
      this.spawnFloatingText(
        state.thief.x,
        state.thief.y - 98,
        `✨ 升阶变身：【${state.thief.evoLevel}阶 · ${appearance.formName}】！`,
        appearance.palette.nameColor,
        1.32,
        true,
        false
      );
      this.showToast(
        `✨ 升阶变身：【${state.thief.evoLevel}阶 · ${appearance.formName}】！偷金×${nextMult}`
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

  // ============================================================
  // 4 Always-Visible Combat Auras: Instant Free Switch + Upgrade
  // ============================================================
  public selectOrUnlockAura(id: CombatAuraId): boolean {
    sfx.unlock();
    const { state } = this;
    const cfg = COMBAT_AURAS.find((a) => a.id === id);
    if (!cfg) return false;

    const lv = state.thief.auras.levels[id];
    if (lv >= 1) {
      if (state.thief.auras.active === id) return true;
      state.thief.auras.active = id;
      sfx.playBlink();
      this.spawnShockwave(state.thief.x, state.thief.y, 70, cfg.borderColor);
      this.spawnBurstParticles(state.thief.x, state.thief.y, cfg.color, 10);
      this.showToast(`光环切换：${cfg.emoji} ${cfg.name} Lv.${lv}`);
      this.notify();
      return true;
    }

    // Locked (Lv.0) -> Unlock Lv.1 and activate immediately
    const cost = getAuraUpgradeCost(1);
    if (state.gold < cost.gold || state.wood < cost.wood) {
      sfx.playError();
      this.showToast(`解锁【${cfg.name}】需 ${formatNumber(cost.gold)} 金币`);
      this.notify();
      return false;
    }
    state.gold -= cost.gold;
    state.wood -= cost.wood;
    state.thief.auras.levels[id] = 1;
    state.thief.auras.active = id;
    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.spawnShockwave(state.thief.x, state.thief.y, 95, cfg.borderColor);
    this.spawnBurstParticles(state.thief.x, state.thief.y, cfg.color, 16);
    this.showToast(`✨ 解锁并激活 ${cfg.emoji} ${cfg.name} Lv.1！`);
    this.notify();
    return true;
  }

  public upgradeAura(id: CombatAuraId): boolean {
    sfx.unlock();
    const { state } = this;
    const cfg = COMBAT_AURAS.find((a) => a.id === id);
    if (!cfg) return false;

    const currentLv = state.thief.auras.levels[id];
    if (currentLv >= MAX_AURA_LV) {
      sfx.playError();
      this.showToast(`${cfg.name} 已满级 Lv.${MAX_AURA_LV}！`);
      this.notify();
      return false;
    }

    const nextLv = currentLv + 1;
    const cost = getAuraUpgradeCost(nextLv);
    if (state.gold < cost.gold || state.wood < cost.wood) {
      sfx.playError();
      this.showToast(
        `升级【${cfg.name} Lv.${nextLv}】需 ${formatNumber(cost.gold)}金${
          cost.wood > 0 ? ` + ${formatNumber(cost.wood)}木` : ''
        }`
      );
      this.notify();
      return false;
    }

    state.gold -= cost.gold;
    state.wood -= cost.wood;
    state.thief.auras.levels[id] = nextLv;
    state.thief.auras.active = id;
    sfx.playUpgrade();
    this.triggerHaptic('light');
    this.spawnShockwave(state.thief.x, state.thief.y, 82, cfg.borderColor);
    this.spawnBurstParticles(state.thief.x, state.thief.y, cfg.color, 12);
    this.showToast(`${cfg.emoji} ${cfg.name} 升至 Lv.${nextLv}！`);
    this.notify();
    return true;
  }

  public castStomp(): boolean {
    sfx.unlock();
    const { thief } = this.state;
    if (thief.stompCooldown > 0) {
      sfx.playError();
      return false;
    }

    thief.stompCooldown = THIEF_STOMP_CD;
    sfx.playStomp();
    this.triggerHaptic('medium');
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
    const hp = 110 * Math.pow(1.24, Math.min(waveRef - 1, 55)) * meta.hpMult * preset.hpMult;
    const armor = Math.floor(
      meta.armorBase + (meta.row === 1 ? waveRef * 0.45 : waveRef * 0.9) + preset.armorBonus
    );
    const stageScale = 1 + Math.floor(waveRef / 5) * 0.45;
    // Ensure Row 2 Elites drop Crystals reliably so TianShu is actively usable!
    const crystalTierMult = state.difficulty >= 6 ? 2.5 : 1.5;
    const crystalExtra = state.archiveHook.crystalBonus;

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
        rewardKillsIgnoreEff = true;
        break;
      case 'pop':
        rewardPop = 1;
        break;
      case 'ogre':
        rewardGold = Math.round(65_000 * stageScale);
        rewardWood = 520;
        rewardStatType = 'str';
        rewardStatAmount = Math.round(120 * stageScale);
        rewardCrystals = Math.round(meta.crystalsBase * crystalTierMult) + crystalExtra;
        break;
      case 'warlock':
        rewardGold = Math.round(110_000 * stageScale);
        rewardWood = 800;
        rewardStatType = 'int';
        rewardStatAmount = Math.round(160 * stageScale);
        rewardCrystals = Math.round(meta.crystalsBase * crystalTierMult) + crystalExtra;
        break;
      case 'dreadlord':
        rewardGold = Math.round(220_000 * stageScale);
        rewardWood = 1_300;
        rewardStatType = 'agi';
        rewardStatAmount = Math.round(220 * stageScale);
        rewardCrystals = Math.round(meta.crystalsBase * crystalTierMult) + crystalExtra;
        break;
      case 'ghoul':
        rewardGold = Math.round(450_000 * stageScale);
        rewardWood = 2_000;
        rewardStatType = 'all';
        rewardStatAmount = Math.round(260 * stageScale);
        rewardCrystals = Math.round(meta.crystalsBase * crystalTierMult) + crystalExtra;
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
      leakDamage: 0,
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
      startWaypoint: 3,
    });

    if (!silent) {
      sfx.playUpgrade();
      this.notify();
    }
    return true;
  }

  public triggerGoldPig(freeBonus = false): boolean {
    sfx.unlock();
    const { challenges } = this.state;
    if (!freeBonus) {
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
    }

    this.summonedPigThisRun = true;
    metaStore.recordPigSummoned();

    this.allocEnemy({
      kind: 'gold_pig',
      sprite: 'gold_pig',
      name: `无敌黄金猪 (${this.derived.pigStealMult}x)`,
      hp: 999_999_999,
      armor: 0,
      baseSpeed: 28,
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
      goldStealMult: this.derived.pigStealMult,
      startX: 600,
      startY: 274,
      startWaypoint: 3,
    });

    sfx.playPigSpawn();
    this.triggerHaptic('medium');
    this.triggerScreenShake(5.0, 0.25);
    this.spawnLightPillar(600, 274, 84, '#fde047', 'saint');
    this.spawnShockwave(600, 274, 130, '#fde047');
    this.spawnCoinSparks(600, 274, 16);
    this.spawnFloatingText(
      600,
      238,
      `🐷 ${this.derived.pigStealMult}倍无敌金猪降临！`,
      '#fef08a',
      1.3,
      true,
      true
    );
    this.showToast(
      freeBonus
        ? `宝物触发！额外无敌金猪现身（${this.derived.pigStealMult}倍偷金）！`
        : `无敌金猪现身！30秒内每次普攻${this.derived.pigStealMult}倍偷金！`
    );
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

  public upgradeGoldMine(): boolean {
    sfx.unlock();
    const { state } = this;
    if (state.mine.level >= GOLD_MINE_LEVELS.length) {
      sfx.playError();
      return false;
    }
    const nextCfg = GOLD_MINE_LEVELS[state.mine.level];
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
  // Module 7 Actions: Amp Tech & TianShu (增幅科技 & 天书修士)
  // ============================================================
  public upgradeAmpTech(key: AmpTechKey): boolean {
    sfx.unlock();
    const { state } = this;
    const cfg = AMP_TECH_CONFIGS.find((c) => c.key === key)!;
    const lvKey = `${key}Lv` as
      | 'physDmgLv'
      | 'physCritDmgLv'
      | 'agiWaveDmgLv'
      | 'magicDmgLv'
      | 'magicCritDmgLv'
      | 'intWaveDmgLv'
      | 'basicAtkDmgLv';
    const pctKey = `${key}Pct` as
      | 'physDmgPct'
      | 'physCritDmgPct'
      | 'agiWaveDmgPct'
      | 'magicDmgPct'
      | 'magicCritDmgPct'
      | 'intWaveDmgPct'
      | 'basicAtkDmgPct';

    let bought = 0;
    for (let i = 0; i < state.bulkMode; i++) {
      const nextLv = state.ampTech[lvKey] + 1;
      const cost = getAmpTechCost(key, nextLv);
      if (state.gold < cost) break;
      state.gold -= cost;
      state.ampTech[lvKey] = nextLv;
      state.ampTech[pctKey] = nextLv * cfg.perLvPct;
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

  public interactTianShuSlot(slotIndex: number): boolean {
    sfx.unlock();
    const { state } = this;
    const slot = state.tianshuSlots[slotIndex];
    if (!slot) return false;

    if (!slot.skillId) {
      // Comprehend a random unlearned skill for 100 水晶
      if (state.crystals < TIANSHU_COMPREHEND_COST) {
        sfx.playError();
        this.showToast(`水晶不足（领悟需 ${TIANSHU_COMPREHEND_COST} 水晶，击杀第2排精英获取）`);
        this.notify();
        return false;
      }
      const learned = new Set(state.tianshuSlots.map((s) => s.skillId).filter(Boolean));
      const unlearned = TIANSHU_SKILLS.filter((sk) => !learned.has(sk.id));
      if (unlearned.length === 0) {
        sfx.playError();
        return false;
      }
      state.crystals -= TIANSHU_COMPREHEND_COST;
      const pick = unlearned[Math.floor(Math.random() * unlearned.length)];
      slot.skillId = pick.id;
      slot.level = 1;
      sfx.playEvolution();
      this.triggerHaptic('medium');
      this.spawnShockwave(state.thief.x, state.thief.y, 110, pick.color);
      this.showToast(`天书领悟成功！习得【${pick.name} Lv.1】`);
      this.notify();
      return true;
    }

    // Upgrade existing slot: 700 + (lv - 1) * 300 水晶
    let upgraded = 0;
    for (let i = 0; i < state.bulkMode; i++) {
      const cost = getTianShuUpgradeCost(slot.level);
      if (state.crystals < cost) break;
      state.crystals -= cost;
      slot.level++;
      upgraded++;
    }

    if (upgraded > 0) {
      const sk = TIANSHU_SKILLS.find((s) => s.id === slot.skillId)!;
      sfx.playUpgrade();
      this.showToast(`【${sk.name}】升至 Lv.${slot.level}！`);
      this.notify();
      return true;
    }

    sfx.playError();
    this.showToast(`水晶不足（升级需 ${getTianShuUpgradeCost(slot.level)} 水晶）`);
    this.notify();
    return false;
  }

  // ============================================================
  // Module 9 Actions: Equipment Shop, 24-Bag, Auto-Sort, 3-in-1 Merge,
  // Quick-Swap Loadout, 1000兆 Point Saint, 9-Slot Devour
  // ============================================================
  public isYBoxUnlocked(): boolean {
    return (
      this.state.difficulty >= 25 ||
      this.state.thief.evoLevel >= 15 ||
      this.state.mode === 'endless'
    );
  }

  private createEquip(kind: EquipKind, tierIndex: number): EquipmentInstance {
    return {
      uid: `eq_${this.nextEquipId++}`,
      kind,
      tierIndex: Math.max(0, Math.min(10, tierIndex)),
    };
  }

  private addEquipToBag(item: EquipmentInstance): boolean {
    const bag = this.state.equipment.bag;
    const emptyIdx = bag.findIndex((s) => s === null);
    if (emptyIdx === -1) return false;
    bag[emptyIdx] = item;
    return true;
  }

  public buyEquipBox(boxTier: 'N' | 'R' | 'Y'): boolean {
    sfx.unlock();
    const { state } = this;
    if (boxTier === 'Y' && !this.isYBoxUnlocked()) {
      sfx.playError();
      this.showToast('Y级装备箱需 N25+ / 小偷15阶 / 无尽模式 解锁！');
      this.notify();
      return false;
    }
    const cost =
      boxTier === 'N' ? EQUIP_BUY_N_COST : boxTier === 'R' ? EQUIP_BUY_R_COST : EQUIP_BUY_Y_COST;
    const tierIndex = boxTier === 'N' ? 0 : boxTier === 'R' ? 1 : 7;

    let bought = 0;
    let lastItem: EquipmentInstance | null = null;
    for (let i = 0; i < state.bulkMode; i++) {
      if (state.gold < cost) break;
      const emptyIdx = state.equipment.bag.findIndex((s) => s === null);
      if (emptyIdx === -1) break;
      state.gold -= cost;
      const def = EQUIP_DEFS[Math.floor(Math.random() * EQUIP_DEFS.length)];
      const inst = this.createEquip(def.kind, tierIndex);
      state.equipment.bag[emptyIdx] = inst;
      lastItem = inst;
      bought++;
    }

    if (bought > 0 && lastItem) {
      sfx.playUpgrade();
      const def = EQUIP_DEFS.find((d) => d.kind === lastItem!.kind)!;
      this.showToast(
        bought > 1
          ? `批量购得 ${bought} 件 [${boxTier}] 装备！`
          : `购得 [${boxTier}] ${def.name}（已入黄砖区）`
      );
      if (state.settings.autoMergeEquip) {
        this.mergeAllEquip(true);
      }
      this.notify();
      return true;
    }

    sfx.playError();
    const hasSpace = state.equipment.bag.some((s) => s === null);
    this.showToast(hasSpace ? `金币不足（需 ${formatNumber(cost)}）` : '黄砖备战区(24格)已满，请先一键合成！');
    this.notify();
    return false;
  }

  public selectEquip(zone: 'equipped' | 'reserve' | 'bag', index: number) {
    const sel = this.state.equipment.selectedItem;
    if (sel && sel.zone === zone && sel.index === index) {
      this.state.equipment.selectedItem = null;
    } else {
      const list =
        zone === 'equipped'
          ? this.state.equipment.equipped
          : zone === 'reserve'
          ? this.state.equipment.reserve
          : this.state.equipment.bag;
      if (list[index]) {
        this.state.equipment.selectedItem = { zone, index };
      } else {
        this.state.equipment.selectedItem = null;
      }
    }
    this.notify();
  }

  public getSelectedEquip(): EquipmentInstance | null {
    const sel = this.state.equipment.selectedItem;
    if (!sel) return null;
    const list =
      sel.zone === 'equipped'
        ? this.state.equipment.equipped
        : sel.zone === 'reserve'
        ? this.state.equipment.reserve
        : this.state.equipment.bag;
    return list[sel.index] ?? null;
  }

  public equipItemFromBag(bagIndex: number): boolean {
    sfx.unlock();
    const eq = this.state.equipment;
    const item = eq.bag[bagIndex];
    if (!item) return false;

    const emptyEquip = eq.equipped.findIndex((s) => s === null);
    if (emptyEquip !== -1) {
      eq.equipped[emptyEquip] = item;
      eq.bag[bagIndex] = null;
      eq.selectedItem = { zone: 'equipped', index: emptyEquip };
    } else {
      // Swap with lowest-tier equipped item
      let lowIdx = 0;
      for (let i = 1; i < eq.equipped.length; i++) {
        if ((eq.equipped[i]?.tierIndex ?? 99) < (eq.equipped[lowIdx]?.tierIndex ?? 99)) {
          lowIdx = i;
        }
      }
      const prev = eq.equipped[lowIdx];
      eq.equipped[lowIdx] = item;
      eq.bag[bagIndex] = prev;
      eq.selectedItem = { zone: 'equipped', index: lowIdx };
    }
    sfx.playUpgrade();
    this.notify();
    return true;
  }

  public unequipToBag(equipIndex: number): boolean {
    sfx.unlock();
    const eq = this.state.equipment;
    const item = eq.equipped[equipIndex];
    if (!item) return false;
    const emptyBag = eq.bag.findIndex((s) => s === null);
    if (emptyBag === -1) {
      sfx.playError();
      this.showToast('黄砖备战区已满，无法卸下！');
      this.notify();
      return false;
    }
    eq.bag[emptyBag] = item;
    eq.equipped[equipIndex] = null;
    eq.selectedItem = null;
    sfx.playUpgrade();
    this.notify();
    return true;
  }

  public moveSelectedToReserve(): boolean {
    sfx.unlock();
    const eq = this.state.equipment;
    const sel = eq.selectedItem;
    if (!sel || sel.zone === 'reserve') return false;
    const srcList = sel.zone === 'equipped' ? eq.equipped : eq.bag;
    const item = srcList[sel.index];
    if (!item) return false;
    const emptyRes = eq.reserve.findIndex((s) => s === null);
    if (emptyRes === -1) {
      sfx.playError();
      this.showToast('换装暂存格(6格)已满！');
      this.notify();
      return false;
    }
    eq.reserve[emptyRes] = item;
    srcList[sel.index] = null;
    eq.selectedItem = { zone: 'reserve', index: emptyRes };
    sfx.playUpgrade();
    this.showToast('已存入换装暂存格（不参与10秒自动整理）');
    this.notify();
    return true;
  }

  public moveReserveToBag(reserveIndex: number): boolean {
    sfx.unlock();
    const eq = this.state.equipment;
    const item = eq.reserve[reserveIndex];
    if (!item) return false;
    const emptyBag = eq.bag.findIndex((s) => s === null);
    if (emptyBag === -1) {
      sfx.playError();
      this.showToast('黄砖备战区已满！');
      this.notify();
      return false;
    }
    eq.bag[emptyBag] = item;
    eq.reserve[reserveIndex] = null;
    eq.selectedItem = null;
    sfx.playUpgrade();
    this.notify();
    return true;
  }

  /** 1-Tap Quick Swap: 打钱套 <-> 爆发套 */
  public quickSwapLoadout() {
    sfx.unlock();
    const eq = this.state.equipment;
    const temp = eq.equipped;
    eq.equipped = eq.reserve;
    eq.reserve = temp;
    eq.activeSetLabel = eq.activeSetLabel === '打钱套' ? '爆发套' : '打钱套';
    eq.selectedItem = null;
    sfx.playBlink();
    this.triggerHaptic('light');
    this.showToast(`一键换装完成！当前方案：【${eq.activeSetLabel}】`);
    this.notify();
  }

  /** Reforge selected item (50万 gold -> rerolls item type at same tier) */
  public reforgeSelectedEquip(): boolean {
    sfx.unlock();
    const item = this.getSelectedEquip();
    if (!item) {
      sfx.playError();
      this.showToast('请先选中一件装备再重铸');
      this.notify();
      return false;
    }
    if (this.state.gold < EQUIP_REFORGE_COST) {
      sfx.playError();
      this.showToast(`金币不足（重铸需 ${formatNumber(EQUIP_REFORGE_COST)}）`);
      this.notify();
      return false;
    }
    this.state.gold -= EQUIP_REFORGE_COST;
    const others = EQUIP_DEFS.filter((d) => d.kind !== item.kind);
    const pick = others[Math.floor(Math.random() * others.length)];
    item.kind = pick.kind;
    sfx.playUpgrade();
    this.showToast(`重铸成功！变为 [${EQUIP_TIERS[item.tierIndex].code}] ${pick.name}`);
    this.notify();
    return true;
  }

  /** Auto-Sort Yellow-Brick 24-slot bag ONLY (never scrambles reserve or drops player's bag selection!) */
  public sortEquipBag(silent = false) {
    const eq = this.state.equipment;
    const selectedBagUid =
      eq.selectedItem?.zone === 'bag' ? eq.bag[eq.selectedItem.index]?.uid ?? null : null;

    const items = eq.bag.filter((x): x is EquipmentInstance => x !== null);
    items.sort((a, b) => {
      if (b.tierIndex !== a.tierIndex) return b.tierIndex - a.tierIndex;
      return a.kind.localeCompare(b.kind);
    });
    for (let i = 0; i < 24; i++) {
      eq.bag[i] = items[i] ?? null;
    }
    eq.autoSortTimer = EQUIP_AUTO_SORT_INTERVAL;
    if (eq.selectedItem?.zone === 'bag') {
      if (selectedBagUid) {
        const newIdx = eq.bag.findIndex((x) => x?.uid === selectedBagUid);
        eq.selectedItem = newIdx >= 0 ? { zone: 'bag', index: newIdx } : null;
      } else {
        eq.selectedItem = null;
      }
    }
    if (!silent) {
      sfx.playUpgrade();
      this.notify();
    }
  }

  /** 1-Tap Merge (Hotkey G): 3 same-tier items in bag -> 1 next-tier item (up to Z+) */
  public mergeAllEquip(silent = false): number {
    if (!silent) sfx.unlock();
    const eq = this.state.equipment;
    let totalMerges = 0;
    let highestCreatedTier = -1;

    let mergedInPass = true;
    while (mergedInPass) {
      mergedInPass = false;
      // Group indices by tierIndex (0..8 merge up to 9=Z+; 圣级 requires 1000兆点圣!)
      for (let tier = 0; tier <= 8; tier++) {
        const indices: number[] = [];
        for (let i = 0; i < 24; i++) {
          const it = eq.bag[i];
          if (it && it.tierIndex === tier) indices.push(i);
        }
        if (indices.length >= 3) {
          const take = indices.slice(0, 3);
          const kinds = take.map((idx) => eq.bag[idx]!.kind);
          // Clear 3 consumed items
          for (const idx of take) eq.bag[idx] = null;
          // If 2+ share kind, preserve that kind; otherwise random authentic kind
          let outKind: EquipKind;
          if (kinds[0] === kinds[1] || kinds[0] === kinds[2]) outKind = kinds[0];
          else if (kinds[1] === kinds[2]) outKind = kinds[1];
          else outKind = EQUIP_DEFS[Math.floor(Math.random() * EQUIP_DEFS.length)].kind;

          const newItem = this.createEquip(outKind, tier + 1);
          eq.bag[take[0]] = newItem;
          totalMerges++;
          highestCreatedTier = Math.max(highestCreatedTier, tier + 1);
          mergedInPass = true;
          break;
        }
      }
    }

    if (totalMerges > 0) {
      this.sortEquipBag(true);
      if (!silent) {
        sfx.playEvolution();
        this.triggerHaptic(highestCreatedTier >= 3 ? 'heavy' : 'light');
      }
      if (highestCreatedTier >= 3) {
        // SSR+ / Z / Saint merge celebration VFX!
        const tierCode = EQUIP_TIERS[highestCreatedTier].code;
        this.triggerScreenShake(5.5, 0.26);
        this.spawnLightPillar(this.state.thief.x, this.state.thief.y, 82, '#fde047', 'saint');
        this.spawnShockwave(this.state.thief.x, this.state.thief.y, 145, EQUIP_TIERS[highestCreatedTier].border);
        this.spawnCoinSparks(this.state.thief.x, this.state.thief.y - 12, 18);
        this.spawnFloatingText(
          this.state.thief.x,
          this.state.thief.y - 52,
          `✨ 合成突破 [${tierCode}]！`,
          EQUIP_TIERS[highestCreatedTier].color,
          1.3,
          true,
          false
        );
      }
      this.showToast(
        `一键合成 ${totalMerges} 次！最高合成 [${EQUIP_TIERS[highestCreatedTier].code}] 阶装备`
      );
      this.notify();
    } else if (!silent) {
      sfx.playError();
      this.showToast('黄砖区内暂无可3合1的同阶装备（Z+需点圣突破）');
      this.notify();
    }
    return totalMerges;
  }

  /** Breakthrough 点圣 (1,000 兆金币 = 1e15): Z+ -> 圣级 + Sacred Affix + Golden Pillar + Haptics */
  public breakthroughSaint(): boolean {
    sfx.unlock();
    const { state } = this;
    let target = this.getSelectedEquip();
    if (!target || target.tierIndex !== 9) {
      // Fallback: find first Z+ in equipped or bag
      target =
        state.equipment.equipped.find((it) => it && it.tierIndex === 9) ??
        state.equipment.bag.find((it) => it && it.tierIndex === 9) ??
        null;
    }
    if (!target || target.tierIndex !== 9) {
      sfx.playError();
      this.showToast('请选中一件 [Z+] 品质装备进行点圣突破！');
      this.notify();
      return false;
    }
    if (state.gold < EQUIP_SAINT_COST) {
      sfx.playError();
      this.showToast(`金币不足（点圣需 1,000兆 金币）`);
      this.notify();
      return false;
    }

    state.gold -= EQUIP_SAINT_COST;
    target.tierIndex = 10; // 圣级!
    const affix = SACRED_AFFIX_POOL[Math.floor(Math.random() * SACRED_AFFIX_POOL.length)];
    target.sacredAffix = { ...affix };

    sfx.playEvolution();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(7.5, 0.36);
    this.spawnLightPillar(state.thief.x, state.thief.y, 96, '#fde047', 'saint');
    this.spawnShockwave(state.thief.x, state.thief.y, 195, '#facc15');
    this.spawnCoinSparks(state.thief.x, state.thief.y - 10, 24);
    this.spawnBurstParticles(state.thief.x, state.thief.y, '#fef08a', 20);
    this.spawnFloatingText(
      state.thief.x,
      state.thief.y - 56,
      `✨ 点圣成功！[圣级]觉醒！`,
      '#fef08a',
      1.38,
      true,
      false
    );

    const def = EQUIP_DEFS.find((d) => d.kind === target!.kind)!;
    this.showToast(`✨ 点圣成功！[圣级]${def.name} 觉醒【${affix.label}】！`);
    this.notify();
    return true;
  }

  /** Devour 吞噬装备 (up to 9 permanent Z+ / 圣级 items) */
  public devourSelectedEquip(): boolean {
    sfx.unlock();
    const eq = this.state.equipment;
    if (eq.devoured.length >= EQUIP_DEVOUR_MAX) {
      sfx.playError();
      this.showToast(`吞噬槽已满 (${EQUIP_DEVOUR_MAX}/${EQUIP_DEVOUR_MAX})`);
      this.notify();
      return false;
    }

    const sel = eq.selectedItem;
    const item = this.getSelectedEquip();
    if (!sel || !item || item.tierIndex < 9) {
      sfx.playError();
      this.showToast('仅可吞噬 [Z+] 或 [圣级] 装备！请先选中目标装备');
      this.notify();
      return false;
    }

    const list =
      sel.zone === 'equipped' ? eq.equipped : sel.zone === 'reserve' ? eq.reserve : eq.bag;
    list[sel.index] = null;
    eq.devoured.push(item);
    eq.selectedItem = null;

    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.spawnShockwave(this.state.thief.x, this.state.thief.y, 120, '#e879f9');
    const def = EQUIP_DEFS.find((d) => d.kind === item.kind)!;
    this.showToast(
      `吞噬成功！[${EQUIP_TIERS[item.tierIndex].code}]${def.name} 永久入体 (${eq.devoured.length}/${EQUIP_DEVOUR_MAX})`
    );
    this.notify();
    return true;
  }

  // ============================================================
  // Module 10 Actions: Talent, 3:00 Invest, 4-in-1 Draw, All-In, Lucky, 12:00 Treasure
  // ============================================================
  public pickTalent(id: TalentId) {
    sfx.unlock();
    const rl = this.state.roguelike;
    rl.talentId = id;
    rl.talentModalOpen = false;
    if (id === 'midas') {
      this.state.gold += 150_000;
    }
    const def = TALENT_POOL.find((t) => t.id === id)!;
    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.showToast(`开局天赋激活：【${def.name}】`);
    this.notify();
  }

  public dismissTalentModal() {
    this.state.roguelike.talentModalOpen = false;
    this.notify();
  }

  public openTalentModal() {
    if (!this.state.roguelike.talentId) {
      this.state.roguelike.talentModalOpen = true;
      this.notify();
    }
  }

  public investGold(option: 'safe' | 'risky'): boolean {
    sfx.unlock();
    const { state } = this;
    const rl = state.roguelike;
    if (rl.investCooldown > 0) {
      sfx.playError();
      this.showToast('投资窗口冷却中（每3分钟开放1次）');
      this.notify();
      return false;
    }
    const stake = Math.floor(state.gold * 0.5);
    if (stake < 10_000) {
      sfx.playError();
      this.showToast('需至少持有 2万 金币才能开启投资');
      this.notify();
      return false;
    }

    state.gold -= stake;
    rl.investCooldown = INVEST_COOLDOWN;

    if (option === 'safe') {
      const payout = Math.round(stake * 1.8);
      rl.activeInvestment = {
        investedGold: stake,
        payoutGold: payout,
        remainingTimer: INVEST_COOLDOWN,
      };
      sfx.playUpgrade();
      this.showToast(`稳健投资 ${formatNumber(stake)} 金！180秒后返还 ${formatNumber(payout)}`);
    } else {
      const win = Math.random() < 0.5;
      if (win) {
        const payout = Math.round(stake * 2.5);
        state.gold += payout;
        sfx.playPigSpawn();
        this.triggerHaptic('heavy');
        this.spawnBurstParticles(state.thief.x, state.thief.y, '#fde047', 22);
        this.showToast(`🎉 风险风投大捷！立获 250% 回报：+${formatNumber(payout)} 金币！`);
      } else {
        sfx.playError();
        this.triggerHaptic('warning');
        this.showToast(`💸 风险风投失败！损失 ${formatNumber(stake)} 金币`);
      }
    }
    this.notify();
    return true;
  }

  public triggerLeapDraw(): boolean {
    sfx.unlock();
    const { state } = this;
    const rl = state.roguelike;
    if (rl.leapDrawCooldown > 0) {
      sfx.playError();
      this.showToast('四合一跃迁抽奖冷却中（每3分钟开放1次）');
      this.notify();
      return false;
    }
    const cost = 2_000_000 * (1 + Math.floor(state.wave / 5));
    if (state.gold < cost) {
      sfx.playError();
      this.showToast(`金币不足（四合一抽奖需 ${formatNumber(cost)}）`);
      this.notify();
      return false;
    }
    if (!state.equipment.bag.some((s) => s === null)) {
      sfx.playError();
      this.showToast('黄砖备战区已满，请先合成腾出空位！');
      this.notify();
      return false;
    }

    state.gold -= cost;
    rl.leapDrawCooldown = LEAP_DRAW_COOLDOWN;

    // Leap straight to SR(2)..UR(5), or X(6)/Y(7) at high wave/endless!
    const r = Math.random();
    let tierIndex = r < 0.12 ? 5 : r < 0.35 ? 4 : r < 0.68 ? 3 : 2;
    if (state.wave >= 25 || state.mode === 'endless') {
      tierIndex = Math.min(7, tierIndex + 2);
    }
    const def = EQUIP_DEFS[Math.floor(Math.random() * EQUIP_DEFS.length)];
    const inst = this.createEquip(def.kind, tierIndex);
    this.addEquipToBag(inst);
    rl.lastLeapDrawItem = inst;

    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.showToast(`🎲 四合一跃迁抽中 [${EQUIP_TIERS[tierIndex].code}] ${def.name}！`);
    this.notify();
    return true;
  }

  /** Gold / Wood All-In (梭哈) — invoked after 1.0s press-and-hold! */
  public executeAllIn(currency: 'gold' | 'wood'): boolean {
    sfx.unlock();
    const { state } = this;
    const amount = currency === 'gold' ? state.gold : state.wood;
    const label = currency === 'gold' ? '金币' : '木材';
    if (amount < 100) {
      sfx.playError();
      this.showToast(`当前${label}太少，无法梭哈！`);
      this.notify();
      return false;
    }

    const win = Math.random() < 0.5;
    if (win) {
      if (currency === 'gold') state.gold = amount * 2;
      else state.wood = amount * 2;
      sfx.playPigSpawn();
      this.triggerHaptic('heavy');
      this.spawnShockwave(state.thief.x, state.thief.y, 160, '#fde047');
      this.spawnBurstParticles(state.thief.x, state.thief.y, '#fde047', 26);
      this.showToast(`🔥 梭哈翻倍成功！${label}瞬间 ×2 -> ${formatNumber(amount * 2)}！`);
    } else {
      if (currency === 'gold') state.gold = 0;
      else state.wood = 0;
      sfx.playBossHorn();
      this.triggerHaptic('error');
      this.showToast(`💀 梭哈归零！全部 ${formatNumber(amount)} ${label} 化为乌有...`);
    }
    this.notify();
    return win;
  }

  public spendLuckyPoint(key: LuckyStatKey): boolean {
    sfx.unlock();
    const rl = this.state.roguelike;
    if (rl.luckyPoints <= 0) {
      sfx.playError();
      this.showToast('幸运点不足（每2波或每250击杀获得1点）');
      this.notify();
      return false;
    }
    rl.luckyPoints--;
    rl.luckyStats[key]++;
    sfx.playUpgrade();
    this.notify();
    return true;
  }

  public pickTreasure(id: TreasureId) {
    sfx.unlock();
    const rl = this.state.roguelike;
    rl.treasureModalOpen = false;

    if (id === 'pig_instant') {
      this.triggerGoldPig(true);
    } else if (id === 'gold_3x_1m') {
      rl.goldBuffMult = 3;
      rl.goldBuffTimer = 60;
      sfx.playEvolution();
      this.triggerHaptic('heavy');
      this.showToast('🔥 黄金狂潮生效！1分钟内金币收益 ×3（快放三只金猪！）');
    } else if (id === 'gold_2x_2m') {
      rl.goldBuffMult = 2;
      rl.goldBuffTimer = 120;
      sfx.playEvolution();
      this.showToast('💰 财源滚滚生效！2分钟内金币收益 ×2');
    } else if (id === 'all_crit_10') {
      rl.treasureCritBonus += 0.1;
      sfx.playEvolution();
      this.showToast('🎯 致命直觉生效！本局物理/法术暴击率永久 +10%');
    } else if (id === 'total_atk_30') {
      rl.treasureAtkPctBonus += 0.3;
      sfx.playEvolution();
      this.showToast('⚔ 战神之力生效！本局总攻击力永久 +30%');
    }
    this.notify();
  }

  public skipTreasureForReroll() {
    sfx.unlock();
    const rl = this.state.roguelike;
    rl.treasureModalOpen = false;
    rl.treasureRerolls++;
    sfx.playUpgrade();
    this.showToast(`已放弃本次宝物，重Roll次数 +1（当前储备: ${rl.treasureRerolls} 次）`);
    this.notify();
  }

  public rerollTreasureChoices(): boolean {
    sfx.unlock();
    const rl = this.state.roguelike;
    if (rl.treasureRerolls <= 0) {
      sfx.playError();
      return false;
    }
    rl.treasureRerolls--;
    rl.treasureChoices = this.rollTreasureChoices();
    rl.treasureModalOpen = true;
    sfx.playUpgrade();
    this.triggerHaptic('light');
    this.notify();
    return true;
  }

  // ============================================================
  // Modules 11 & 12: Beginner Guide Claim, Central Archive Plaza & Beasts
  // ============================================================
  public claimBeginnerStep(step: 1 | 2 | 3 | 4): boolean {
    sfx.unlock();
    const res = metaStore.claimBeginnerStep(step);
    if (!res.ok) {
      sfx.playError();
      return false;
    }
    if (res.gold) this.state.gold += res.gold;
    if (res.wood) this.state.wood += res.wood;
    sfx.playEvolution();
    this.triggerHaptic('success');
    this.showToast(res.msg);
    this.notify();
    return true;
  }

  public applyGiftResources(gold?: number, wood?: number) {
    if (gold) this.state.gold += gold;
    if (wood) this.state.wood += wood;
    this.syncArchiveBonuses();
    this.notify();
  }

  /** Wave 40 Victory -> Enter Central Archive Plaza to farm Phantom Beasts (8/day cap!) */
  public enterArchivePlaza() {
    sfx.unlock();
    this.state.phase = 'plaza';
    this.showToast('🏛 已进入【中央存档广场】！选择幻兽BOSS挑战刷取永久F4存档');
    sfx.playEvolution();
    this.notify();
  }

  public summonPhantomBeast(beastId: PhantomBeastId): boolean {
    sfx.unlock();
    if (this.state.phase !== 'plaza') {
      sfx.playError();
      return false;
    }
    const def = PHANTOM_BEASTS.find((b) => b.id === beastId);
    if (!def) return false;

    const alreadyAlive = this.enemies.some((e) => e.active && e.kind === 'phantom_beast');
    if (alreadyAlive) {
      sfx.playError();
      this.showToast('场上已有幻兽BOSS正在激战中，请先击败！');
      this.notify();
      return false;
    }

    const preset = this.getDifficultyPreset();
    const baseHp = 95 * Math.pow(1.29, 39) * preset.hpMult * 18 * def.hpScale;

    this.allocEnemy({
      kind: 'phantom_beast',
      sprite: def.sprite,
      name: def.name,
      hp: baseHp,
      armor: def.armor + preset.armorBonus,
      baseSpeed: 36,
      radius: 30,
      scale: 1.45,
      invulnerable: false,
      lifetime: 0,
      leakDamage: 0,
      rewardGold: 500_000,
      rewardWood: 2_000,
      rewardKills: 30,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 80 + this.state.archiveHook.crystalBonus,
      isChallenge: true,
      goldStealMult: 2.0,
      phantomBeastId: def.id,
      startX: 650,
      startY: 274,
      startWaypoint: 3,
    });

    sfx.playBossHorn();
    this.spawnShockwave(650, 274, 120, '#38bdf8');
    this.showToast(`幻兽【${def.name}】降临中央广场！`);
    this.notify();
    return true;
  }

  // ============================================================
  // Global Settings, Mode Picker & Restart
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

  public togglePause() {
    sfx.unlock();
    this.state.paused = !this.state.paused;
    this.showToast(this.state.paused ? '游戏已暂停 (Space恢复)' : '游戏继续');
    this.notify();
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
      this.showToast(`已切换难度至 N${n}`);
      sfx.playUpgrade();
      this.notify();
    } else {
      this.startNewRun({
        mode: this.state.mode,
        difficulty: n,
        tierMult: this.state.tierMult,
        activeTrials: this.state.activeTrials,
      });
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

  public updateSetting<K extends keyof GameState['settings']>(key: K, val: GameState['settings'][K]) {
    if (key === 'muted') sfx.setMuted(Boolean(val));
    this.state.settings[key] = val;
    this.notify();
  }

  public setMuted(muted: boolean) {
    this.updateSetting('muted', muted);
  }

  public setAutoEvolve(enabled: boolean) {
    sfx.unlock();
    this.updateSetting('autoEvolve', enabled);
    sfx.playUpgrade();
  }

  public setShowRangeRing(show: boolean) {
    this.updateSetting('showRangeRing', show);
  }

  public startNewRun(cfg: RunConfig) {
    sfx.unlock();
    const prevSettings = { ...this.state.settings };
    this.clearPools();
    this.summonedPigThisRun = false;
    this.hasBlinkedThisRun = false;
    this.state = this.createInitialState(cfg);
    this.state.settings = prevSettings;
    this.derived = computeDerivedStats(this.state);
    const modeName =
      cfg.mode === 'casual'
        ? '休闲挂机模式'
        : cfg.mode === 'endless'
        ? `无尽100层 (N${cfg.difficulty})`
        : `主线 N${cfg.difficulty}×T${cfg.tierMult}${
            cfg.activeTrials.length > 0 ? ` · ${cfg.activeTrials.length}试炼` : ''
          }`;
    this.showToast(`新对局开启 · ${modeName}`);
    this.notify();
  }

  public restart(difficulty = this.state.difficulty) {
    this.startNewRun({
      mode: this.state.mode,
      difficulty,
      tierMult: this.state.tierMult,
      activeTrials: this.state.activeTrials,
    });
  }
}
