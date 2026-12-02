import { sfx } from '../audio/sfx';
import { getThiefSpriteKeyForEvo } from '../render/drawThiefEvolution';
import {
  ABYSS_CALAMITIES,
  AUTO_EVOLVE_INTERVAL,
  BLOOD_PACT_STEP,
  BOSS_FINAL_MAX_DPS_PCT,
  BOSS_PHASE_BARRIER_DURATION,
  BOSS_SLAM_CD,
  BOSS_SLAM_DURATION,
  BOSS_SLAM_RADIUS,
  BOSS_SLAM_STUN,
  BOSS_STAGE_MAX_DPS_PCT,
  BOSS_STAGE_SHREDDED_DPS_PCT,
  BOSS_WOOD_TRIBUTES,
  CHALLENGE_META,
  COMBAT_AURAS,
  COURTYARD_BOUNDS,
  CREEP_SPAWN_INTERVAL,
  CREEPS_PER_WAVE,
  DIFFICULTY_PRESETS,
  GAMBLE_COSTS,
  GATE_AEGIS_BASE_CD,
  GATE_AEGIS_PUSHBACK,
  GATE_AEGIS_UPGRADE_COSTS,
  GATE_DANGER_PROGRESS,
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
  MAX_EQUIP_STAR,
  MAX_GATE_AEGIS_LV,
  MAX_MULTISHOT_LV,
  MAX_RANGE_LV,
  MAX_TOWER_LV,
  OMNI_AURA_UNLOCK_COST,
  PERFECT_DODGE_BUFF_DURATION,
  PRE_GAME_COUNTDOWN,
  RES_TECH_CONFIGS,
  ROAD_WAYPOINTS,
  ROW1_CHALLENGES,
  ROW2_CHALLENGES,
  SPAWN_MOMENTUM_WARD_DMG_MULT,
  SPAWN_MOMENTUM_WARD_PROGRESS,
  THIEF_BLINK_PAUSE,
  THIEF_MAX_EVO,
  TOTAL_WAVES,
  TOWER_CONFIG,
  TOWER_FROST_AURA_COST,
  TOWER_FROST_SLOW,
  TOWER_SPEC_CONFIGS,
  TOWER_STORM_BOLT_CD,
  TOWER_STORM_BOLT_COST,
  TOWER_STORM_BOLT_STUN,
  TOWER_UPGRADE_COSTS,
  TREASURE_GOBLIN_INTERVAL,
  WAVE_DURATION,
} from './constants';
import {
  computeEliteCrystalReward,
  getChallengeEpoch,
  getChallengeEpochEntry,
  getGoldenPigEvolution,
} from './challengeEpochs';
import { getEvoAppearance } from './evoAppearance';
import { getHeroDef, getHeroFormName } from './heroCatalog';
import {
  getGateAegisAppearance,
  getMineAppearance,
  getTowerAppearance,
} from './towerAppearance';
import { formatNumber } from './format';
import {
  computeDerivedStats,
  computeLiveInfiniteScore,
  computeRawPerformanceScore,
  getAbyssHpMultiplier,
  getAbyssTenacity,
  getArmorReduction,
  getAttackSpeedCost,
  getAttackTechCost,
  getAuraUpgradeCost,
  getDifficultyScoreMult,
  getEvoCost,
  getEvoStealMult,
  getGodhoodCost,
  getGrowthTechCost,
  getHighShopKillCost,
  getHighShopWoodCost,
  getMultishotTechCost,
  getRangeTechCost,
  getResTechCost,
  getVisualRangeRadius,
  getWaveDamageMitigation,
} from './formulas';
import { haptics } from './haptics';
import type { LeaderboardSubmitPayload } from './leaderboardService';
import { metaStore } from './metaStore';
import { getAbyssRankInfo, getWaveDefinition } from './waveCatalog';
import {
  AMP_TECH_CONFIGS,
  BOSS_PERK_POOL,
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
  getEquipPowerScore,
  getEquipStarForgeCost,
  getTianShuUpgradeCost,
} from './stage2Data';
import type {
  AffixType,
  Afterimage,
  AmpTechKey,
  AttackTechTier,
  BerserkerCleaveVfx,
  BerserkerGuillotineVfx,
  BossPerkId,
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
  GamblerSpadeMatrixVfx,
  GamblerWheelVfx,
  GameMode,
  GameSpeed,
  GameState,
  GoldenSkeletonSummon,
  GrowthStatKey,
  HeroId,
  LightPillarVfx,
  LightningChainVfx,
  LuckyStatKey,
  MonsterSpecies,
  NecroBoneDragonVfx,
  Particle,
  PhantomBeastId,
  Projectile,
  ResTechKey,
  RogueShadowArrayVfx,
  RolledAffix,
  Shockwave,
  SlashArc,
  SpriteKey,
  TalentId,
  TarotSuit,
  TianShuSkillId,
  TierMultiplier,
  TowerSpec,
  TreasureId,
  TrialId,
} from './types';

// Precomputed corridor polyline lengths for exact 0..1 track progress, Shadow Blink & Gate Aegis knockback
const ROAD_SEG_LENGTHS: number[] = [];
const ROAD_SEG_CUM: number[] = [0];
let TOTAL_ROAD_LENGTH = 0;
for (let i = 0; i < ROAD_WAYPOINTS.length - 1; i++) {
  const len = Math.hypot(
    ROAD_WAYPOINTS[i + 1].x - ROAD_WAYPOINTS[i].x,
    ROAD_WAYPOINTS[i + 1].y - ROAD_WAYPOINTS[i].y
  );
  ROAD_SEG_LENGTHS.push(len);
  TOTAL_ROAD_LENGTH += len;
  ROAD_SEG_CUM.push(TOTAL_ROAD_LENGTH);
}

export function getTrackProgress(x: number, y: number, waypointIndex: number): number {
  const seg = Math.max(0, Math.min(ROAD_SEG_LENGTHS.length - 1, waypointIndex - 1));
  const a = ROAD_WAYPOINTS[seg];
  const distOnSeg = Math.min(ROAD_SEG_LENGTHS[seg], Math.hypot(x - a.x, y - a.y));
  return Math.max(0, Math.min(1, (ROAD_SEG_CUM[seg] + distOnSeg) / Math.max(1, TOTAL_ROAD_LENGTH)));
}

function getPointAtTrackProgress(progress: number): { x: number; y: number; waypointIndex: number } {
  const clamped = Math.max(0.005, Math.min(0.985, progress));
  const targetDist = clamped * TOTAL_ROAD_LENGTH;
  for (let seg = 0; seg < ROAD_SEG_LENGTHS.length; seg++) {
    if (targetDist <= ROAD_SEG_CUM[seg + 1] || seg === ROAD_SEG_LENGTHS.length - 1) {
      const segLen = Math.max(1, ROAD_SEG_LENGTHS[seg]);
      const localT = Math.max(0, Math.min(1, (targetDist - ROAD_SEG_CUM[seg]) / segLen));
      const a = ROAD_WAYPOINTS[seg];
      const b = ROAD_WAYPOINTS[seg + 1];
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
        waypointIndex: seg + 1,
      };
    }
  }
  return { x: ROAD_WAYPOINTS[0].x, y: ROAD_WAYPOINTS[0].y, waypointIndex: 1 };
}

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
  heroId?: HeroId;
  skipHeroSelect?: boolean;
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
  public readonly goldenSkeletons: GoldenSkeletonSummon[] = [];

  // 4-Hero Signature Passive & Ultimate Canvas VFX State
  public gamblerWheelVfx: GamblerWheelVfx = {
    active: false,
    x: 0,
    y: 0,
    label: '',
    mult: 2,
    isJackpot: false,
    life: 0,
    maxLife: 1.65,
  };
  public rogueShadowArray: RogueShadowArrayVfx = {
    active: false,
    x: 0,
    y: 0,
    radius: 220,
    life: 0,
    maxLife: 2.15,
    slashTimer: 0,
    burstDone: false,
  };
  public gamblerSpadeMatrix: GamblerSpadeMatrixVfx = {
    active: false,
    x: 0,
    y: 0,
    radius: 240,
    life: 0,
    maxLife: 5.0,
    tickTimer: 0,
    swordDropped: false,
    swordLife: 0,
  };
  public berserkerGuillotine: BerserkerGuillotineVfx = {
    active: false,
    x: 0,
    y: 0,
    radius: 210,
    life: 0,
    impactTime: 0.4,
    impacted: false,
    craterLife: 0,
    maxCraterLife: 5.0,
  };
  public berserkerCleave: BerserkerCleaveVfx = {
    active: false,
    x: 0,
    y: 0,
    angle: 0,
    radius: 215,
    life: 0,
    maxLife: 0.55,
  };
  public necroBoneDragon: NecroBoneDragonVfx = {
    active: false,
    progress: 1.0,
    x: 912,
    y: 586,
    angle: Math.PI,
    life: 0,
    maxLife: 2.4,
    hitIds: [],
  };

  private nextSkeletonId = 1;

  private nextEnemyId = 1;
  private nextAffixId = 1;
  private nextEquipId = 1;
  private passiveAccum = 0;
  private autoEvolveTimer = 0;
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
        species: 'slime',
        isSplitChild: false,
        barrierHp: 0,
        maxBarrierHp: 0,
        isGoldenShield: false,
        hasteTimer: 0,
        frenzied: false,
        armorShredTimer: 0,
        cannonShredTimer: 0,
        speciesTimer: 0,
        undyingTriggered: false,
        undyingTimer: 0,
        shadowBlinkTriggered: false,
        overdriveActive: false,
        bossEnraged: false,
        damageTakenThisSec: 0,
        bossPhase: 0,
        phaseBarrierTimer: 0,
        trackProgress: 0,
        age: 0,
        tenacity: 0,
        abyssRankTier: 0,
        abyssEnraged: false,
        isDoomReaper: false,
        bleedTimer: 0,
        bleedDps: 0,
        gamblerVulnTimer: 0,
        berserkerShredTimer: 0,
        bountyMarkTimer: 0,
        soulCurseTimer: 0,
        soulCurseStacks: 0,
        soulCurseTickTimer: 1.0,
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
    for (let i = 0; i < 6; i++) {
      this.goldenSkeletons.push({
        id: 0,
        active: false,
        x: 0,
        y: 0,
        progress: 0.5,
        life: 0,
        maxLife: 16,
        attackCooldown: 0,
        attackAnimTimer: 0,
        facing: -1,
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
    for (const sk of this.goldenSkeletons) sk.active = false;
    this.gamblerWheelVfx.active = false;
    this.rogueShadowArray.active = false;
    this.gamblerSpadeMatrix.active = false;
    this.berserkerGuillotine.active = false;
    this.berserkerCleave.active = false;
    this.necroBoneDragon.active = false;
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

  public hasBossPerk(id: BossPerkId): boolean {
    return this.state.roguelike.bossPerks.includes(id);
  }

  private rollBossPerkChoices(waveNum = this.state.wave): BossPerkId[] {
    const owned = new Set(this.state.roguelike.bossPerks);
    const allowMythic = waveNum >= 45;
    const eligiblePool = BOSS_PERK_POOL.filter((p) => allowMythic || !p.mythic);
    const unowned = eligiblePool.map((p) => p.id).filter((id) => !owned.has(id));

    // At Wave 45+, guarantee at least 1 unowned Mythic Infinite Perk appears in the 3-pick draft!
    if (allowMythic) {
      const unownedMythic = eligiblePool
        .filter((p) => p.mythic && !owned.has(p.id))
        .map((p) => p.id)
        .sort(() => Math.random() - 0.5);
      if (unownedMythic.length > 0) {
        const guaranteed = unownedMythic[0];
        const others = unowned
          .filter((id) => id !== guaranteed)
          .sort(() => Math.random() - 0.5);
        const picks = [guaranteed, ...others.slice(0, 2)];
        if (picks.length < 3) {
          const fill = eligiblePool
            .map((p) => p.id)
            .filter((id) => !picks.includes(id))
            .sort(() => Math.random() - 0.5);
          picks.push(...fill.slice(0, 3 - picks.length));
        }
        return picks.slice(0, 3);
      }
    }

    const shuffledUnowned = [...unowned].sort(() => Math.random() - 0.5);
    if (shuffledUnowned.length >= 3) {
      return shuffledUnowned.slice(0, 3);
    }
    const rest = eligiblePool
      .map((p) => p.id)
      .filter((id) => !shuffledUnowned.includes(id))
      .sort(() => Math.random() - 0.5);
    return [...shuffledUnowned, ...rest].slice(0, 3);
  }

  private createInitialState(cfg: RunConfig): GameState {
    // Owner Option 2: Infinite Abyss (W41->∞) is STRICTLY unlocked ONLY after clearing Wave 40 in that run!
    const safeMode: GameMode = cfg.mode === 'casual' ? 'casual' : 'main';
    const hasTrial5 = cfg.activeTrials.includes('trial5');
    const maxHp = safeMode === 'casual' ? 48 : hasTrial5 ? 16 : INITIAL_BASE_HP;
    const maxWaves = TOTAL_WAVES;
    const archive = metaStore.computeBonuses();

    const heroId: HeroId = cfg.heroId ?? 'rogue';
    const heroSelected = Boolean(cfg.skipHeroSelect);

    return {
      phase: 'countdown',
      heroId,
      heroSelected,
      mode: safeMode,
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

      gold: safeMode === 'casual' ? 20_000 : INITIAL_START_GOLD,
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
        godhoodLevel: 0,
        baseStr: 0,
        baseAgi: 0,
        baseInt: 0,
        bonusPerSecAtkAccum: 0,
        attackCooldown: 0,
        blinkPauseTimer: 0,
        attackAnimTimer: 0,
        stompCooldown: 0,
        stunTimer: 0,
        dodgeBuffTimer: 0,
        perfectDodges: 0,
        comboCount: 0,
        comboTimer: 0,
        basicAttackCounter: 0,
        thunderJudgementTimer: 1.8,
        blackholeTimer: 2.2,
        sanctuaryLaserTimer: 3.5,
        agiGambleLevel: 0,
        intGambleLevel: 0,
        affixes: [],
        auras: {
          active: 'gold',
          secondary: null,
          levels: {
            gold: 1,
            frost: 0,
            haste: 0,
            crit: 0,
          },
          omniAuraActive: false,
        },
        totalGoldStolen: 0,
        totalHits: 0,
        gamblerHand: [],
        gamblerJackpots: 0,
        necroKillCounter: 0,
        necroBossTimer: 0,
        activeSkeletonCount: 0,
        berserkerFrenzyActive: false,
        ultimateHiddenTimer: 0,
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
          spec: TOWER_CONFIG[0].defaultSpec,
          level: 1,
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
          spec: TOWER_CONFIG[1].defaultSpec,
          level: 1,
          hasFrostAura: false,
          hasStormBolt: false,
          attackCooldown: 0,
          stormBoltCooldown: 0,
          pulseTimer: 0,
        },
      ],
      gateAegis: {
        level: 1,
        cooldown: 0,
        maxCooldown: GATE_AEGIS_BASE_CD,
        autoTrigger: true,
        blastCount: 0,
      },
      bossSlam: {
        active: false,
        bossId: 0,
        bossName: '',
        x: 0,
        y: 0,
        radius: BOSS_SLAM_RADIUS,
        elapsed: 0,
        duration: BOSS_SLAM_DURATION,
        thiefStartedInside: false,
        dodged: false,
      },
      raidBossHud: {
        active: false,
        id: 0,
        name: '',
        waveNum: 0,
        hp: 0,
        maxHp: 1,
        barrierHp: 0,
        maxBarrierHp: 0,
        isGoldenShield: false,
        armor: 0,
        enraged: false,
        bossPhase: 0,
        phaseBarrierActive: false,
        nextSkillProgress: 0,
        castingSlam: false,
        slamProgress: 0,
      },
      gateDangerActive: false,
      gateDangerLevel: 0,
      treasureGoblinTimer: 14,
      activeTreasureGoblinId: null,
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
        bgmMuted: sfx.isBgmMuted(),
        autoEvolve: false,
        autoMergeEquip: false,
        autoChainWaves: false,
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
        talentModalOpen: heroSelected,
        bossPerks: [],
        bossDraftQueue: [],
        bossDraftModalOpen: false,
        investCooldown: 0, // First 3:00 window available immediately, then 180s CD
        activeInvestment: null,
        leapDrawCooldown: 0, // First 3:00 draw available immediately, then 180s CD
        lastLeapDrawItem: null,
        luckyPoints: 1,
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
      infiniteScore: 0,
      abyss: {
        active: false,
        calamityId: null,
        calamityWave: 0,
        pendingDualBossTimer: 0,
        pendingDualBossWave: 0,
        bloodPactStacks: 0,
        bankedFloorScore: 0,
        unbankedRawScore: 0,
        bankedCrystals: 0,
        unbankedCrystals: 0,
        altarModalOpen: false,
        altarWave: 0,
        lastAltarWave: 40,
        cashedOut: false,
        bossKills: 0,
        abyssBossKills: 0,
        bloodMoonBonusScore: 0,
        voidWarpTimer: 6.0,
        secondSlam: {
          active: false,
          bossId: 0,
          bossName: '',
          x: 0,
          y: 0,
          radius: BOSS_SLAM_RADIUS,
          elapsed: 0,
          duration: BOSS_SLAM_DURATION,
          thiefStartedInside: false,
          dodged: false,
        },
        blackholes: [],
        sanctuaryLaser: { active: false, y: 586, life: 0, maxLife: 1.1 },
        lastSubmittedRank: null,
        lastSubmittedScore: 0,
        autoSubmitPending: false,
        waveAge: 0,
        waveEnraged: false,
        collapseActive: false,
        collapseLevel: 0,
        doomReaperSpawnedWave: 0,
        doomReaperActive: false,
        tenacityPct: 0,
        terminationReason: null,
      },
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
    if (this.state.phase !== 'defeat' && !this.state.abyss.cashedOut) {
      this.state.infiniteScore = computeLiveInfiniteScore(this.state, this.derived.totalEquipStars);
    }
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

    if (state.paused || state.abyss.altarModalOpen || !state.heroSelected) {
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

    // 7.2. 4-Hero Active Ultimates & Golden Skeleton Summon Legion
    this.updateHeroUltimatesAndSummons(dt);

    // 7.5. Abyssal Mythic VFX/Combat (Void Blackholes, Sanctuary Laser) & Live Infinite Score
    this.updateAbyssCombat(dt);
    if (!state.abyss.cashedOut && state.phase !== 'defeat') {
      state.infiniteScore = computeLiveInfiniteScore(state, this.derived.totalEquipStars);
    }

    // 7.8. Every 10 Infinite Waves Cleared (W50, W60, W70...) -> 🩸 深渊祭坛：见好就收提现 vs 血契翻倍!
    if (
      state.phase === 'playing' &&
      state.abyss.active &&
      !state.abyss.altarModalOpen &&
      state.wave >= 50 &&
      state.wave % 10 === 0 &&
      state.wave > state.abyss.lastAltarWave &&
      state.waveCreepsRemaining <= 0 &&
      state.abyss.pendingDualBossTimer <= 0 &&
      !this.hasActiveWaveEnemies()
    ) {
      state.abyss.altarModalOpen = true;
      state.abyss.altarWave = state.wave;
      state.abyss.lastAltarWave = state.wave;
      const blockCrystals = Math.round(
        (25 + (state.wave - 40) * 1.8) * getDifficultyScoreMult(state.difficulty)
      );
      state.abyss.unbankedCrystals += blockCrystals;
      sfx.playBossVictory();
      this.triggerHaptic('heavy');
      this.showToast(`🩸 已清空深渊第 ${state.wave} 波！深渊祭坛降临：抉择【见好就收上榜】或【签下血契×1.6】！`);
      this.notify();
    }

    // 8. Check Victory after Final Wave cleared (only finite campaign mode! Infinite Abyss is unbounded)
    if (
      state.phase === 'playing' &&
      Number.isFinite(state.maxWaves) &&
      state.wave >= state.maxWaves &&
      state.waveCreepsRemaining <= 0 &&
      !this.hasActiveWaveEnemies()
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

    // Crystal Wand UR: +5 crystals every 10s (boosted by crystal_fission)
    if (state.archiveHook.hasCrystalWand) {
      this.crystalWandTimer += dt;
      if (this.crystalWandTimer >= 10) {
        this.crystalWandTimer -= 10;
        state.crystals += Math.round(5 * derived.crystalGainMult);
      }
    }

    // Module 9: Yellow-Brick Bag Auto-Sort every 10s
    state.equipment.autoSortTimer -= dt;
    if (state.equipment.autoSortTimer <= 0) {
      state.equipment.autoSortTimer = EQUIP_AUTO_SORT_INTERVAL;
      this.sortEquipBag(true);
      if (state.settings.autoMergeEquip) {
        this.mergeAllEquip(true);
        if (this.autoUpgradeEquippedFromBag() > 0) {
          this.sortEquipBag(true);
          this.notify();
        }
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

    // Rapid Ceremonial Auto-Evolve (0 -> 51) & Auto-Godhood Ascension (51+ in Infinite Abyss!)
    if (state.settings.autoEvolve) {
      this.autoEvolveTimer += dt;
      if (this.autoEvolveTimer >= AUTO_EVOLVE_INTERVAL) {
        this.autoEvolveTimer = 0;
        if (state.thief.evoLevel < THIEF_MAX_EVO) {
          const cost = getEvoCost(state.thief.evoLevel + 1);
          if (state.wood >= cost.wood && state.gold >= cost.gold) {
            this.evolveThief(true);
          }
        } else {
          const gCost = getGodhoodCost(state.thief.godhoodLevel + 1);
          if (state.wood >= gCost.wood && state.gold >= gCost.gold) {
            this.ascendGodhood(true);
          }
        }
      }
    } else {
      this.autoEvolveTimer = 0;
    }

    // Periodic checks (0.2s): Beginner Guide progress
    this.passiveAccum += dt;
    if (this.passiveAccum >= 0.2) {
      this.passiveAccum = 0;

      // Beginner Guide 4-step live detection + instant auto-grant reward (zero MilestoneBar hijack!)
      const bg = metaStore.data.beginner;
      if (!bg.step1Done && (this.hasBlinkedThisRun || state.wave >= 2)) {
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

      if (bg.step1Done && !bg.step1Claimed) this.autoClaimBeginnerStep(1);
      else if (bg.step2Done && !bg.step2Claimed) this.autoClaimBeginnerStep(2);
      else if (bg.step3Done && !bg.step3Claimed) this.autoClaimBeginnerStep(3);
      else if (bg.step4Done && !bg.step4Claimed) this.autoClaimBeginnerStep(4);
    }
  }

  private autoClaimBeginnerStep(step: 1 | 2 | 3 | 4) {
    const res = metaStore.claimBeginnerStep(step);
    if (!res.ok) return;
    if (res.gold) this.state.gold += res.gold;
    if (res.wood) this.state.wood += res.wood;
    sfx.playEvolution();
    this.triggerHaptic('success');
    this.showToast(`🎁 引导自动发奖：${res.msg}`);
    this.notify();
  }

  private updateWaveSpawner(dt: number) {
    const { state } = this;

    // Hold wave advancement while the 10-wave Blood-Pact Altar modal is open!
    if (state.abyss.altarModalOpen) {
      return;
    }

    // Pending 2nd Boss from 【双生魔神】 Abyssal Calamity (spawns 4s after 1st Boss!)
    if (state.abyss.pendingDualBossTimer > 0) {
      state.abyss.pendingDualBossTimer -= dt;
      if (state.abyss.pendingDualBossTimer <= 0) {
        state.abyss.pendingDualBossTimer = 0;
        const w = state.abyss.pendingDualBossWave || state.wave;
        this.spawnWaveBoss(w, '·双生魔神贰');
        sfx.playBossHorn();
        this.showToast(`🔥 【双生魔神】第二尊深渊首领降临第 ${w} 波！`);
        this.notify();
      }
    }

    if (state.waveCreepsRemaining > 0) {
      state.waveSpawnTimer -= dt;
      if (state.waveSpawnTimer <= 0) {
        const waveDef = getWaveDefinition(state.wave);
        const interval =
          waveDef.species === 'spider' || waveDef.species === 'goblin'
            ? CREEP_SPAWN_INTERVAL * 0.82
            : CREEP_SPAWN_INTERVAL;
        state.waveSpawnTimer += interval;
        state.waveCreepsRemaining--;
        this.spawnWaveCreep(state.wave);
        if (state.waveCreepsRemaining === 0 && state.wave % 5 === 0) {
          this.spawnWaveBoss(state.wave);
          // 【双生魔神】 Calamity on W45, W65, ... spawns 2nd Raid Boss 4s apart!
          if (state.abyss.active && state.abyss.calamityId === 'dual_boss' && state.abyss.calamityWave === state.wave) {
            state.abyss.pendingDualBossTimer = 4.0;
            state.abyss.pendingDualBossWave = state.wave;
          }
          // Trial 4: Double Stage Boss!
          if (state.activeTrials.includes('trial4') && state.wave < state.maxWaves) {
            this.spawnWaveBoss(state.wave);
          }
        }
      }
    }

    // Interactive Map Event: 🌟 Bonus Treasure Goblin spawns every ~28s during active waves!
    if (state.wave >= 1) {
      state.treasureGoblinTimer -= dt;
      if (state.treasureGoblinTimer <= 0) {
        state.treasureGoblinTimer = TREASURE_GOBLIN_INTERVAL;
        this.spawnTreasureGoblin();
      }
    }

    // Hold waveTimer before advancing past a 10-wave Blood-Pact Altar milestone until all enemies are cleared!
    const awaitingAltarClear =
      state.abyss.active &&
      state.wave >= 50 &&
      state.wave % 10 === 0 &&
      state.wave > state.abyss.lastAltarWave;

    if (state.wave < state.maxWaves) {
      if (!awaitingAltarClear) {
        state.waveTimer -= dt;
        if (state.waveTimer <= 0) {
          this.startNextWave();
        } else if (
          state.settings.autoChainWaves &&
          !state.roguelike.bossDraftModalOpen &&
          !state.roguelike.treasureModalOpen &&
          !state.roguelike.talentModalOpen
        ) {
          const rush = this.getEarlyWaveRushStatus();
          if (rush.canAutoChain) {
            this.rushNextWave(true);
          }
        }
      } else {
        state.waveTimer = Math.max(1, state.waveTimer);
      }
    } else {
      state.waveTimer = 0;
    }
  }

  public getEarlyWaveRushStatus(): {
    canRush: boolean;
    canAutoChain: boolean;
    bonusGold: number;
    nextWave: number;
    remainingCreeps: number;
  } {
    const { state, derived } = this;
    if (
      state.phase !== 'playing' ||
      state.wave < 1 ||
      state.wave >= state.maxWaves ||
      state.waveTimer <= 2
    ) {
      return {
        canRush: false,
        canAutoChain: false,
        bonusGold: 0,
        nextWave: state.wave + 1,
        remainingCreeps: 99,
      };
    }

    let waveCreepsAlive = 0;
    let activeTrackEnemies = 0;
    let bossAlive = false;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      if (e.kind === 'stage_boss' || e.kind === 'final_boss') {
        bossAlive = true;
        break;
      }
      if (e.kind === 'creep' || e.kind === 'vanguard_raider') {
        waveCreepsAlive++;
        activeTrackEnemies++;
      } else if (e.kind !== 'gold_pig' && !e.isChallenge) {
        activeTrackEnemies++;
      }
    }

    // NEVER allow rushing past a Boss wave while Boss is unspawned or still alive, or when Altar is awaiting!
    const awaitingAltar =
      state.abyss.active &&
      state.wave >= 50 &&
      state.wave % 10 === 0 &&
      state.wave > state.abyss.lastAltarWave;
    if (
      bossAlive ||
      awaitingAltar ||
      state.abyss.altarModalOpen ||
      state.abyss.pendingDualBossTimer > 0 ||
      (state.wave % 5 === 0 && state.waveCreepsRemaining > 0)
    ) {
      return {
        canRush: false,
        canAutoChain: false,
        bonusGold: 0,
        nextWave: state.wave + 1,
        remainingCreeps: waveCreepsAlive,
      };
    }

    // Pacing Gate:
    // 1) Manual 提前叠波 requires >= 70% wave spawned (>= 28 creeps) AND active enemies on track < 22
    // 2) Auto-Chain triggers ONLY when ALL 40 creeps spawned AND activeWaveCreeps === 0 AND no Boss alive!
    const waveCreepsSpawned = CREEPS_PER_WAVE - state.waveCreepsRemaining;
    const canRush = waveCreepsSpawned >= 28 && activeTrackEnemies < 22;
    const canAutoChain =
      state.waveCreepsRemaining <= 0 && waveCreepsAlive === 0 && state.waveTimer > 1.5;

    if (!canRush) {
      return {
        canRush: false,
        canAutoChain: false,
        bonusGold: 0,
        nextWave: state.wave + 1,
        remainingCreeps: waveCreepsAlive,
      };
    }

    const waveCreepGold = CREEPS_PER_WAVE * Math.round(48 * Math.pow(1.16, Math.min(state.wave - 1, 60)));
    const combinedWaveValue = waveCreepGold + derived.goldStealCreep * 20;
    const bonusGold = Math.max(500, Math.round(combinedWaveValue * 0.3));
    return {
      canRush: true,
      canAutoChain,
      bonusGold,
      nextWave: state.wave + 1,
      remainingCreeps: waveCreepsAlive,
    };
  }

  public rushNextWave(isAuto = false): boolean {
    if (!isAuto) sfx.unlock();
    const status = this.getEarlyWaveRushStatus();
    if (isAuto ? !status.canAutoChain : !status.canRush) return false;

    const { state } = this;
    state.gold += status.bonusGold;
    state.thief.totalGoldStolen += status.bonusGold;

    sfx.playWaveRush();
    this.triggerHaptic('light');
    this.spawnShockwave(state.thief.x, state.thief.y, 88, '#fde047');
    this.spawnCoinSparks(state.thief.x, state.thief.y - 12, 12);
    for (let i = 0; i < 3; i++) {
      this.spawnFlyingCoin(state.thief.x + (i - 1) * 14, state.thief.y - 10, true);
    }
    this.spawnFloatingText(
      state.thief.x,
      state.thief.y - 52,
      `⏩ 提前叠波! +${formatNumber(status.bonusGold)} 勇者赏金`,
      '#fef08a',
      1.18,
      true,
      true
    );
    this.showToast(
      `⏩ ${isAuto ? '自动连波' : '提前叠波迎战'}第 ${status.nextWave} 波！立得 +${formatNumber(status.bonusGold)} 勇者赏金 (+30%)！`
    );
    this.startNextWave();
    return true;
  }

  private startNextWave() {
    const { state } = this;
    if (state.wave >= state.maxWaves) return;
    state.wave++;
    if (state.wave >= 41) {
      state.abyss.active = true;
      state.endlessFloor = state.wave;
      state.abyss.waveAge = 0;
      state.abyss.waveEnraged = false;
      state.abyss.tenacityPct = Math.round(getAbyssTenacity(state.wave) * 100);
      state.abyss.collapseActive = state.wave >= 65;
      state.abyss.collapseLevel = Math.max(0, state.wave - 64);
      // Steady Abyssal Crystal trickle each infinite wave + Blood Moon / Void Warp bonus score
      state.abyss.unbankedCrystals += Math.max(3, Math.round(2 + (state.wave - 40) * 0.45));
      if (state.abyss.calamityId === 'blood_moon') {
        state.abyss.bloodMoonBonusScore += Math.round(4_000 + (state.wave - 40) * 1_600);
      } else if (state.abyss.calamityId === 'void_warp') {
        state.abyss.bloodMoonBonusScore += Math.round(2_800 + (state.wave - 40) * 1_100);
      }
      if (state.wave === 65) {
        this.showToast('☠️ 【终焉崩塌】已降临！守门圣盾被深渊侵蚀、漏怪翻倍、裁决死神即将苏醒！');
      } else if (state.wave === 74) {
        this.showToast('⚡ 【霸体绝境】第74波起全军韧性达 100% — 免疫一切减速、眩晕与击退！');
      }
    } else if (state.mode === 'endless') {
      state.endlessFloor = state.wave;
    }
    state.waveCreepsRemaining = CREEPS_PER_WAVE;
    state.waveSpawnTimer = 0.25;
    state.waveTimer = state.wave < state.maxWaves ? WAVE_DURATION : 0;

    // Every 5 Waves in Infinite Abyss (W45, W50, W55, W60...) rotate active Abyssal Calamity Affix!
    let activeCalamity: (typeof ABYSS_CALAMITIES)[number] | null = null;
    if (state.wave >= 45 && state.wave % 5 === 0) {
      const idx = Math.floor((state.wave - 45) / 5) % ABYSS_CALAMITIES.length;
      activeCalamity = ABYSS_CALAMITIES[idx];
      state.abyss.calamityId = activeCalamity.id;
      state.abyss.calamityWave = state.wave;
      state.abyss.voidWarpTimer = 6.0;
    } else if (state.wave >= 41) {
      state.abyss.calamityId = null;
    }

    // Lucky Point milestone every 2 waves
    const waveLuckyTarget = Math.floor(state.wave / 2);
    if (waveLuckyTarget > state.roguelike.luckyEarnedFromWaves) {
      const add = waveLuckyTarget - state.roguelike.luckyEarnedFromWaves;
      state.roguelike.luckyEarnedFromWaves = waveLuckyTarget;
      state.roguelike.luckyPoints += add;
    }

    const waveDef = getWaveDefinition(state.wave);
    const waveLabel = state.abyss.active ? `无穷 W${state.wave}` : `第${state.wave}波`;
    const isEpochPromoWave =
      state.wave === 10 || state.wave === 20 || state.wave === 30 || state.wave === 41;
    const curEpoch = getChallengeEpoch(state.wave);

    state.waveBannerText = activeCalamity
      ? `${waveLabel} · ${activeCalamity.name} ${waveDef.name}`
      : isEpochPromoWave
      ? `${waveLabel} · ${curEpoch.fullTitle}`
      : `${waveLabel} · ${waveDef.name} [${waveDef.buff.tag}]`;
    state.waveBannerSub = activeCalamity
      ? activeCalamity.desc
      : isEpochPromoWave
      ? curEpoch.promoteBanner
      : `${waveDef.buff.name}：${waveDef.buff.desc}`;
    state.waveBannerColor = activeCalamity
      ? activeCalamity.color
      : isEpochPromoWave
      ? curEpoch.themeColor
      : waveDef.buff.color;
    state.waveBannerTimer = activeCalamity || isEpochPromoWave ? 5.0 : 3.8;

    if (isEpochPromoWave) {
      sfx.playEvolution();
      this.spawnShockwave(state.thief.x, state.thief.y, 165, curEpoch.themeColor);
      this.showToast(curEpoch.promoteBanner);
    } else if (state.wave === 15) {
      this.showToast('🐷 无敌金猪进化为【秘银重甲战猪 · 48×偷金 + 受击溅射木材】！');
    } else if (state.wave === 30) {
      this.showToast('🐷 无敌金猪终极进化为【六翼圣辉天猪皇 · 80×偷金 + 爆木材与天书水晶】！');
    }

    if (Number.isFinite(state.maxWaves) && state.wave === state.maxWaves) {
      const finalName = waveDef.bossName ?? '[终极魔王] 灭世深渊领主';
      state.bossWarningText = `第40波 · ${finalName} 降临（漏掉-32生命！）`;
      state.bossWarningTimer = 5.0;
      sfx.playBossHorn();
    } else if (state.wave % 5 === 0) {
      const bossLabel = waveDef.bossName ?? `第${state.wave}波首领`;
      state.bossWarningText = activeCalamity
        ? `${waveLabel} · ${activeCalamity.name} ${bossLabel} 来袭！`
        : `${waveLabel} · ${bossLabel} 来袭（漏掉-10生命）`;
      state.bossWarningTimer = 4.4;
      sfx.playBossHorn();
    }
    this.notify();
  }

  private hasActiveWaveEnemies(): boolean {
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      if (
        e.kind === 'creep' ||
        e.kind === 'stage_boss' ||
        e.kind === 'final_boss' ||
        e.kind === 'vanguard_raider'
      ) {
        return true;
      }
    }
    return false;
  }

  private computeWaveCreepBaseHp(wave: number, presetHpMult: number): number {
    // Calibrated 40-Wave Exponential HP Curve with 8 Major Act Step-Ups (W6, W11, W16, W21, W26, W31, W36)
    // Matched directly to Thief's 6-layer multiplicative DPS + Wave Mitigation so EVERY wave's creeps
    // take 5-14 hits and march visibly across 38%-78% of the gothic stone corridor!
    const w = Math.max(1, wave);
    const actIndex = Math.floor((w - 1) / 5);
    const inAct = (w - 1) % 5; // 0..4
    const actAnchors = [
      2_600,          // Act 1 (W1..W5): W1=2.6K -> W5=240K
      850_000,        // Act 2 (W6..W10): W6=850K -> W10=7.5M
      12_500_000,     // Act 3 (W11..W15): W11=12.5M -> W15=42M
      60_000_000,     // Act 4 (W16..W20): W16=60M -> W20=155M
      195_000_000,    // Act 5 (W21..W25): W21=195M -> W25=430M
      460_000_000,    // Act 6 (W26..W30): W26=460M -> W30=860M
      820_000_000,    // Act 7 (W31..W35): W31=820M -> W35=1.45B
      1_520_000_000,  // Act 8 (W36..W40): W36=1.52B -> W40=2.65B
    ];
    const intraBases = [3.1, 1.72, 1.35, 1.27, 1.22, 1.17, 1.16, 1.15];
    let hp: number;
    if (actIndex < actAnchors.length) {
      hp = actAnchors[actIndex] * Math.pow(intraBases[actIndex], inAct);
    } else {
      // W41+ Super-Exponential Monster Upgrade Tiers: compounding (1.36 + 0.01 * depth) per wave!
      const w40Base = actAnchors[actAnchors.length - 1] * Math.pow(1.15, 4);
      hp = w40Base * getAbyssHpMultiplier(w);
    }
    return hp * presetHpMult;
  }

  private spawnWaveCreep(wave: number) {
    const preset = this.getDifficultyPreset();
    const waveDef = getWaveDefinition(wave);
    const species = waveDef.species;
    const mech = waveDef.buff.mechanic;
    const abyssDepth = Math.max(0, wave - 40);
    const rankInfo = getAbyssRankInfo(wave);
    const enraged = abyssDepth > 0 && this.state.abyss.waveEnraged;

    let speedMult = this.state.activeTrials.includes('trial1') ? 1.25 : 1.0;
    if (abyssDepth > 0) {
      // +2.2% Move Speed per wave past W40!
      speedMult *= 1 + 0.022 * abyssDepth;
    }
    if (this.state.abyss.calamityId === 'blood_moon') {
      speedMult *= 1.25;
    }
    let baseHp = this.computeWaveCreepBaseHp(wave, preset.hpMult);
    let armor = Math.floor(
      wave * 1.45 +
        (wave >= 15 ? (wave - 15) * 1.15 : 0) +
        (abyssDepth > 0 ? abyssDepth * 12 + Math.floor(0.8 * abyssDepth * abyssDepth) : 0) +
        preset.armorBonus
    );
    const scale = waveDef.scale;
    let goldStealMult = 1.0;
    let rewardGold = Math.round(48 * Math.pow(1.16, Math.min(wave - 1, 60)));
    let barrierHp = 0;

    if (species === 'goblin') {
      speedMult *= 1.18;
      goldStealMult = 1.4;
      rewardGold = Math.round(rewardGold * 1.5);
    } else if (species === 'golem') {
      baseHp *= 1.25;
      speedMult *= 0.88;
      armor += 4 + Math.floor(wave * 0.35);
    } else if (species === 'mammoth') {
      baseHp *= 1.2;
      speedMult *= 0.9;
      barrierHp = Math.round(baseHp * 0.3); // 30% MaxHP Glacial Barrier!
    } else if (species === 'gargoyle') {
      speedMult *= 1.1;
    } else if (species === 'spider') {
      speedMult *= 1.08;
    } else if (species === 'mech') {
      baseHp *= 1.15;
      armor += 3 + Math.floor(wave * 0.3);
    }

    // W65+ Abyssal Collapse escalates gate leak damage (2x -> 4x -> lethal 32!)
    const collapseLeakDamage = enraged
      ? this.state.maxBaseHp
      : wave >= 85
      ? this.state.maxBaseHp
      : wave >= 75
      ? 4
      : wave >= 65
      ? 2
      : 1;

    this.allocEnemy({
      kind: 'creep',
      sprite: waveDef.sprite,
      species,
      name: waveDef.name,
      hp: baseHp,
      armor,
      baseSpeed: (58 + Math.min(24, wave * 0.5)) * speedMult,
      radius: Math.round(17 * Math.max(0.9, scale)),
      scale,
      invulnerable: false,
      lifetime: 0,
      leakDamage: collapseLeakDamage,
      rewardGold,
      rewardWood: Math.max(2, Math.round((2 + wave * 1.1) * Math.pow(1.045, Math.min(wave, 30)))),
      rewardKills: 1,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 0,
      isChallenge: false,
      goldStealMult,
      waveNum: wave,
      themeColor: waveDef.themeColor,
      accentColor: waveDef.accentColor,
      buffMechanic: mech,
      buffTag: waveDef.buff.tag,
      barrierHp,
      speciesTimer: species === 'treant' || species === 'necromancer' ? Math.random() * 2.8 : 0,
      tenacity: enraged ? 1 : getAbyssTenacity(wave),
      abyssRankTier: rankInfo.tier,
      abyssEnraged: enraged,
    });
  }

  private spawnWaveBoss(wave: number, nameSuffix = '') {
    const preset = this.getDifficultyPreset();
    const waveDef = getWaveDefinition(wave);
    const bossSpecies = waveDef.bossSpecies ?? waveDef.species;
    const mech = waveDef.buff.mechanic;
    const isFinal = Number.isFinite(this.state.maxWaves) && wave === this.state.maxWaves;
    const abyssDepth = Math.max(0, wave - 40);
    const rankInfo = getAbyssRankInfo(wave);
    const enraged = abyssDepth > 0 && this.state.abyss.waveEnraged;

    // True Multi-Phase Raid Boss HP, Speed & Tribute Scaling (W5 -> W40 + W41+ Brutal Abyss)!
    let speedMult = this.state.activeTrials.includes('trial1') ? 1.2 : 1.0;
    if (abyssDepth > 0) {
      speedMult *= 1 + 0.022 * abyssDepth;
    }
    const stageIdx = Math.max(1, Math.round(wave / 5));
    const bossHpMult = isFinal ? 10.5 : 8.5 + stageIdx * 0.45 + (abyssDepth > 0 ? abyssDepth * 0.25 : 0);
    const baseHp = this.computeWaveCreepBaseHp(wave, preset.hpMult) * bossHpMult;
    const armor = Math.floor(
      4 +
        stageIdx * 10 +
        (abyssDepth > 0 ? abyssDepth * 16 + Math.floor(1.1 * abyssDepth * abyssDepth) : 0) +
        preset.armorBonus * 1.25 +
        (isFinal ? 24 : 0)
    );
    const goldStealMult = 2.2;
    const barrierHp = bossSpecies === 'mammoth' ? Math.round(baseHp * 0.22) : 0;

    if (bossSpecies === 'golem' || bossSpecies === 'mammoth') speedMult *= 0.96;

    const crystalDrop =
      Math.round(45 * stageIdx * Math.pow(1.16, stageIdx - 1)) + this.state.archiveHook.crystalBonus;
    const woodTribute =
      stageIdx <= BOSS_WOOD_TRIBUTES.length
        ? BOSS_WOOD_TRIBUTES[stageIdx - 1]
        : Math.round(
            BOSS_WOOD_TRIBUTES[BOSS_WOOD_TRIBUTES.length - 1] *
              Math.pow(1.5, stageIdx - BOSS_WOOD_TRIBUTES.length)
          );

    const bossLeakDamage =
      isFinal || enraged || wave >= 75
        ? this.state.maxBaseHp
        : wave >= 65
        ? 16
        : 10;

    this.allocEnemy({
      kind: isFinal ? 'final_boss' : 'stage_boss',
      sprite: waveDef.bossSprite ?? (isFinal ? 'beast_mammoth' : 'boss_demon'),
      species: bossSpecies,
      name: `${waveDef.bossName ?? (isFinal ? '[终极魔王] 灭世深渊魔神' : `[首领] 第${wave}波魔王`)}${nameSuffix}`,
      hp: baseHp,
      armor,
      baseSpeed: (isFinal ? 56 : 62 + Math.min(10, stageIdx * 1.4)) * speedMult,
      radius: isFinal ? 32 : 27,
      scale: isFinal ? 1.55 : 1.38 + rankInfo.tier * 0.05,
      invulnerable: false,
      lifetime: 0,
      leakDamage: bossLeakDamage,
      rewardGold: Math.round(22_000 * Math.pow(1.42, Math.min(stageIdx, 16))),
      rewardWood: woodTribute,
      rewardKills: 22,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: crystalDrop,
      isChallenge: false,
      goldStealMult,
      waveNum: wave,
      themeColor: waveDef.themeColor,
      accentColor: waveDef.accentColor,
      buffMechanic: mech,
      buffTag: waveDef.buff.tag,
      barrierHp,
      speciesTimer: 3.4, // First Red-Circle Slam comes quickly!
      tenacity: enraged ? 1 : getAbyssTenacity(wave),
      abyssRankTier: rankInfo.tier,
      abyssEnraged: enraged,
    });
  }

  /** Mechanism 4: W65+ Guaranteed Endgame Collapse — Spawn Unstoppable ☠️ 终焉裁决死神! */
  private spawnDoomReaper(wave: number, suffix = '') {
    const preset = this.getDifficultyPreset();
    const collapseLv = Math.max(1, wave - 64);
    const hp =
      this.computeWaveCreepBaseHp(wave, preset.hpMult) *
      (12 + collapseLv * 2.8) *
      Math.pow(1.18, Math.max(0, collapseLv - 1));
    const armor = 1800 + collapseLv * 280;
    const baseSpeed = 88 + collapseLv * 4.5;

    const reaper = this.allocEnemy({
      kind: 'stage_boss',
      sprite: 'boss_demon',
      species: 'necromancer',
      name: `☠️ 终焉裁决死神${suffix}`,
      hp,
      armor,
      baseSpeed,
      radius: 34,
      scale: 1.68,
      invulnerable: false,
      lifetime: 0,
      leakDamage: this.state.maxBaseHp, // Guaranteed 32 lethal gate shatter!
      rewardGold: Math.round(500_000_000 * collapseLv),
      rewardWood: Math.round(1_500_000 * collapseLv),
      rewardKills: 60,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 800,
      isChallenge: false,
      goldStealMult: 3.0,
      waveNum: wave,
      themeColor: '#dc2626',
      accentColor: '#f43f5e',
      buffTag: '终焉裁决',
      barrierHp: Math.round(hp * 0.25),
      speciesTimer: 4.5,
      tenacity: 1.0, // 100% Unstoppable CC-Immunity!
      abyssRankTier: 4,
      abyssEnraged: false,
      isDoomReaper: true,
    });

    if (reaper) {
      this.state.abyss.doomReaperActive = true;
      sfx.playBossHorn();
      this.triggerHaptic('heavy');
      this.triggerScreenShake(9.5, 0.5);
      this.spawnLightPillar(reaper.x, reaper.y, 130, '#dc2626', 'saint');
      this.spawnShockwave(reaper.x, reaper.y, 210, '#f43f5e');
      this.state.bossWarningText = `☠️ 终焉崩塌 Lv.${collapseLv} · 【终焉裁决死神】降临！霸体加速冲门！`;
      this.state.bossWarningTimer = 5.5;
      this.showToast(`☠️ 终焉裁决死神降临第 ${wave} 波！完全霸体免疫、持续狂飙加速、触门即终结！`);
      this.notify();
    }
  }

  /** Mechanism 3: 35-Second Wave / Boss Enrage Doom Timer (☠️ 深渊灭世狂暴)! */
  private triggerAbyssWaveEnrage() {
    const { state } = this;
    state.abyss.waveEnraged = true;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active || e.isChallenge || e.kind === 'gold_pig' || e.kind === 'treasure_goblin' || e.kind === 'phantom_beast') {
        continue;
      }
      e.abyssEnraged = true;
      e.tenacity = 1.0;
      e.stunTimer = 0;
      e.slowTimer = 0;
      e.slowFactor = 0;
      e.leakDamage = state.maxBaseHp; // 32 lethal gate shatter!
      this.spawnShockwave(e.x, e.y, 64, '#ef4444');
    }
    sfx.playBossHorn();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(8.5, 0.45);
    state.bossWarningText = '☠️ 深渊灭世狂暴！敌军 3×移速 · 100%霸体 · 触门秒杀！';
    state.bossWarningTimer = 5.5;
    this.showToast('☠️ 本波存活超 35 秒！触发【深渊灭世狂暴】：3倍移速 + 霸体免疫 + 触门秒杀！');
    this.notify();
  }

  public spawnTreasureGoblin() {
    const { state } = this;
    // Only 1 active treasure goblin at a time
    if (this.enemies.some((e) => e.active && e.kind === 'treasure_goblin')) return;

    const waveRef = Math.max(1, state.wave);
    const preset = this.getDifficultyPreset();
    const hp = Math.max(520, this.computeWaveCreepBaseHp(waveRef, preset.hpMult) * 2.4);

    const g = this.allocEnemy({
      kind: 'treasure_goblin',
      sprite: 'creep_gnoll',
      species: 'goblin',
      name: '🌟 黄金盗宝哥布林',
      hp,
      armor: 0,
      baseSpeed: 96,
      radius: 22,
      scale: 1.12,
      invulnerable: false,
      lifetime: 0,
      leakDamage: 0, // escapes harmlessly if missed!
      rewardGold: Math.round(12_000 * Math.pow(1.24, Math.min(waveRef - 1, 35))),
      rewardWood: Math.round(120 + waveRef * 28),
      rewardKills: 5,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: Math.max(8, Math.round(8 + waveRef * 1.4)),
      isChallenge: false,
      goldStealMult: 8.0,
      waveNum: waveRef,
      themeColor: '#facc15',
      accentColor: '#fef9c3',
      buffTag: '夺宝',
    });

    if (g) {
      state.activeTreasureGoblinId = g.id;
      sfx.playTreasureGoblin();
      this.spawnShockwave(g.x, g.y, 68, '#fde047');
      this.showToast('🌟 黄金盗宝哥布林现身！直接点击它触发【暴击夺宝】！');
      this.notify();
    }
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
      challenges.pigRechargeTimer -= dt * this.derived.pigRechargeSpeedMult;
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
    if (thief.dodgeBuffTimer > 0) thief.dodgeBuffTimer = Math.max(0, thief.dodgeBuffTimer - dt);
    if (thief.ultimateHiddenTimer > 0) thief.ultimateHiddenTimer = Math.max(0, thief.ultimateHiddenTimer - dt);
    if (thief.comboTimer > 0) {
      thief.comboTimer = Math.max(0, thief.comboTimer - dt);
      if (thief.comboTimer === 0) thief.comboCount = 0;
    }
    if (mine.hitFlashTimer > 0) mine.hitFlashTimer = Math.max(0, mine.hitFlashTimer - dt);

    // Berserker Passive 【裂地悬赏令】: detect active Boss/Elite for crimson battle-fire (+35% STR & splash!)
    if (state.heroId === 'berserker') {
      let hasBossOrElite = false;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.kind === 'gold_pig') continue;
        if (
          e.kind === 'stage_boss' ||
          e.kind === 'final_boss' ||
          e.kind === 'phantom_beast' ||
          e.kind === 'elite_ogre' ||
          e.kind === 'elite_warlock' ||
          e.kind === 'elite_dreadlord' ||
          e.kind === 'elite_ghoul' ||
          e.kind === 'vanguard_raider'
        ) {
          hasBossOrElite = true;
          break;
        }
      }
      thief.berserkerFrenzyActive = hasBossOrElite;
    } else {
      thief.berserkerFrenzyActive = false;
    }

    // Necromancer Passive 【亡者征税】: every 7s while fighting a Boss or Gold Mine, raise a Golden Skeleton Knight!
    if (state.heroId === 'necromancer' && state.phase === 'playing') {
      const hasBossOrMineTarget =
        this.enemies.some(
          (e) =>
            e.active &&
            (e.kind === 'stage_boss' ||
              e.kind === 'final_boss' ||
              e.kind === 'phantom_beast' ||
              e.kind === 'gold_pig')
        ) || Math.hypot(mine.x - thief.x, mine.y - thief.y) <= getVisualRangeRadius(derived.attackRange) + mine.radius;
      if (hasBossOrMineTarget) {
        thief.necroBossTimer += dt;
        if (thief.necroBossTimer >= 7.0) {
          thief.necroBossTimer = 0;
          this.spawnGoldenSkeleton();
        }
      }
    }

    // Boss Red-Circle Slam Stun prevents Thief from attacking (huge incentive to Blink dodge!)
    if (thief.stunTimer > 0) {
      thief.stunTimer = Math.max(0, thief.stunTimer - dt);
      return;
    }

    const rangePx = getVisualRangeRadius(derived.attackRange);

    // Always-active Combat Aura passive field (Frost slow & Crit armor shred — BOTH run simultaneously with ☯ 四象合一 or F4 双生光环权!)
    if (derived.auraFrostSlow > 0) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - thief.x, e.y - thief.y) <= rangePx + e.radius) {
          this.applySlowToEnemy(e, 0.35, derived.auraFrostSlow);
        }
      }
    }
    if (derived.auraArmorShredPct > 0) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - thief.x, e.y - thief.y) <= rangePx + e.radius) {
          e.armorShredTimer = Math.max(e.armorShredTimer, 0.35);
        }
      }
    }

    // Mythic Perk 🌀 虚空引力黑洞: every 8s spawn dark-violet gravity vortex on middle corridor pulling enemies & dealing arcane % dmg!
    if (this.hasBossPerk('void_blackhole')) {
      thief.blackholeTimer -= dt;
      if (thief.blackholeTimer <= 0) {
        let anchor: Enemy | null = null;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
          if (!anchor || Math.abs(e.y - 274) < Math.abs(anchor.y - 274)) {
            anchor = e;
          }
        }
        if (anchor) {
          thief.blackholeTimer = 8.0;
          const bx = anchor.y < 380 && anchor.y > 180 ? anchor.x : 470;
          const by = anchor.y < 380 && anchor.y > 180 ? 274 : anchor.y;
          state.abyss.blackholes.push({
            active: true,
            x: bx,
            y: by,
            radius: 148,
            life: 0,
            maxLife: 4.2,
            tickTimer: 0.1,
          });
          this.spawnShockwave(bx, by, 148, '#a855f7');
          this.spawnFloatingText(bx, by - 40, '🌀 虚空引力黑洞!', '#e879f9', 1.18, true, false);
          sfx.playWaveProc('int');
        } else {
          thief.blackholeTimer = 0.4;
        }
      }
    }

    // Mythic Perk ☄️ 圣殿歼星主炮: every 10s Sanctuary Gate fires golden-crimson beam across bottom corridor shredding Boss shields!
    if (this.hasBossPerk('sanctuary_laser')) {
      thief.sanctuaryLaserTimer -= dt;
      if (thief.sanctuaryLaserTimer <= 0) {
        const hasHostile = this.enemies.some((e) => e.active && !e.invulnerable && e.kind !== 'gold_pig');
        if (hasHostile) {
          thief.sanctuaryLaserTimer = 10.0;
          state.abyss.sanctuaryLaser = { active: true, y: 586, life: 0, maxLife: 1.15 };
          sfx.playGateAegis();
          this.triggerScreenShake(7.0, 0.34);
          this.spawnFloatingText(520, 540, '☄️ 圣殿歼星主炮发射!', '#fda4af', 1.28, true, false);
          let hitBottom = 0;
          let bestBoss: Enemy | null = null;
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
            if (e.kind === 'stage_boss' || e.kind === 'final_boss') {
              if (!bestBoss || e.hp + e.barrierHp > bestBoss.hp + bestBoss.barrierHp) bestBoss = e;
            }
            if (Math.abs(e.y - 586) <= 88) {
              hitBottom++;
              const laserDmg = Math.max(
                (derived.totalAtk * 8 + (derived.totalAgi + derived.totalInt) * 18) *
                  Math.max(derived.physDmgMult, derived.magicDmgMult),
                e.maxHp * 0.14
              );
              this.spawnBurstParticles(e.x, e.y, '#fb7185', 8);
              this.applyDamageToEnemy(e, laserDmg, true, true, '#fda4af', 'magic', 4.0, false);
            }
          }
          // If no enemy on bottom corridor yet, lock-on Orbital Strike the active Raid Boss!
          if (hitBottom === 0 && bestBoss) {
            const bossLaserDmg = Math.max(
              (derived.totalAtk * 8 + (derived.totalAgi + derived.totalInt) * 18) *
                Math.max(derived.physDmgMult, derived.magicDmgMult),
              bestBoss.maxHp * 0.12
            );
            this.spawnLightPillar(bestBoss.x, bestBoss.y, 88, '#f43f5e', 'saint');
            this.applyDamageToEnemy(bestBoss, bossLaserDmg, true, true, '#fda4af', 'magic', 4.0, false);
          }
        } else {
          thief.sanctuaryLaserTimer = 0.5;
        }
      }
    }

    // Boss Perk ⚡ 九霄神雷: every 3.5s strike highest-HP active enemy with purple-gold sky thunder (3x vs shields + 0.8s stun)!
    if (this.hasBossPerk('thunder_judgement')) {
      thief.thunderJudgementTimer -= dt;
      if (thief.thunderJudgementTimer <= 0) {
        let bestTarget: Enemy | null = null;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
          if (!bestTarget || e.hp + e.barrierHp > bestTarget.hp + bestTarget.barrierHp) {
            bestTarget = e;
          }
        }
        if (bestTarget) {
          thief.thunderJudgementTimer = 3.5;
          const isCrit = Math.random() < Math.max(derived.physCritChance, derived.magicCritChance);
          const critMult = isCrit ? Math.max(derived.physCritMult, derived.magicCritMult) : 1;
          const rawThunderDmg =
            Math.max(
              derived.totalAtk * 5.0,
              (derived.totalAtk * 2.5 + derived.totalAgi * 12 + derived.totalInt * 12) * 1.4
            ) *
            Math.max(derived.physDmgMult, derived.magicDmgMult) *
            critMult;

          // Dramatic purple-gold sky lightning strike VFX
          const tx = bestTarget.x;
          const ty = bestTarget.y;
          this.spawnLightningChain(
            [
              { x: tx + (Math.random() - 0.5) * 34, y: Math.max(0, ty - 250) },
              { x: tx + (Math.random() - 0.5) * 28, y: Math.max(10, ty - 165) },
              { x: tx + (Math.random() - 0.5) * 24, y: Math.max(20, ty - 85) },
              { x: tx, y: ty - 8 },
            ],
            '#fde047'
          );
          this.spawnLightPillar(tx, ty, 64, '#a855f7', 'meteor');
          this.spawnShockwave(tx, ty, 92, '#c084fc');
          this.spawnBurstParticles(tx, ty, '#fde047', 12);
          this.applyStunToEnemy(bestTarget, 0.8);
          this.spawnFloatingText(tx, ty - 38, '⚡九霄神雷!', '#e9d5ff', 1.1, true, false);
          sfx.playStormBolt();
          this.applyDamageToEnemy(bestTarget, rawThunderDmg, true, isCrit, '#c084fc', 'magic', 3.0, true);
        } else {
          thief.thunderJudgementTimer = 0.35;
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
      if (a.kind === 'treasure_goblin' && b.kind !== 'treasure_goblin') return -1;
      if (b.kind === 'treasure_goblin' && a.kind !== 'treasure_goblin') return 1;
      const aBoss =
        a.kind === 'final_boss' || a.kind === 'stage_boss' || a.kind === 'phantom_beast';
      const bBoss =
        b.kind === 'final_boss' || b.kind === 'stage_boss' || b.kind === 'phantom_beast';
      if (aBoss && !bBoss) return -1;
      if (bBoss && !aBoss) return 1;
      return b.trackProgress - a.trackProgress;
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
    thief.basicAttackCounter++;
    sfx.playSlash();

    const firstX = chosen.length > 0 ? chosen[0].x : mine.x;
    const firstY = chosen.length > 0 ? chosen[0].y : mine.y;
    thief.facing = firstX >= thief.x ? 1 : -1;
    const primaryAngle = Math.atan2(firstY - thief.y, firstX - thief.x);

    const slashColor =
      state.heroId === 'gambler'
        ? '#38bdf8'
        : state.heroId === 'berserker'
        ? '#fb923c'
        : state.heroId === 'necromancer'
        ? '#34d399'
        : '#fde047';
    this.spawnSlashArc(
      thief.x + Math.cos(primaryAngle) * 20,
      thief.y + Math.sin(primaryAngle) * 20,
      primaryAngle,
      slashColor
    );

    // 4-Hero Class-Distinct Basic Attacks!
    let primaryTarotSuit: TarotSuit = 'gold';
    const rollTarotSuit = (): TarotSuit => {
      const r = Math.random();
      if (r < 0.5) return 'gold';
      if (r < 0.8) return 'blue';
      return 'red';
    };

    for (let i = 0; i < chosen.length; i++) {
      const target = chosen[i];
      if (state.heroId === 'gambler') {
        const suit = rollTarotSuit();
        if (i === 0) primaryTarotSuit = suit;
        const pKind =
          suit === 'gold' ? 'tarot_gold' : suit === 'blue' ? 'tarot_blue' : 'tarot_red';
        const pColor =
          suit === 'gold' ? '#facc15' : suit === 'blue' ? '#38bdf8' : '#fb7185';
        this.spawnProjectile({
          kind: pKind,
          x: thief.x,
          y: thief.y - 8,
          targetId: target.id,
          angle: Math.atan2(target.y - thief.y, target.x - thief.x),
          damage: derived.totalAtk * derived.basicAtkDmgMult,
          isCrit: suit === 'red',
          ignoresArmor: suit !== 'gold',
          damageType: suit === 'gold' ? 'basic' : 'magic',
          speed: 720,
          maxLife: 0.8,
          stunDuration: 0,
          color: pColor,
          stealScale: suit === 'gold' ? 2.0 : 1.0,
        });
      } else if (state.heroId === 'berserker') {
        this.spawnProjectile({
          kind: 'lava_axe',
          x: thief.x,
          y: thief.y - 8,
          targetId: target.id,
          angle: Math.atan2(target.y - thief.y, target.x - thief.x),
          damage: derived.totalAtk * derived.basicAtkDmgMult * 1.15,
          isCrit: false,
          ignoresArmor: false,
          damageType: 'basic',
          speed: 620,
          maxLife: 0.88,
          stunDuration: 0,
          color: '#fb923c',
          stealScale: 2.5,
        });
      } else if (state.heroId === 'necromancer') {
        this.spawnProjectile({
          kind: 'soul_orb',
          x: thief.x,
          y: thief.y - 8,
          targetId: target.id,
          angle: Math.atan2(target.y - thief.y, target.x - thief.x),
          damage: derived.totalAtk * derived.basicAtkDmgMult,
          isCrit: false,
          ignoresArmor: false,
          damageType: 'basic',
          speed: 670,
          maxLife: 0.85,
          stunDuration: 0,
          color: '#34d399',
          stealScale: 1.0,
        });
      } else {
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
    }

    if (hitMine) {
      if (state.heroId === 'gambler') {
        const suit = rollTarotSuit();
        if (chosen.length === 0) primaryTarotSuit = suit;
        this.spawnProjectile({
          kind: suit === 'gold' ? 'tarot_gold' : suit === 'blue' ? 'tarot_blue' : 'tarot_red',
          x: thief.x,
          y: thief.y - 8,
          targetId: -1,
          angle: Math.atan2(mine.y - thief.y, mine.x - thief.x),
          damage: 0,
          isCrit: suit === 'red',
          ignoresArmor: true,
          damageType: 'basic',
          speed: 720,
          maxLife: 0.8,
          stunDuration: 0,
          color: suit === 'gold' ? '#facc15' : suit === 'blue' ? '#38bdf8' : '#fb7185',
          stealScale: suit === 'gold' ? 2.0 : 1.0,
        });
      } else if (state.heroId === 'berserker') {
        this.spawnProjectile({
          kind: 'lava_axe',
          x: thief.x,
          y: thief.y - 8,
          targetId: -1,
          angle: Math.atan2(mine.y - thief.y, mine.x - thief.x),
          damage: 0,
          isCrit: false,
          ignoresArmor: true,
          damageType: 'basic',
          speed: 620,
          maxLife: 0.85,
          stunDuration: 0,
          color: '#fb923c',
          stealScale: 2.5,
        });
      } else if (state.heroId === 'necromancer') {
        this.spawnProjectile({
          kind: 'soul_orb',
          x: thief.x,
          y: thief.y - 8,
          targetId: -1,
          angle: Math.atan2(mine.y - thief.y, mine.x - thief.x),
          damage: 0,
          isCrit: false,
          ignoresArmor: true,
          damageType: 'basic',
          speed: 670,
          maxLife: 0.82,
          stunDuration: 0,
          color: '#34d399',
          stealScale: 1.0,
        });
      } else {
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
    }

    // Hero ① Rogue Passive 【诡盗母钱轮】: every 5th basic attack launches a 44px purple-gold Mother Coin!
    if (state.heroId === 'rogue' && thief.basicAttackCounter % 5 === 0 && chosen.length > 0) {
      const mTarget = chosen[0];
      this.spawnProjectile({
        kind: 'mother_coin',
        x: thief.x,
        y: thief.y - 10,
        targetId: mTarget.id,
        angle: Math.atan2(mTarget.y - thief.y, mTarget.x - thief.x),
        damage: (derived.totalAtk * 2.2 + derived.totalAgi * 10) * derived.physDmgMult,
        isCrit: Math.random() < derived.physCritChance,
        ignoresArmor: true,
        damageType: 'phys',
        speed: 640,
        maxLife: 1.0,
        stunDuration: 0,
        color: '#c084fc',
        stealScale: 1.5,
      });
    }

    // Hero ② Gambler Passive 【皇家同花顺 · 命运轮盘】: accumulate 5 glowing tarot cards -> spin Brass Fate Wheel!
    if (state.heroId === 'gambler') {
      thief.gamblerHand.push(primaryTarotSuit);
      if (thief.gamblerHand.length >= 5) {
        this.triggerGamblerFateWheel([...thief.gamblerHand]);
        thief.gamblerHand = [];
      }
    }

    // Hero ③ Berserker Passive 【熔岩裂地重劈】: every 10th attack unleashes volcanic fissure wave (400% shield dmg + 0.6s stun)!
    if (state.heroId === 'berserker' && thief.basicAttackCounter % 10 === 0) {
      this.triggerBerserkerGroundCleave(primaryAngle);
    }

    // Boss Perk 🗡️ 万剑归宗: every 6th basic attack summons 8 flying swords across the entire battlefield!
    if (this.hasBossPerk('blade_storm') && thief.basicAttackCounter % 6 === 0) {
      this.fireBladeStorm();
    }

    if (derived.totalAgi > 0 && Math.random() < derived.waveProcChance) {
      this.fireEnergyWaveFan('agi_wave', primaryAngle, derived.agiWaveDamage);
      sfx.playWaveProc('agi');
    }

    if (derived.totalInt > 0 && Math.random() < derived.waveProcChance) {
      this.fireEnergyWaveFan('int_wave', primaryAngle, derived.intWaveDamage);
      sfx.playWaveProc('int');
    }

    // Mythic Perk 👥 暗金影分身: Phantom Clone fires synchronized dark-gold coins & waves at 65% damage/steal!
    if (this.hasBossPerk('shadow_clone')) {
      const cloneX = thief.x - thief.facing * 46;
      const cloneY = thief.y - 10;
      const cloneTargets = chosen.slice(0, Math.min(chosen.length, 4));
      for (let i = 0; i < cloneTargets.length; i++) {
        const target = cloneTargets[i];
        this.spawnProjectile({
          kind: 'coin',
          x: cloneX,
          y: cloneY - 6,
          targetId: target.id,
          angle: Math.atan2(target.y - cloneY, target.x - cloneX),
          damage: derived.totalAtk * derived.basicAtkDmgMult * 0.65,
          isCrit: false,
          ignoresArmor: false,
          damageType: 'basic',
          speed: 730,
          maxLife: 0.8,
          stunDuration: 0,
          color: '#f59e0b',
          stealScale: 0.65,
        });
      }
      if (hitMine && cloneTargets.length === 0) {
        this.spawnProjectile({
          kind: 'coin',
          x: cloneX,
          y: cloneY - 6,
          targetId: -1,
          angle: Math.atan2(mine.y - cloneY, mine.x - cloneX),
          damage: 0,
          isCrit: false,
          ignoresArmor: true,
          damageType: 'basic',
          speed: 730,
          maxLife: 0.8,
          stunDuration: 0,
          color: '#f59e0b',
          stealScale: 0.65,
        });
      }
      if (derived.totalAgi > 0 && Math.random() < derived.waveProcChance * 0.75) {
        this.fireEnergyWaveFan('agi_wave', primaryAngle, derived.agiWaveDamage * 0.65, cloneX, cloneY);
      }
      if (derived.totalInt > 0 && Math.random() < derived.waveProcChance * 0.75) {
        this.fireEnergyWaveFan('int_wave', primaryAngle, derived.intWaveDamage * 0.65, cloneX, cloneY);
      }
    }
  }

  private fireBladeStorm() {
    const { thief } = this.state;
    const { derived } = this;
    const targets: Enemy[] = [];
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.active && !e.invulnerable && e.kind !== 'gold_pig') {
        targets.push(e);
      }
    }
    if (targets.length === 0) return;

    // Sort by trackProgress descending (prioritize bosses & frontmost creeps!)
    targets.sort((a, b) => {
      const aBoss = a.kind === 'stage_boss' || a.kind === 'final_boss';
      const bBoss = b.kind === 'stage_boss' || b.kind === 'final_boss';
      if (aBoss && !bBoss) return -1;
      if (bBoss && !aBoss) return 1;
      return b.trackProgress - a.trackProgress;
    });

    const baseDmg = (derived.totalAtk + derived.totalAgi * 8) * derived.physDmgMult;
    this.spawnShockwave(thief.x, thief.y, 76, '#38bdf8');
    this.spawnFloatingText(thief.x, thief.y - 46, '🗡️ 万剑归宗 ×8!', '#7dd3fc', 1.05, true, false);
    sfx.playWaveProc('agi');

    for (let s = 0; s < 8; s++) {
      const target = targets[s % targets.length];
      const isCrit = Math.random() < derived.physCritChance;
      const dmg = baseDmg * (isCrit ? derived.physCritMult : 1);
      const orbitAngle = (s / 8) * Math.PI * 2;
      const sx = thief.x + Math.cos(orbitAngle) * 34;
      const sy = thief.y - 12 + Math.sin(orbitAngle) * 24;
      this.spawnProjectile({
        kind: 'flying_sword',
        x: sx,
        y: sy,
        targetId: target.id,
        angle: Math.atan2(target.y - sy, target.x - sx),
        damage: dmg,
        isCrit,
        ignoresArmor: true,
        damageType: 'phys',
        speed: 680,
        maxLife: 1.45,
        stunDuration: 0,
        color: '#38bdf8',
      });
    }
  }

  private fireEnergyWaveFan(
    kind: 'agi_wave' | 'int_wave',
    centerAngle: number,
    baseDmg: number,
    originX?: number,
    originY?: number
  ) {
    const { thief } = this.state;
    const { derived } = this;
    const ox = originX ?? thief.x;
    const oy = originY ?? thief.y - 4;
    const isPhys = kind === 'agi_wave';
    const critChance = isPhys ? derived.physCritChance : derived.magicCritChance;
    const critMult = isPhys ? derived.physCritMult : derived.magicCritMult;

    const fanAngles =
      derived.waveFanCount >= 7
        ? [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54]
        : [-0.42, -0.21, 0, 0.21, 0.42];
    for (const offset of fanAngles) {
      const isCrit = Math.random() < critChance;
      const dmg = baseDmg * (isCrit ? critMult : 1);
      const a = centerAngle + offset;
      this.spawnProjectile({
        kind,
        x: ox,
        y: oy,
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
        this.applyDamageToEnemy(current, dmg, true, isCrit, '#c084fc', 'phys', 1.0, true);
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
          this.applyDamageToEnemy(e, dmg, true, isCrit, '#c084fc', 'magic', 1.0, true);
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
          this.applySlowToEnemy(e, 1.5, 0.45);
          if (!e.invulnerable) {
            this.applyDamageToEnemy(e, dmg, true, isCrit, '#38bdf8', 'magic', 1.0, true);
          }
        }
      }
      sfx.playWaveProc('int');
    }
  }

  private updateTowers(dt: number) {
    const { towers, gateAegis, abyss } = this.state;

    if (gateAegis.cooldown > 0) {
      // W65+ Abyssal Collapse drains Gate Aegis cooldown recovery, completely sealing it by W75+!
      const drainRate =
        abyss.collapseActive ? Math.max(0, 1 - abyss.collapseLevel * 0.1) : 1;
      gateAegis.cooldown = Math.max(0, gateAegis.cooldown - dt * drainRate);
    }

    for (let tIdx = 0; tIdx < towers.length; tIdx++) {
      const tower = towers[tIdx];
      tower.pulseTimer += dt;
      if (tower.attackCooldown > 0) tower.attackCooldown -= dt;
      if (tower.stormBoltCooldown > 0) tower.stormBoltCooldown -= dt;

      const effRange = Math.min(240, tower.range + (tower.level - 1) * 4);

      if (tower.hasFrostAura) {
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active) continue;
          const d = Math.hypot(e.x - tower.x, e.y - tower.y);
          if (d <= effRange) {
            this.applySlowToEnemy(e, 0.35, TOWER_FROST_SLOW);
          }
        }
      }

      let best: Enemy | null = null;
      let bestScore = -1;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.invulnerable) continue;
        const d = Math.hypot(e.x - tower.x, e.y - tower.y);
        if (d > effRange + e.radius) continue;
        let score = e.trackProgress * 1200;
        if (e.kind === 'vanguard_raider') score += 3000;
        else if (e.kind === 'final_boss' || e.kind === 'stage_boss' || e.kind === 'phantom_beast') score += 2400;
        else if (e.kind === 'treasure_goblin') score += 2000;
        // Cannon prioritizes shielded / armored enemies!
        if (tower.spec === 'cannon_tower' && (e.barrierHp > 0 || e.species === 'golem')) score += 1600;
        if (e.stunTimer <= 0) score += 350;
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
          damage: Math.max(420, this.derived.totalAtk * 0.65 * (1 + (tower.level - 1) * 0.2)),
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
        const specCfg = TOWER_SPEC_CONFIGS.find((s) => s.id === tower.spec) ?? TOWER_SPEC_CONFIGS[0];
        const towerHaste =
          (1 + this.derived.auraHasteBonusPct + this.derived.towerAspdBonusPct) *
          (1 + (tower.level - 1) * 0.08);
        tower.attackCooldown = specCfg.attackCd / towerHaste;

        const levelScale = 1 + (tower.level - 1) * 0.28;
        const baseTowerDmg =
          (55 + this.state.wave * 42 + Math.floor(this.derived.totalAtk * 0.18)) *
          specCfg.dmgMult *
          levelScale;

        if (tower.spec === 'tesla_tower') {
          // ⚡ 雷霆电塔: Instant crackling Chain Lightning jumping across 5 targets (6 targets at Tier 3 Lv.7+!)
          const maxHops = tower.level >= 7 ? 6 : 5;
          const hitSet = new Set<number>();
          const points: Array<{ x: number; y: number }> = [{ x: tower.x, y: tower.y - 34 }];
          let current: Enemy | null = best;
          for (let hop = 0; hop < maxHops && current; hop++) {
            hitSet.add(current.id);
            points.push({ x: current.x, y: current.y - 6 });
            this.grantTowerPlunderGold(current.x, current.y);
            this.applyDamageToEnemy(
              current,
              baseTowerDmg,
              true,
              false,
              tower.level >= 7 ? '#fde047' : '#c084fc',
              'magic'
            );
            this.spawnBurstParticles(
              current.x,
              current.y,
              tower.level >= 7 ? '#fef08a' : tower.level >= 4 ? '#7dd3fc' : '#d8b4fe',
              tower.level >= 7 ? 6 : 4
            );

            let nearest: Enemy | null = null;
            let bestDist = 210 + (tower.level >= 7 ? 35 : 0);
            for (let i = 0; i < this.enemies.length; i++) {
              const cand = this.enemies[i];
              if (!cand.active || cand.invulnerable || hitSet.has(cand.id)) continue;
              const dist = Math.hypot(cand.x - current.x, cand.y - current.y);
              if (dist < bestDist) {
                bestDist = dist;
                nearest = cand;
              }
            }
            current = nearest;
          }
          if (tower.level >= 7) {
            // Tier 3 Divine Thunder-God: dual golden-cyan forked lightning arcs!
            this.spawnLightningChain(points, '#fde047');
            this.spawnLightningChain(points, '#38bdf8');
          } else if (tower.level >= 4) {
            // Tier 2 Twin-Pole Conduit: violet + electric cyan twin arcs!
            this.spawnLightningChain(points, '#c084fc');
            this.spawnLightningChain(points, '#60a5fa');
          } else {
            this.spawnLightningChain(points, '#c084fc');
          }
          sfx.playWaveProc('int');
        } else if (tower.spec === 'frost_tower') {
          // ❄️ 寒霜凝滞塔: Fires AoE Ice Shards slowing enemies by 35% for 2.5s!
          this.spawnProjectile({
            kind: 'frost_shard',
            x: tower.x,
            y: tower.y - 26,
            targetId: best.id,
            angle: Math.atan2(best.y - tower.y, best.x - tower.x),
            damage: baseTowerDmg,
            isCrit: false,
            ignoresArmor: true,
            damageType: 'magic',
            speed: 580 + (tower.level >= 7 ? 90 : tower.level >= 4 ? 45 : 0),
            maxLife: 1.0,
            stunDuration: 0,
            color: tower.level >= 7 ? '#e0f2fe' : '#38bdf8',
            towerLevel: tower.level,
          });
        } else {
          // 💥 碎甲重炮塔: Explosive Cannonball (3x dmg to Shields + 30% Armor Shred 4s + Splash!)
          this.spawnProjectile({
            kind: 'cannon_ball',
            x: tower.x,
            y: tower.y - 24,
            targetId: best.id,
            angle: Math.atan2(best.y - tower.y, best.x - tower.x),
            damage: baseTowerDmg,
            isCrit: false,
            ignoresArmor: true,
            damageType: 'phys',
            speed: 480 + (tower.level >= 7 ? 80 : tower.level >= 4 ? 40 : 0),
            maxLife: 1.2,
            stunDuration: 0,
            color: tower.level >= 7 ? '#fde047' : '#fb923c',
            towerLevel: tower.level,
          });
        }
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
            this.applyDamageToEnemy(e, p.damage, true, p.isCrit, col, p.damageType, 1.0, true);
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
          this.onThiefHitMine(p.stealScale ?? 1.0);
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
          this.onThiefHitEnemy(target, p.damage, false, p.stealScale ?? 1.0);
        } else if (p.kind === 'ricochet_coin') {
          this.onThiefHitEnemy(target, p.damage, true, p.stealScale ?? 1.0);
        } else if (p.kind === 'mother_coin') {
          this.onMotherCoinImpact(target, p.damage, p.isCrit);
        } else if (p.kind === 'tarot_gold' || p.kind === 'tarot_blue' || p.kind === 'tarot_red') {
          this.onTarotCardImpact(target, p.kind, p.damage, p.stealScale ?? 1.0);
        } else if (p.kind === 'lava_axe') {
          this.onLavaAxeImpact(target, p.damage, p.stealScale ?? 2.5);
        } else if (p.kind === 'soul_orb') {
          this.onSoulOrbImpact(target, p.damage, p.stealScale ?? 1.0);
        } else if (p.kind === 'flying_sword') {
          this.spawnSlashArc(target.x, target.y, p.angle, '#38bdf8');
          this.spawnBurstParticles(target.x, target.y, '#7dd3fc', 6);
          this.applyDamageToEnemy(target, p.damage, true, p.isCrit, '#7dd3fc', 'phys', 1.0, true);
        } else if (p.kind === 'frost_shard') {
          // ❄️ Frost Tower AoE Ice Shards: 35% slow for 2.5s + splash damage!
          const cx = target.x;
          const cy = target.y;
          this.grantTowerPlunderGold(cx, cy);
          this.spawnShockwave(cx, cy, 74, '#38bdf8');
          this.spawnBurstParticles(cx, cy, '#7dd3fc', 8);
          for (let j = 0; j < this.enemies.length; j++) {
            const e = this.enemies[j];
            if (!e.active) continue;
            if (Math.hypot(e.x - cx, e.y - cy) <= 74 + e.radius) {
              this.applySlowToEnemy(e, 2.5, 0.35);
              if (!e.invulnerable && e.shieldActiveTimer <= 0) {
                this.applyDamageToEnemy(e, p.damage, true, false, '#38bdf8', 'magic');
              }
            }
          }
        } else if (p.kind === 'cannon_ball') {
          // 💥 Cannon Tower AoE Blast: 3x damage to Shields + 30% Armor Shred 4s + splash!
          const cx = target.x;
          const cy = target.y;
          this.grantTowerPlunderGold(cx, cy);
          this.spawnShockwave(cx, cy, 88, '#fb923c');
          this.spawnBurstParticles(cx, cy, '#fdba74', 12);
          for (let j = 0; j < this.enemies.length; j++) {
            const e = this.enemies[j];
            if (!e.active || e.invulnerable || e.shieldActiveTimer > 0) continue;
            if (Math.hypot(e.x - cx, e.y - cy) <= 88 + e.radius) {
              e.cannonShredTimer = Math.max(e.cannonShredTimer, 4.0);
              const isPrimary = e.id === target.id;
              this.applyDamageToEnemy(
                e,
                isPrimary ? p.damage : p.damage * 0.72,
                true,
                false,
                '#fb923c',
                'phys',
                3.0 // 3x shield-breaker multiplier!
              );
            }
          }
        } else if (p.kind === 'storm_bolt') {
          this.grantTowerPlunderGold(target.x, target.y);
          const stunned = this.applyStunToEnemy(target, p.stunDuration, true);
          this.spawnShockwave(target.x, target.y, 48, '#facc15');
          if (stunned) {
            this.spawnFloatingText(target.x, target.y - 28, '眩晕!', '#fde047', 1.0, false, false);
          }
          if (!target.invulnerable && target.shieldActiveTimer <= 0) {
            this.applyDamageToEnemy(target, p.damage, true, false, '#facc15', 'magic');
          }
        } else {
          this.grantTowerPlunderGold(target.x, target.y);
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

  private grantTowerPlunderGold(x: number, y: number) {
    if (!this.hasBossPerk('tower_plunder')) return;
    const steal = Math.max(1, Math.round(this.derived.goldStealCreep * 0.2));
    this.state.gold += steal;
    this.state.thief.totalGoldStolen += steal;
    if (Math.random() < 0.35) {
      this.spawnCoinSparks(x, y, 2);
      this.spawnFlyingCoin(x, y - 6, false);
    }
  }

  private onThiefHitMine(stealScale = 1.0) {
    const { state, derived } = this;
    const stolen = Math.max(1, Math.round(derived.goldStealMine * stealScale));
    state.gold += stolen;
    state.thief.totalGoldStolen += stolen;
    state.thief.totalHits++;
    state.thief.comboCount += this.hasBossPerk('combo_overdrive') ? 2 : 1;
    state.thief.comboTimer = 5.0;
    state.mine.hitFlashTimer = 0.07;

    const mineHitWood = Math.max(2, derived.woodPerHit) * (1 + derived.woodBonusPct) * stealScale;
    state.wood += mineHitWood;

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
    if (Math.random() < 0.32) {
      this.spawnFloatingText(
        state.mine.x + (Math.random() - 0.5) * 30,
        state.mine.y - 40,
        `+${formatNumber(Math.max(1, Math.round(mineHitWood)))}木`,
        '#4ade80',
        0.86,
        false,
        false
      );
    }
    this.spawnFlyingCoin(state.mine.x, state.mine.y - 12, false);
    this.spawnCoinSparks(state.mine.x, state.mine.y - 8, derived.activeAura === 'gold' ? 6 : 4);
  }

  private onThiefHitEnemy(enemy: Enemy, rawWhiteDmg: number, isRicochet = false, stealScale = 1.0) {
    const { state, derived } = this;
    state.thief.totalHits++;
    state.thief.comboCount += this.hasBossPerk('combo_overdrive') ? 2 : 1;
    state.thief.comboTimer = 5.0;

    const isPig = enemy.kind === 'gold_pig';
    const stolen = Math.max(
      1,
      Math.round(
        (isPig
          ? derived.goldStealPig
          : Math.max(1, Math.round(derived.goldStealCreep * enemy.goldStealMult))) * stealScale
      )
    );

    state.gold += stolen;
    state.thief.totalGoldStolen += stolen;

    if (derived.woodPerHit > 0) {
      const pigWoodMult = isPig ? 3 : 1;
      state.wood += derived.woodPerHit * (1 + derived.woodBonusPct) * pigWoodMult * stealScale;
    }
    // Boss Perk 🐷 黄金牧场: hitting Gold Pig grants extra +50% Wood (at least +6/hit)!
    if (isPig && this.hasBossPerk('golden_ranch')) {
      const extraPigWood = Math.max(6, Math.floor(derived.woodPerHit * 0.5));
      state.wood += extraPigWood * (1 + derived.woodBonusPct);
    }

    // Evolved Golden Pig Bonus Splash Drops (Epoch I every 3rd hit -> Wood; W15+ every hit -> Wood; W30+ -> Wood + Crystals / W41+ Abyss Score!)
    if (isPig) {
      this.applyEvolvedPigHitBonus(enemy, stealScale);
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
        isRicochet ? '#fef9c3' : enemy.buffMechanic === 'treasure' ? '#fef08a' : '#fde047',
        isRicochet ? 0.96 : 0.88,
        false,
        true
      );
      if (Math.random() < (isRicochet ? 0.8 : 0.55)) {
        this.spawnFlyingCoin(enemy.x, enemy.y - 8, false);
      }
      this.spawnCoinSparks(enemy.x, enemy.y - 4, 4);
    }

    // White basic damage (blocked if invulnerable OR Trial 6 shield active!)
    if (!enemy.invulnerable) {
      this.applyDamageToEnemy(enemy, rawWhiteDmg, false, false, '#ffffff', 'basic');
    }

    // Boss Perk 🪙 弹射金镖: 35% chance on basic coin hit to ricochet to 2 nearby enemies for full steal & damage!
    if (!isRicochet && !isPig && this.hasBossPerk('coin_ricochet') && Math.random() < 0.35) {
      const candidates: Array<{ e: Enemy; dist: number }> = [];
      for (let i = 0; i < this.enemies.length; i++) {
        const other = this.enemies[i];
        if (!other.active || other.id === enemy.id || other.kind === 'gold_pig') continue;
        const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
        if (d <= 265) {
          candidates.push({ e: other, dist: d });
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);
      const bounces = candidates.slice(0, 2);
      for (const b of bounces) {
        this.spawnProjectile({
          kind: 'ricochet_coin',
          x: enemy.x,
          y: enemy.y - 6,
          targetId: b.e.id,
          angle: Math.atan2(b.e.y - enemy.y, b.e.x - enemy.x),
          damage: rawWhiteDmg,
          isCrit: false,
          ignoresArmor: false,
          damageType: 'basic',
          speed: 740,
          maxLife: 0.65,
          stunDuration: 0,
          color: '#fef08a',
        });
      }
    }

    // Module 7: TianShu 4-slot passive procs (15% on every basic & multishot hit!)
    if (!isPig) {
      this.tryProcTianShuSkills(enemy);
    }
  }

  private applySlowToEnemy(e: Enemy, duration: number, factor: number) {
    if (!e.active || e.invulnerable) return;
    if (e.tenacity >= 1 || e.abyssEnraged || e.isDoomReaper || e.phaseBarrierTimer > 0) return;
    const resist = Math.max(0, Math.min(1, e.tenacity));
    const effFactor = factor * (1 - resist);
    const effDur = duration * (1 - resist * 0.7);
    if (effFactor <= 0.01 || effDur <= 0.02) return;
    e.slowTimer = Math.max(e.slowTimer, effDur);
    e.slowFactor = Math.max(e.slowFactor, effFactor);
  }

  private applyStunToEnemy(e: Enemy, duration: number, showImmuneText = false): boolean {
    if (!e.active || e.invulnerable) return false;
    if (e.tenacity >= 1 || e.abyssEnraged || e.isDoomReaper || e.phaseBarrierTimer > 0) {
      if (showImmuneText && Math.random() < 0.45) {
        this.spawnFloatingText(e.x, e.y - 26, '⚡霸体免疫', '#fca5a5', 0.9, false, false);
      }
      return false;
    }
    const resist = Math.max(0, Math.min(1, e.tenacity));
    const effDur = duration * (1 - resist);
    if (effDur <= 0.04) return false;
    e.stunTimer = Math.max(e.stunTimer, effDur);
    return true;
  }

  private applyDamageToEnemy(
    enemy: Enemy,
    damage: number,
    ignoresArmor: boolean,
    isCrit: boolean,
    color: string,
    damageType: 'basic' | 'phys' | 'magic' = 'basic',
    shieldMult = 1.0,
    isSkillOrWave = false
  ) {
    if (!enemy.active || enemy.invulnerable) return;

    // Raid Boss Phase-Gate 1.2s Unstoppable Phase Barrier blocks all HP/shield damage!
    if (enemy.phaseBarrierTimer > 0) {
      if (Math.random() < 0.28) {
        this.spawnFloatingText(enemy.x, enemy.y - 26, '🛡️ 阶段无敌', '#fef08a', 0.92, false, false);
      }
      return;
    }

    // Trial 6: Golden Invulnerability Bubble Shield blocks all damage!
    if (enemy.shieldActiveTimer > 0) {
      if (Math.random() < 0.25) {
        this.spawnFloatingText(enemy.x, enemy.y - 20, '护盾免疫', '#fde047', 0.85, false, false);
      }
      return;
    }

    // Species 6 (Skeleton): Undying Bone 1.0s invulnerable soul-fire phase!
    if (enemy.undyingTimer > 0) {
      if (Math.random() < 0.35) {
        this.spawnFloatingText(enemy.x, enemy.y - 20, '不屈锁血', '#22d3ee', 0.85, false, false);
      }
      return;
    }

    // Species 7 (Gargoyle): Airborne 18% basic attack dodge!
    if (enemy.species === 'gargoyle' && damageType === 'basic' && Math.random() < 0.18) {
      this.spawnFloatingText(enemy.x, enemy.y - 18, '浮空闪避', '#c084fc', 0.82, false, false);
      return;
    }

    let dmg = damage;

    // Spawn-Corridor Momentum Ward (出怪冲锋护体):
    // 1) First 11% emerging from spawn portal: -82% incoming HP damage (gold & wood steal 100%!)
    // 2) Upper Rampart march-in (11%..34% before rounding into Middle Courtyard): -68% HP damage
    //    so waves visibly advance onto the main courtyard road & engage North/South Guard Towers!
    if (enemy.trackProgress < SPAWN_MOMENTUM_WARD_PROGRESS) {
      dmg *= SPAWN_MOMENTUM_WARD_DMG_MULT;
    } else if (enemy.trackProgress < 0.36 && !enemy.isChallenge && enemy.kind !== 'treasure_goblin') {
      dmg *= 0.32;
    }

    // Abyssal Wave Toughness (深渊魔抗/韧性): scales from Wave 10+ against armor-ignoring waves/skills/perks
    const refWave = enemy.waveNum > 0 ? enemy.waveNum : this.state.wave;
    if (isSkillOrWave) {
      const mit = getWaveDamageMitigation(refWave);
      if (mit > 0) {
        dmg *= 1 - mit;
      }
    }
    // W41+ Abyssal All-Damage Hardening & Doom Reaper True-Resistance (prevents white/true burst bypass!)
    if (refWave > 40 && !enemy.isChallenge && enemy.kind !== 'treasure_goblin') {
      const depth = refWave - 40;
      const abyssHardening = 1 / (1 + 0.045 * depth + 0.006 * depth * depth);
      dmg *= abyssHardening;
    }
    if (enemy.isDoomReaper) {
      const collapseLv = Math.max(1, refWave - 64);
      const reaperMit = Math.min(0.995, 0.88 + collapseLv * 0.008);
      dmg *= 1 - reaperMit;
    }

    // Boss Perk ❄️ 极寒碎裂: +45% all damage against slowed enemies!
    if (enemy.slowTimer > 0 && this.hasBossPerk('shatter_nova')) {
      dmg *= 1.45;
    }

    // Gambler Ultimate ♠️ 黑桃皇权结界: +60% amplified damage taken!
    if (enemy.gamblerVulnTimer > 0) {
      dmg *= 1.6;
    }

    // Species 4 (Golem): Front Shield blocks 65% of white basic-attack damage!
    if (enemy.species === 'golem' && damageType === 'basic' && !ignoresArmor) {
      dmg *= 0.35;
      if (Math.random() < 0.2) {
        this.spawnFloatingText(enemy.x, enemy.y - 20, '巨盾格挡', '#94a3b8', 0.82, false, false);
      }
    }

    let armorFactor = 1.0;
    if (enemy.armorShredTimer > 0) armorFactor -= this.derived.auraArmorShredPct;
    if (enemy.cannonShredTimer > 0) armorFactor -= 0.3;
    if (enemy.berserkerShredTimer > 0) armorFactor -= 0.2;
    const effectiveArmor = Math.max(0, enemy.armor * Math.max(0.15, armorFactor));
    let finalDmg = ignoresArmor ? dmg : dmg * (1 - getArmorReduction(effectiveArmor));

    // True Per-Second Raid Boss Damage Intake Ceiling (每秒最大承伤上限)!
    // Guarantees multi-hit barrages can NEVER evaporate a Raid Boss in <1s!
    const isRaidBoss = enemy.kind === 'stage_boss' || enemy.kind === 'final_boss';
    if (isRaidBoss) {
      const isShredded = enemy.armorShredTimer > 0 || enemy.cannonShredTimer > 0;
      const capPct =
        enemy.kind === 'final_boss'
          ? BOSS_FINAL_MAX_DPS_PCT
          : isShredded
          ? BOSS_STAGE_SHREDDED_DPS_PCT
          : BOSS_STAGE_MAX_DPS_PCT;
      const capPerSec = Math.max(1, enemy.maxHp * capPct);
      const bucketCeiling = capPerSec * 0.45;
      const availableBudget = Math.max(0, bucketCeiling - enemy.damageTakenThisSec);
      if (availableBudget <= 0.01) {
        enemy.hitFlashTimer = 0.03;
        return;
      }
      if (finalDmg > availableBudget) {
        finalDmg = availableBudget;
      }
      enemy.damageTakenThisSec += finalDmg;
    }

    // Absorb Shield (Glacial Barrier / Arcane Ward / Boss Golden Phase Shield)
    if (enemy.barrierHp > 0) {
      const shieldDmg = finalDmg * shieldMult;
      if (enemy.barrierHp > shieldDmg) {
        enemy.barrierHp -= shieldDmg;
      } else {
        const overflow = Math.max(0, finalDmg - enemy.barrierHp / shieldMult);
        enemy.barrierHp = 0;
        enemy.isGoldenShield = false;
        sfx.playShieldShatter();
        this.spawnShockwave(enemy.x, enemy.y, 52, '#38bdf8');
        this.spawnFloatingText(enemy.x, enemy.y - 28, '💥破盾!', '#7dd3fc', 1.02, true, false);
        enemy.hp -= overflow;
      }
    } else {
      enemy.hp -= finalDmg;
    }

    // Portal Momentum Ward & Upper-Rampart Hard Floor:
    // No wave creep/Boss EVER dies invisibly inside the spawn doorway (<11%) or before rounding into
    // the Middle Courtyard battlefield (<34%), guaranteeing every wave engages Thief + Guard Towers!
    if (!enemy.isChallenge && enemy.kind !== 'treasure_goblin') {
      if (enemy.trackProgress < SPAWN_MOMENTUM_WARD_PROGRESS && enemy.hp < enemy.maxHp * 0.45) {
        enemy.hp = Math.max(1, Math.ceil(enemy.maxHp * 0.45));
      } else if (enemy.trackProgress < 0.36 && enemy.hp < enemy.maxHp * 0.22) {
        enemy.hp = Math.max(1, Math.ceil(enemy.maxHp * 0.22));
      }
    }

    // Species 6 (Skeleton): Undying Bone locks first fatal blow at 1 HP for 1.0s!
    if (enemy.species === 'skeleton' && !enemy.undyingTriggered && enemy.hp <= 0) {
      enemy.hp = 1;
      enemy.undyingTriggered = true;
      enemy.undyingTimer = 1.0;
      this.spawnShockwave(enemy.x, enemy.y, 44, '#22d3ee');
      this.spawnFloatingText(enemy.x, enemy.y - 26, '💀不屈锁血 1s!', '#67e8f9', 0.96, true, false);
    }

    // Species 5 (Spider): Venom Sprint below 50% HP (+45% move speed!)
    if (enemy.species === 'spider' && !enemy.frenzied && enemy.hp > 0 && enemy.hp / enemy.maxHp <= 0.5) {
      enemy.frenzied = true;
      this.spawnFloatingText(enemy.x, enemy.y - 24, '毒血狂奔!', '#a3e635', 0.9, false, false);
    }

    // Species 8 (Assassin): Shadow Blink below 65% HP (+0.045 forward with brief 0.3s landing recovery!)
    if (
      enemy.species === 'assassin' &&
      !enemy.shadowBlinkTriggered &&
      enemy.hp > 0 &&
      enemy.hp / enemy.maxHp <= 0.65 &&
      enemy.kind !== 'vanguard_raider'
    ) {
      enemy.shadowBlinkTriggered = true;
      this.spawnBurstParticles(enemy.x, enemy.y, '#c026d3', 10);
      const nextProg = Math.min(0.95, enemy.trackProgress + 0.045);
      const pt = getPointAtTrackProgress(nextProg);
      enemy.x = pt.x;
      enemy.y = pt.y;
      enemy.waypointIndex = pt.waypointIndex;
      enemy.trackProgress = nextProg;
      enemy.stunTimer = Math.max(enemy.stunTimer, 0.3);
      this.spawnShockwave(enemy.x, enemy.y, 38, '#e879f9');
      this.spawnFloatingText(enemy.x, enemy.y - 26, '⚡暗影突进!', '#f0abfc', 0.92, false, false);
    }

    // True Multi-Phase Raid Boss Phase-Gate Roars at 66% HP & 33% HP!
    if (isRaidBoss && enemy.bossPhase === 0 && enemy.hp <= enemy.maxHp * 0.66) {
      enemy.hp = Math.max(1, Math.ceil(enemy.maxHp * 0.66));
      this.triggerBossPhaseGate(enemy, 1);
    } else if (isRaidBoss && enemy.bossPhase === 1 && enemy.hp <= enemy.maxHp * 0.33) {
      enemy.hp = Math.max(1, Math.ceil(enemy.maxHp * 0.33));
      this.triggerBossPhaseGate(enemy, 2);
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

  private triggerBossPhaseGate(boss: Enemy, phase: 1 | 2) {
    const isFinal = boss.kind === 'final_boss';
    boss.bossPhase = phase;
    boss.phaseBarrierTimer = BOSS_PHASE_BARRIER_DURATION; // 1.2s Unstoppable Phase Barrier!
    boss.stunTimer = 0; // Unstoppable cleanses stun!
    if (phase === 1) {
      boss.hasteTimer = Math.max(boss.hasteTimer, 1.5);
    } else {
      boss.bossEnraged = true;
      boss.hasteTimer = Math.max(boss.hasteTimer, 2.2);
    }

    const shieldPct = phase === 1 ? (isFinal ? 0.16 : 0.14) : isFinal ? 0.2 : 0.18;
    const shieldAmt = Math.round(boss.maxHp * shieldPct);
    boss.barrierHp += shieldAmt;
    boss.maxBarrierHp = Math.max(boss.maxBarrierHp, boss.barrierHp);
    boss.isGoldenShield = true;

    sfx.playBossHorn();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(phase === 2 ? 8.5 : 6.5, 0.4);
    this.spawnLightPillar(boss.x, boss.y, 96, phase === 2 ? '#f43f5e' : '#facc15', 'saint');
    this.spawnShockwave(boss.x, boss.y, 155, phase === 2 ? '#fb7185' : '#facc15');
    this.spawnFloatingText(
      boss.x,
      boss.y - 48,
      phase === 1 ? '🔥 66%二阶段 · 无敌咆哮+召唤先锋!' : '💀 33%狂暴终阶 · 无敌咆哮+毁灭重击!',
      phase === 2 ? '#fda4af' : '#fef08a',
      1.24,
      true,
      false
    );
    this.showToast(
      `🛡️ ${boss.name} 触发【${phase === 1 ? '66%二阶段' : '33%终阶狂暴'}】1.2s不可阻挡护体 + 召唤精英先锋 + 毁灭红圈！`
    );

    // Trigger immediate Red-Circle Slam Telegraph if not already casting one!
    if (!this.state.bossSlam.active) {
      const tx = this.state.thief.x;
      const ty = this.state.thief.y;
      boss.speciesTimer = BOSS_SLAM_CD;
      this.state.bossSlam = {
        active: true,
        bossId: boss.id,
        bossName: boss.name,
        x: tx,
        y: ty,
        radius: BOSS_SLAM_RADIUS,
        elapsed: 0,
        duration: BOSS_SLAM_DURATION,
        thiefStartedInside: true,
        dodged: false,
      };
      sfx.playRedCircleWarning();
    }

    // Spawn 3 fast Elite Vanguard Raiders right ahead of the Boss!
    const preset = this.getDifficultyPreset();
    const waveRef = Math.max(1, boss.waveNum || this.state.wave);
    const raiderHp = Math.max(480, this.computeWaveCreepBaseHp(waveRef, preset.hpMult) * 0.85);
    const offsets = phase === 1 ? [0.03, 0.055, 0.08] : [0.025, 0.05, 0.075];
    for (const off of offsets) {
      const pt = getPointAtTrackProgress(Math.min(0.92, boss.trackProgress + off));
      this.allocEnemy({
        kind: 'vanguard_raider',
        sprite: 'creep_gnoll',
        species: 'assassin',
        name: '疾行冲门先锋',
        hp: raiderHp,
        armor: Math.floor(waveRef * 1.1),
        baseSpeed: 96,
        radius: 15,
        scale: 0.92,
        invulnerable: false,
        lifetime: 0,
        leakDamage: 2,
        rewardGold: Math.round(450 * Math.pow(1.18, Math.min(waveRef, 30))),
        rewardWood: Math.round(25 + waveRef * 8),
        rewardKills: 2,
        rewardKillsIgnoreEff: false,
        rewardPop: 0,
        rewardCrystals: 0,
        isChallenge: false,
        goldStealMult: 1.4,
        waveNum: waveRef,
        themeColor: '#f43f5e',
        accentColor: '#fde047',
        buffTag: '冲门先锋',
        startX: pt.x,
        startY: pt.y,
        startWaypoint: pt.waypointIndex,
      });
      this.spawnShockwave(pt.x, pt.y, 40, '#f43f5e');
    }
    this.notify();
  }

  private onEnemyKilled(enemy: Enemy) {
    const { state, derived } = this;
    enemy.active = false;
    state.totalKillsCount++;

    // Increment challenge clear counters ONLY when the challenge enemy is genuinely defeated!
    const challengeClearMap: Partial<Record<EnemyKind, ChallengeKey>> = {
      challenge_gold: 'gold',
      challenge_wood: 'wood',
      challenge_kill: 'kill',
      challenge_pop: 'pop',
      elite_ogre: 'ogre',
      elite_warlock: 'warlock',
      elite_dreadlord: 'dreadlord',
      elite_ghoul: 'ghoul',
    };
    const clearKey = challengeClearMap[enemy.kind];
    if (clearKey) {
      state.challenges.clears[clearKey]++;
    }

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
      const bountyMult = enemy.bountyMarkTimer > 0 ? 3 : 1;
      const gGain = Math.round(enemy.rewardGold * bountyMult);
      state.gold += gGain;
      this.spawnFlyingCoin(enemy.x, enemy.y, gGain >= 10_000 || bountyMult > 1);
      if (bountyMult > 1) {
        this.spawnFlyingCoin(enemy.x - 10, enemy.y - 8, true);
        this.spawnFlyingCoin(enemy.x + 10, enemy.y - 8, true);
        this.spawnFloatingText(enemy.x, enemy.y - 44, `🔥悬赏×3 +${formatNumber(gGain)}金!`, '#fef08a', 1.12, true, true);
      }
    }
    if (enemy.rewardWood > 0) {
      const bountyMult = enemy.bountyMarkTimer > 0 ? 3 : 1;
      const woodGain = Math.round(enemy.rewardWood * (1 + derived.woodBonusPct) * bountyMult);
      state.wood += woodGain;
      const showWoodText = enemy.isChallenge || enemy.kind !== 'creep' || bountyMult > 1 || Math.random() < 0.35;
      if (showWoodText) {
        this.spawnFloatingText(
          enemy.x,
          enemy.y - 28,
          `${bountyMult > 1 ? '🔥×3 ' : ''}+${formatNumber(woodGain)}木`,
          '#4ade80',
          bountyMult > 1 ? 1.12 : enemy.kind === 'creep' ? 0.88 : 1.0,
          bountyMult > 1,
          false
        );
      }
    } else if (enemy.bountyMarkTimer > 0) {
      // Even normal creeps killed inside Berserker's Golden Guillotine crater drop a juicy 3x wood & gold chest!
      const bonusGold = Math.max(150, Math.round(derived.goldStealCreep * 3));
      const bonusWood = Math.max(6, Math.round((derived.woodPerHit + 3) * 3 * (1 + derived.woodBonusPct)));
      state.gold += bonusGold;
      state.wood += bonusWood;
      this.spawnFlyingCoin(enemy.x, enemy.y - 8, true);
      this.spawnFloatingText(
        enemy.x,
        enemy.y - 36,
        `🔥断头悬赏 +${formatNumber(bonusGold)}金/+${formatNumber(bonusWood)}木`,
        '#fdba74',
        1.04,
        true,
        true
      );
    }

    // Necromancer Passive 【亡者征税 · 黄金骸骨死骑】: every 5 kills raise an armored Golden Skeleton Knight!
    if (state.heroId === 'necromancer' && enemy.kind !== 'gold_pig') {
      state.thief.necroKillCounter++;
      if (state.thief.necroKillCounter >= 5) {
        state.thief.necroKillCounter = 0;
        this.spawnGoldenSkeleton(enemy.trackProgress);
      }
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
      const crystalGain = Math.round(enemy.rewardCrystals * derived.crystalGainMult);
      state.crystals += crystalGain;
      this.spawnFloatingText(enemy.x, enemy.y - 52, `+${crystalGain}水晶`, '#c084fc', 1.05, true, false);
    }
    if (enemy.rewardStatType && enemy.rewardStatAmount) {
      const amt = enemy.rewardStatAmount;
      if (enemy.rewardStatType === 'str' || enemy.rewardStatType === 'all') state.thief.baseStr += amt;
      if (enemy.rewardStatType === 'agi' || enemy.rewardStatType === 'all') state.thief.baseAgi += amt;
      if (enemy.rewardStatType === 'int' || enemy.rewardStatType === 'all') state.thief.baseInt += amt;
    }

    // Epoch V (W41+) Direct Abyss Score Reward from Challenge Overlords!
    if (enemy.rewardAbyssScore && enemy.rewardAbyssScore > 0) {
      state.abyss.bloodMoonBonusScore += enemy.rewardAbyssScore;
      this.spawnFloatingText(
        enemy.x,
        enemy.y - 66,
        `🌌+${formatNumber(enemy.rewardAbyssScore)}深渊分`,
        '#fb7185',
        1.14,
        true,
        false
      );
    }

    // Epoch IV–V Elite Challenge High-Tier Equipment Chest Drop!
    if (enemy.rewardEquipBoxChance && Math.random() < enemy.rewardEquipBoxChance) {
      const hasSpace =
        state.equipment.equipped.some((s) => s === null) ||
        state.equipment.bag.some((s) => s === null);
      if (hasSpace) {
        const def = EQUIP_DEFS[Math.floor(Math.random() * EQUIP_DEFS.length)];
        const minTier = (enemy.challengeEpoch ?? 4) >= 5 ? 6 : 5; // UR(5) / X(6) / Y(7) / Z(8)
        const rolledTier = Math.min(8, minTier + Math.floor(Math.random() * 3));
        const inst = this.createEquip(def.kind, rolledTier);
        this.receiveNewEquip(inst);
        const tInfo = EQUIP_TIERS[rolledTier];
        this.spawnLightPillar(enemy.x, enemy.y, 64, tInfo.border, 'saint');
        this.spawnFloatingText(
          enemy.x,
          enemy.y - 78,
          `🎁 掉落 [${tInfo.code}] ${def.name}!`,
          tInfo.color,
          1.2,
          true,
          false
        );
        this.showToast(`🎁 精英悬赏爆出高阶装备箱：[${tInfo.code}] ${def.name}！`);
        if (state.settings.autoMergeEquip) {
          this.mergeAllEquip(true);
        }
      }
    }

    if (derived.killStrGain > 0) state.thief.baseStr += derived.killStrGain;
    if (derived.killAgiGain > 0) state.thief.baseAgi += derived.killAgiGain;
    if (derived.killIntGain > 0) state.thief.baseInt += derived.killIntGain;

    // Boss Perk 🩸 噬魂成长: +3 all stats per kill, +80 all stats per Elite/Boss kill!
    if (this.hasBossPerk('soul_harvest')) {
      const isBig =
        enemy.kind === 'stage_boss' ||
        enemy.kind === 'final_boss' ||
        enemy.kind === 'phantom_beast' ||
        enemy.kind === 'elite_ogre' ||
        enemy.kind === 'elite_warlock' ||
        enemy.kind === 'elite_dreadlord' ||
        enemy.kind === 'elite_ghoul';
      const soulAmt = isBig ? 80 : 3;
      state.thief.baseStr += soulAmt;
      state.thief.baseAgi += soulAmt;
      state.thief.baseInt += soulAmt;
      if (isBig) {
        this.spawnFloatingText(enemy.x, enemy.y - 62, `🩸噬魂 +${soulAmt}全三维!`, '#f472b6', 1.15, true, false);
      }
    }

    // Boss Perk ❄️ 极寒碎裂: slowed enemy explodes into a Frost Nova on death slowing nearby enemies!
    if (enemy.slowTimer > 0 && this.hasBossPerk('shatter_nova')) {
      this.spawnShockwave(enemy.x, enemy.y, 128, '#38bdf8');
      this.spawnBurstParticles(enemy.x, enemy.y, '#7dd3fc', 10);
      const novaDmg = (derived.totalAtk * 0.75 + derived.totalInt * 5) * derived.magicDmgMult;
      for (let i = 0; i < this.enemies.length; i++) {
        const other = this.enemies[i];
        if (!other.active || other.kind === 'gold_pig') continue;
        if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 132 + other.radius) {
          this.applySlowToEnemy(other, 2.5, 0.4);
          if (!other.invulnerable) {
            this.applyDamageToEnemy(other, novaDmg, true, false, '#67e8f9', 'magic', 1.0, true);
          }
        }
      }
    }

    // Species 1 (Slime): Death Split into 2 nimble mini-slimes at that exact track progress!
    if (enemy.species === 'slime' && !enemy.isSplitChild && enemy.kind === 'creep') {
      for (const offset of [-0.012, 0.012]) {
        const pt = getPointAtTrackProgress(Math.max(0.01, Math.min(0.96, enemy.trackProgress + offset)));
        this.allocEnemy({
          kind: 'creep',
          sprite: enemy.sprite,
          species: 'slime',
          isSplitChild: true,
          name: `迷你${enemy.name}`,
          hp: Math.max(45, enemy.maxHp * 0.34),
          armor: Math.max(0, enemy.armor - 1),
          baseSpeed: enemy.baseSpeed * 1.32,
          radius: 12,
          scale: 0.68,
          invulnerable: false,
          lifetime: 0,
          leakDamage: 1,
          rewardGold: Math.round(enemy.rewardGold * 0.35),
          rewardWood: 0,
          rewardKills: 1,
          rewardKillsIgnoreEff: false,
          rewardPop: 0,
          rewardCrystals: 0,
          isChallenge: false,
          goldStealMult: 0.85,
          waveNum: enemy.waveNum,
          themeColor: enemy.themeColor,
          accentColor: enemy.accentColor,
          buffTag: '分裂体',
          startX: pt.x,
          startY: pt.y,
          startWaypoint: pt.waypointIndex,
        });
      }
      this.spawnShockwave(enemy.x, enemy.y, 44, enemy.themeColor ?? '#38bdf8');
    }

    // Species 9 (Magma): Death Eruption gives nearby creeps +30% speed for 2.5s!
    if (enemy.species === 'magma' || enemy.buffMechanic === 'ember') {
      this.spawnShockwave(enemy.x, enemy.y, 96, '#fb923c');
      for (let i = 0; i < this.enemies.length; i++) {
        const other = this.enemies[i];
        if (!other.active || other.kind === 'gold_pig') continue;
        if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 145) {
          other.hasteTimer = Math.max(other.hasteTimer, 2.5);
        }
      }
    }

    // Bonus Treasure Goblin Kill: Giant Loot Shower + Free Equipment Drop!
    if (enemy.kind === 'treasure_goblin') {
      state.activeTreasureGoblinId = null;
      sfx.playBossVictory();
      this.triggerScreenShake(5.5, 0.25);
      this.spawnLightPillar(enemy.x, enemy.y, 76, '#facc15', 'saint');
      this.spawnShockwave(enemy.x, enemy.y, 120, '#fde047');
      this.spawnCoinSparks(enemy.x, enemy.y, 24);
      for (let c = 0; c < 5; c++) this.spawnFlyingCoin(enemy.x, enemy.y, true);
      // Free Equipment drop: Auto-equips into empty slot or drops into bag!
      const dropTier = state.wave >= 8 ? 1 : 0; // R or N tier
      const randomKind = EQUIP_DEFS[Math.floor(Math.random() * EQUIP_DEFS.length)].kind;
      const dropInst = this.createEquip(randomKind, dropTier);
      const placed = this.receiveNewEquip(dropInst);
      if (placed !== 'full') {
        this.showToast(
          `🌟 击杀黄金盗宝哥布林！爆出 ${formatNumber(enemy.rewardGold)}金 + ${enemy.rewardWood}木 + 免费【${EQUIP_TIERS[dropTier].label}级装备】(${placed === 'equipped' ? '已自动穿戴!' : '入黄砖区'})！`
        );
      } else {
        this.showToast(
          `🌟 击杀黄金盗宝哥布林！爆出 ${formatNumber(enemy.rewardGold)}金 + ${enemy.rewardWood}木 + ${enemy.rewardCrystals}水晶！`
        );
      }
      this.notify();
    }

    // Raid Boss Defeated: Triumphant Fanfare + Clear Boss Slam + Queue 🎁 首领讨伐神赐 · 流派觉醒三选一!
    if (enemy.kind === 'stage_boss' || enemy.kind === 'final_boss') {
      if (state.bossSlam.active && state.bossSlam.bossId === enemy.id) {
        state.bossSlam.active = false;
      }
      if (state.abyss.secondSlam.active && state.abyss.secondSlam.bossId === enemy.id) {
        state.abyss.secondSlam.active = false;
      }
      state.abyss.bossKills++;
      const bossWave = enemy.waveNum || state.wave;
      if (bossWave >= 41) {
        state.abyss.abyssBossKills++;
        state.abyss.unbankedCrystals += Math.max(8, Math.round(6 + (bossWave - 40) * 0.6));
        if (state.abyss.calamityId === 'blood_moon') {
          state.abyss.bloodMoonBonusScore += 14_000;
        }
      }
      sfx.playBossVictory();
      this.triggerHaptic('heavy');
      this.triggerScreenShake(6.5, 0.32);
      this.spawnLightPillar(enemy.x, enemy.y, 96, '#fde047', 'saint');
      this.spawnShockwave(enemy.x, enemy.y, 165, '#facc15');
      this.spawnCoinSparks(enemy.x, enemy.y, 26);

      if (enemy.kind === 'stage_boss') {
        const choices = this.rollBossPerkChoices(bossWave);
        state.roguelike.bossDraftQueue.push({
          wave: bossWave,
          bossName: enemy.name,
          choices,
        });
        state.roguelike.bossDraftModalOpen = true;
        this.showToast(
          bossWave >= 45
            ? `🌌 深渊首领【${enemy.name}】讨伐成功！开启【神话流派三选一】！`
            : `🎁 首领【${enemy.name}】讨伐成功！开启【首领神赐 · 史诗流派三选一】！`
        );
      } else {
        this.showToast(`🏆 终极魔王【${enemy.name}】已被讨伐！获得巨额赏金与水晶！`);
      }
      this.notify();
    }

    this.spawnBurstParticles(enemy.x, enemy.y, enemy.isChallenge ? '#c084fc' : enemy.themeColor ?? '#f87171', 8);
  }

  private updateEnemies(dt: number) {
    const { state } = this;
    const hasTrial6 = state.activeTrials.includes('trial6');
    let aliveCount = 0;
    let pigActive = false;
    let pigRemaining = 0;
    let activeGoblinId: number | null = null;
    let activeBoss: Enemy | null = null;
    let maxDangerProg = 0;
    let needAutoAegis = false;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;

      e.age += dt;
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      if (e.squashTimer > 0) e.squashTimer = Math.max(0, e.squashTimer - dt);
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer === 0) e.slowFactor = 0;
      }
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      if (e.hasteTimer > 0) e.hasteTimer = Math.max(0, e.hasteTimer - dt);
      if (e.armorShredTimer > 0) e.armorShredTimer = Math.max(0, e.armorShredTimer - dt);
      if (e.cannonShredTimer > 0) e.cannonShredTimer = Math.max(0, e.cannonShredTimer - dt);
      if (e.gamblerVulnTimer > 0) e.gamblerVulnTimer = Math.max(0, e.gamblerVulnTimer - dt);
      if (e.berserkerShredTimer > 0) e.berserkerShredTimer = Math.max(0, e.berserkerShredTimer - dt);
      if (e.bountyMarkTimer > 0) e.bountyMarkTimer = Math.max(0, e.bountyMarkTimer - dt);
      if (e.undyingTimer > 0) e.undyingTimer = Math.max(0, e.undyingTimer - dt);
      if (e.phaseBarrierTimer > 0) e.phaseBarrierTimer = Math.max(0, e.phaseBarrierTimer - dt);

      // Rogue Passive 【诡盗母钱轮】 armor-ignoring bleed DoT
      if (e.bleedTimer > 0 && !e.invulnerable) {
        e.bleedTimer = Math.max(0, e.bleedTimer - dt);
        this.applyDamageToEnemy(e, e.bleedDps * dt, true, false, '#e879f9', 'phys', 1.0, true);
        if (!e.active) continue;
      }

      // Necromancer Basic 【贪婪魂咒】: continuous armor-ignoring soul DoT + automatic +Gold & +Wood tax every 1.0s!
      if (e.soulCurseTimer > 0) {
        e.soulCurseTimer = Math.max(0, e.soulCurseTimer - dt);
        if (e.soulCurseTimer <= 0) {
          e.soulCurseStacks = 0;
        } else {
          e.soulCurseTickTimer -= dt;
          if (e.soulCurseTickTimer <= 0) {
            e.soulCurseTickTimer += 1.0;
            const stacks = Math.max(1, e.soulCurseStacks);
            const taxGold = Math.max(1, Math.round(this.derived.goldStealCreep * 0.42 * stacks));
            state.gold += taxGold;
            state.thief.totalGoldStolen += taxGold;
            if (this.derived.woodPerHit > 0) {
              state.wood += this.derived.woodPerHit * (1 + this.derived.woodBonusPct) * 0.58 * stacks;
            }
            if (Math.random() < 0.7) {
              this.spawnFloatingText(
                e.x + (Math.random() - 0.5) * 18,
                e.y - 24,
                `💀+${formatNumber(taxGold)}`,
                '#34d399',
                0.86,
                false,
                true
              );
              this.spawnFlyingCoin(e.x, e.y - 8, false);
            }
            if (!e.invulnerable) {
              const curseDmg =
                (this.derived.totalAtk * 0.75 + this.derived.totalInt * 6.5) *
                this.derived.magicDmgMult *
                stacks;
              this.applyDamageToEnemy(e, curseDmg, true, false, '#34d399', 'magic', 1.0, true);
              if (!e.active) continue;
            }
          }
        }
      }

      // Drain Raid Boss Per-Second Damage Intake Accumulator smoothly every sim tick
      if (e.kind === 'stage_boss' || e.kind === 'final_boss') {
        const isShredded = e.armorShredTimer > 0 || e.cannonShredTimer > 0;
        const capPct =
          e.kind === 'final_boss'
            ? BOSS_FINAL_MAX_DPS_PCT
            : isShredded
            ? BOSS_STAGE_SHREDDED_DPS_PCT
            : BOSS_STAGE_MAX_DPS_PCT;
        e.damageTakenThisSec = Math.max(0, e.damageTakenThisSec - e.maxHp * capPct * dt);
      }

      // Species 3 (Treant): Forest Heal Pulse every ~2.5s (creeps only — Raid Bosses use their own Phase Gates!)
      if (
        e.species === 'treant' &&
        e.kind !== 'stage_boss' &&
        e.kind !== 'final_boss' &&
        e.stunTimer <= 0 &&
        !e.invulnerable
      ) {
        e.speciesTimer -= dt;
        if (e.speciesTimer <= 0) {
          e.speciesTimer = 2.5 + Math.random() * 0.4;
          this.spawnShockwave(e.x, e.y, 42, 'rgba(74, 222, 128, 0.55)');
          for (let j = 0; j < this.enemies.length; j++) {
            const ally = this.enemies[j];
            if (!ally.active || ally.invulnerable || ally.kind === 'gold_pig') continue;
            if (ally.kind === 'stage_boss' || ally.kind === 'final_boss') continue;
            if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 125) {
              ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.05);
            }
          }
        }
      }

      // Species 11 (Necromancer): Arcane Ward every ~3.5s (creeps only — prevents W35 Necro Boss infinite shield-loop vs DPS cap!)
      if (
        e.species === 'necromancer' &&
        e.kind !== 'stage_boss' &&
        e.kind !== 'final_boss' &&
        e.stunTimer <= 0 &&
        !e.invulnerable
      ) {
        e.speciesTimer -= dt;
        if (e.speciesTimer <= 0) {
          e.speciesTimer = 3.5 + Math.random() * 0.4;
          this.spawnShockwave(e.x, e.y, 46, 'rgba(250, 204, 21, 0.55)');
          for (let j = 0; j < this.enemies.length; j++) {
            const ally = this.enemies[j];
            if (!ally.active || ally.invulnerable || ally.kind === 'gold_pig') continue;
            if (ally.kind === 'stage_boss' || ally.kind === 'final_boss') continue;
            if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 130) {
              const grant = Math.round(ally.maxHp * 0.2);
              ally.barrierHp = Math.min(ally.maxHp * 0.5, ally.barrierHp + grant);
              ally.maxBarrierHp = Math.max(ally.maxBarrierHp, ally.barrierHp);
            }
          }
        }
      }

      // Epoch II+ Elite Challenge Mini-Boss Combat Traits (mini-shield pulse / haste bursts / abyss fury!)
      if (e.isChallenge && e.eliteTraitKind && e.stunTimer <= 0 && !e.invulnerable) {
        e.eliteTraitTimer = (e.eliteTraitTimer ?? 4.0) - dt;
        if (e.eliteTraitTimer <= 0) {
          if (e.eliteTraitKind === 'shield_pulse') {
            e.eliteTraitTimer = 4.6;
            const grant = Math.round(e.maxHp * 0.16);
            e.barrierHp = Math.min(e.maxHp * 0.4, e.barrierHp + grant);
            e.maxBarrierHp = Math.max(e.maxBarrierHp, e.barrierHp);
            this.spawnShockwave(e.x, e.y, 58, e.themeColor ?? '#38bdf8');
          } else if (e.eliteTraitKind === 'haste_burst') {
            e.eliteTraitTimer = 4.2;
            e.hasteTimer = Math.max(e.hasteTimer, 1.7);
            this.spawnShockwave(e.x, e.y, 54, e.themeColor ?? '#c084fc');
          } else if (e.eliteTraitKind === 'abyss_fury') {
            e.eliteTraitTimer = 4.5;
            const grant = Math.round(e.maxHp * 0.14);
            e.barrierHp = Math.min(e.maxHp * 0.42, e.barrierHp + grant);
            e.maxBarrierHp = Math.max(e.maxBarrierHp, e.barrierHp);
            e.hasteTimer = Math.max(e.hasteTimer, 1.5);
            this.spawnShockwave(e.x, e.y, 64, e.themeColor ?? '#f43f5e');
          } else {
            e.eliteTraitTimer = 999;
          }
        }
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
      } else if (e.kind === 'treasure_goblin') {
        activeGoblinId = e.id;
      } else if (e.kind === 'stage_boss' || e.kind === 'final_boss') {
        if (
          !activeBoss ||
          e.isDoomReaper ||
          (!activeBoss.isDoomReaper && (e.kind === 'final_boss' || e.maxHp > activeBoss.maxHp))
        ) {
          activeBoss = e;
        }
      }

      aliveCount++;

      const unstoppable = e.phaseBarrierTimer > 0 || e.tenacity >= 1 || e.abyssEnraged || e.isDoomReaper;
      if (e.stunTimer <= 0 || unstoppable) {
        const frenzyMult = e.frenzied ? (e.species === 'spider' ? 1.45 : 1.35) : 1.0;
        const hasteMult = e.hasteTimer > 0 ? 1.3 : 1.0;
        const overdriveMult = e.overdriveActive ? 1.35 : 1.0;
        // Mechanism 3 (35s Doom Enrage: 3x speed!) & Mechanism 4 (Doom Reaper relentless acceleration!)
        const enrageMult = e.abyssEnraged ? 3.0 : 1.0;
        const reaperAccelMult = e.isDoomReaper ? Math.min(5.0, 1 + 0.12 * e.age) : 1.0;
        // Spawn-Corridor entrance momentum for Raid Bosses so they stride boldly out of the portal!
        const portalStrideMult =
          (e.kind === 'stage_boss' || e.kind === 'final_boss') &&
          e.trackProgress < SPAWN_MOMENTUM_WARD_PROGRESS
            ? 1.2
            : 1.0;
        // Species 7 (Gargoyle): Airborne 50% slow resistance! Unstoppable / Tenacity resists slow!
        const rawSlow = unstoppable ? 0 : Math.min(0.7, e.slowFactor);
        const effSlow = (e.species === 'gargoyle' ? rawSlow * 0.5 : rawSlow) * (1 - Math.min(1, e.tenacity));
        const speed =
          e.baseSpeed *
          frenzyMult *
          hasteMult *
          overdriveMult *
          enrageMult *
          reaperAccelMult *
          portalStrideMult *
          (1 - effSlow);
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
                continue;
              }
            }
          } else {
            e.x += (dx / dist) * speed * dt;
            e.y += (dy / dist) * speed * dt;
          }
        }
      }

      e.trackProgress = getTrackProgress(e.x, e.y, e.waypointIndex);

      // Species 12 (Mech): Overdrive activates past 50% track progress (+35% speed & armor + red siren!)
      if (e.species === 'mech' && !e.overdriveActive && e.trackProgress >= 0.5) {
        e.overdriveActive = true;
        e.armor = Math.round(e.armor * 1.35) + 4;
        this.spawnShockwave(e.x, e.y, 46, '#ef4444');
        this.spawnFloatingText(e.x, e.y - 26, '🔴 过载加速!', '#f87171', 0.95, true, false);
      }

      // Track Base Gate Danger Alarm (>= 72% corridor) & Gate Aegis Auto-Clutch Trigger (>= 88%)
      if (e.leakDamage > 0) {
        if (e.trackProgress > maxDangerProg) maxDangerProg = e.trackProgress;
        if (e.trackProgress >= 0.88 && state.gateAegis.autoTrigger && state.gateAegis.cooldown <= 0) {
          needAutoAegis = true;
        }
      }
    }

    // Auto-trigger Gate Aegis clutch knockback save if an enemy is about to leak!
    if (needAutoAegis) {
      this.castGateAegis(true);
    }

    // Update Raid Boss Active Skills (Red-Circle Slam Telegraph every ~7s) & Top Raid HUD!
    if (activeBoss) {
      const hud = state.raidBossHud;
      hud.active = true;
      hud.id = activeBoss.id;
      hud.name = activeBoss.name;
      hud.waveNum = activeBoss.waveNum;
      hud.hp = Math.max(0, activeBoss.hp);
      hud.maxHp = activeBoss.maxHp;
      hud.barrierHp = Math.max(0, activeBoss.barrierHp);
      hud.maxBarrierHp = activeBoss.maxBarrierHp;
      hud.isGoldenShield = activeBoss.isGoldenShield;
      hud.armor = activeBoss.armor;
      hud.enraged = activeBoss.bossEnraged;
      hud.bossPhase = activeBoss.bossPhase;
      hud.phaseBarrierActive = activeBoss.phaseBarrierTimer > 0;
      hud.species = activeBoss.species;
      hud.themeColor = activeBoss.themeColor;
      hud.isDoomReaper = activeBoss.isDoomReaper;
      hud.tenacity = activeBoss.tenacity;

      if (!state.bossSlam.active && activeBoss.stunTimer <= 0) {
        activeBoss.speciesTimer -= dt;
        hud.nextSkillProgress = Math.max(0, Math.min(1, 1 - activeBoss.speciesTimer / BOSS_SLAM_CD));
        hud.castingSlam = false;
        hud.slamProgress = 0;

        if (activeBoss.speciesTimer <= 0) {
          activeBoss.speciesTimer = BOSS_SLAM_CD;
          const tx = state.thief.x;
          const ty = state.thief.y;
          state.bossSlam = {
            active: true,
            bossId: activeBoss.id,
            bossName: activeBoss.name,
            x: tx,
            y: ty,
            radius: BOSS_SLAM_RADIUS,
            elapsed: 0,
            duration: BOSS_SLAM_DURATION,
            thiefStartedInside: true,
            dodged: false,
          };
          // 【深渊魔雷】 Calamity: casts Dual Red-Circle Slams simultaneously!
          if (state.abyss.calamityId === 'abyss_lightning') {
            const offsetAngle = Math.random() * Math.PI * 2;
            const sx2 = Math.max(
              COURTYARD_BOUNDS.minX + 40,
              Math.min(COURTYARD_BOUNDS.maxX - 40, tx + Math.cos(offsetAngle) * 125)
            );
            const sy2 = Math.max(
              COURTYARD_BOUNDS.minY + 30,
              Math.min(COURTYARD_BOUNDS.maxY - 30, ty + Math.sin(offsetAngle) * 95)
            );
            state.abyss.secondSlam = {
              active: true,
              bossId: activeBoss.id,
              bossName: `${activeBoss.name}·魔雷`,
              x: sx2,
              y: sy2,
              radius: BOSS_SLAM_RADIUS,
              elapsed: 0,
              duration: BOSS_SLAM_DURATION,
              thiefStartedInside: Math.hypot(tx - sx2, ty - sy2) <= BOSS_SLAM_RADIUS,
              dodged: false,
            };
          }
          sfx.playRedCircleWarning();
          this.triggerHaptic('warning');
          this.spawnFloatingText(
            tx,
            ty - 56,
            state.abyss.calamityId === 'abyss_lightning'
              ? '⚡ 双红圈深渊魔雷! 瞬移闪避!'
              : '⚠️ 毁灭红圈! 点击瞬移闪避!',
            '#f87171',
            1.15,
            true,
            false
          );
        }
      }
    } else {
      state.raidBossHud.active = false;
    }

    // Tick Active Boss Red-Circle Slam Telegraph Countdown & Detonation
    if (state.bossSlam.active) {
      state.bossSlam.elapsed += dt;
      state.raidBossHud.castingSlam = true;
      state.raidBossHud.slamProgress = Math.min(1, state.bossSlam.elapsed / state.bossSlam.duration);
      state.raidBossHud.nextSkillProgress = state.raidBossHud.slamProgress;

      if (state.bossSlam.elapsed >= state.bossSlam.duration) {
        const slam = state.bossSlam;
        slam.active = false;
        state.raidBossHud.castingSlam = false;

        this.spawnShockwave(slam.x, slam.y, slam.radius + 16, '#ef4444');
        this.spawnBurstParticles(slam.x, slam.y, '#ef4444', 18);
        this.triggerScreenShake(6.0, 0.28);

        const dist = Math.hypot(state.thief.x - slam.x, state.thief.y - slam.y);
        if (dist <= slam.radius) {
          // Hit! Thief stunned 2.2s, Combo breaks, Boss surges!
          state.thief.stunTimer = BOSS_SLAM_STUN;
          state.thief.comboCount = 0;
          state.thief.comboTimer = 0;
          const bossRef = this.findEnemyById(slam.bossId);
          if (bossRef) bossRef.hasteTimer = Math.max(bossRef.hasteTimer, 2.0);
          sfx.playStomp();
          this.triggerHaptic('heavy');
          this.spawnFloatingText(
            state.thief.x,
            state.thief.y - 46,
            '💥 眩晕禁锢 2.2s! 连击中断',
            '#f87171',
            1.2,
            true,
            false
          );
          this.showToast('💥 未能躲开首领毁灭红圈！小偷眩晕 2.2s，连击清零！');
        } else if (slam.thiefStartedInside && !slam.dodged) {
          this.grantPerfectDodgeReward();
        }
      }
    }

    // Tick Second Red-Circle Slam during 【深渊魔雷】 Calamity
    if (state.abyss.secondSlam.active) {
      const s2 = state.abyss.secondSlam;
      s2.elapsed += dt;
      if (s2.elapsed >= s2.duration) {
        s2.active = false;
        this.spawnShockwave(s2.x, s2.y, s2.radius + 16, '#fde047');
        this.spawnBurstParticles(s2.x, s2.y, '#ef4444', 14);
        const dist2 = Math.hypot(state.thief.x - s2.x, state.thief.y - s2.y);
        if (dist2 <= s2.radius) {
          state.thief.stunTimer = Math.max(state.thief.stunTimer, BOSS_SLAM_STUN);
          state.thief.comboCount = 0;
          state.thief.comboTimer = 0;
          sfx.playStomp();
          this.showToast('⚡ 命中第二道深渊魔雷红圈！小偷眩晕 2.2s！');
        }
      }
    }

    // Update Gate Danger Alarm & Dynamic Adaptive BGM (Normal 112 BPM <-> Boss/Danger 136 BPM)
    const dangerNow = maxDangerProg >= GATE_DANGER_PROGRESS;
    state.gateDangerActive = dangerNow;
    state.gateDangerLevel = dangerNow
      ? Math.min(1, (maxDangerProg - GATE_DANGER_PROGRESS) / (1 - GATE_DANGER_PROGRESS))
      : 0;
    if (dangerNow) {
      sfx.playDangerAlarm();
    }
    sfx.setBgmMode(activeBoss !== null || dangerNow ? 'boss' : 'normal');

    state.activeTreasureGoblinId = activeGoblinId;
    state.enemiesAlive = aliveCount;
    state.activePig.active = pigActive;
    state.activePig.remaining = pigRemaining;
  }

  private updateAbyssCombat(dt: number) {
    const { state, derived } = this;
    const { abyss } = state;

    // 0. W41+ Brutal Infinite Escalation: 35s Enrage Doom Timer & W65+ ☠️ 终焉裁决死神!
    if (abyss.active && state.phase === 'playing' && state.wave >= 41) {
      let maxWaveEnemyAge = 0;
      let anyWaveEnemy = false;
      let reaperAlive = false;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.isChallenge || e.kind === 'gold_pig' || e.kind === 'treasure_goblin' || e.kind === 'phantom_beast') {
          continue;
        }
        anyWaveEnemy = true;
        if (e.age > maxWaveEnemyAge) maxWaveEnemyAge = e.age;
        if (e.isDoomReaper) reaperAlive = true;
      }
      abyss.doomReaperActive = reaperAlive;
      // Count enrage timer from max living enemy survival age (and post-spawn wave clear clock) so spawning 40 creeps + Dual-Bosses never unfairly enrages before the Boss can physically die!
      const postSpawnTick = state.waveCreepsRemaining === 0 && abyss.pendingDualBossTimer <= 0 ? dt : 0;
      abyss.waveAge = Math.max(abyss.waveAge + postSpawnTick, maxWaveEnemyAge);
      abyss.tenacityPct = Math.round(getAbyssTenacity(state.wave) * 100);
      abyss.collapseActive = state.wave >= 65;
      abyss.collapseLevel = Math.max(0, state.wave - 64);

      // Mechanism 3: 35-Second Wave / Boss Enrage Doom Timer (☠️ 深渊灭世狂暴)!
      if (!abyss.waveEnraged && anyWaveEnemy && abyss.waveAge > 35) {
        this.triggerAbyssWaveEnrage();
      }

      // Mechanism 4: W65+ ☠️ 终焉崩塌 · 裁决死神 (W65, W70, W75, and EVERY wave at W80+!)
      const shouldSpawnReaper =
        state.wave >= 80 ||
        (state.wave >= 65 && state.wave % 5 === 0);
      if (
        shouldSpawnReaper &&
        (abyss.waveAge >= 3.0 || state.waveCreepsRemaining <= 32) &&
        abyss.doomReaperSpawnedWave < state.wave
      ) {
        abyss.doomReaperSpawnedWave = state.wave;
        const count = state.wave >= 90 ? 3 : state.wave >= 85 ? 2 : 1;
        for (let r = 0; r < count; r++) {
          this.spawnDoomReaper(state.wave, count > 1 ? `·${r + 1}` : '');
        }
      }
    }

    // 1. 【虚空折跃】 Calamity: every 6s active creeps phase-blink +3% track forward!
    if (abyss.calamityId === 'void_warp' && state.phase === 'playing') {
      abyss.voidWarpTimer -= dt;
      if (abyss.voidWarpTimer <= 0) {
        abyss.voidWarpTimer = 6.0;
        let warped = 0;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active || e.kind !== 'creep' || e.trackProgress >= 0.88) continue;
          const nextProg = Math.min(0.9, e.trackProgress + 0.03);
          const pt = getPointAtTrackProgress(nextProg);
          e.x = pt.x;
          e.y = pt.y;
          e.waypointIndex = pt.waypointIndex;
          e.trackProgress = nextProg;
          if (warped < 4) this.spawnShockwave(e.x, e.y, 28, '#c084fc');
          warped++;
        }
      }
    }

    // 2. Active Mythic 🌀 虚空引力黑洞 vortices
    for (let i = abyss.blackholes.length - 1; i >= 0; i--) {
      const bh = abyss.blackholes[i];
      bh.life += dt;
      bh.tickTimer -= dt;
      if (bh.life >= bh.maxLife) {
        abyss.blackholes.splice(i, 1);
        continue;
      }
      // Pull nearby enemies inward & slow them heavily (respects W41+ Unstoppable Tenacity!)
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
        const d = Math.hypot(e.x - bh.x, e.y - bh.y);
        if (d <= bh.radius + e.radius) {
          this.applySlowToEnemy(e, 0.35, 0.55);
          // Gently pull back slightly if ahead of vortex center (resisted by Tenacity!)
          const pullScale = Math.max(0, 1 - e.tenacity);
          if (e.kind === 'creep' && !e.abyssEnraged && !e.isDoomReaper && pullScale > 0 && d > 18) {
            e.x += ((bh.x - e.x) / d) * 34 * pullScale * dt;
            e.y += ((bh.y - e.y) / d) * 34 * pullScale * dt;
          }
        }
      }
      if (bh.tickTimer <= 0) {
        bh.tickTimer = 0.48;
        const arcaneBase =
          (derived.totalAtk * 3.2 + derived.totalInt * 14) * derived.magicDmgMult;
        for (let j = 0; j < this.enemies.length; j++) {
          const e = this.enemies[j];
          if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
          if (Math.hypot(e.x - bh.x, e.y - bh.y) <= bh.radius + e.radius) {
            // Doom Reaper resists %HP cheese; W41+ regular enemies also mitigate via applyDamageToEnemy!
            const pctRatio = e.isDoomReaper
              ? 0.0035
              : e.kind === 'stage_boss' || e.kind === 'final_boss'
              ? 0.022
              : 0.07;
            const pctDmg = e.maxHp * pctRatio;
            this.applyDamageToEnemy(e, Math.max(arcaneBase, pctDmg), true, false, '#e879f9', 'magic', 1.8, true);
          }
        }
      }
    }

    // 3. Active Mythic ☄️ 圣殿歼星主炮 beam decay
    if (abyss.sanctuaryLaser.active) {
      abyss.sanctuaryLaser.life += dt;
      if (abyss.sanctuaryLaser.life >= abyss.sanctuaryLaser.maxLife) {
        abyss.sanctuaryLaser.active = false;
      }
    }
  }

  private grantPerfectDodgeReward() {
    const { state, derived } = this;
    state.thief.dodgeBuffTimer = PERFECT_DODGE_BUFF_DURATION;
    state.thief.perfectDodges += state.abyss.calamityId === 'abyss_lightning' ? 2 : 1;
    const bonusGold = Math.max(2_500, Math.round(derived.goldStealCreep * 18));
    state.gold += bonusGold;
    state.thief.totalGoldStolen += bonusGold;
    state.thief.comboCount += 15;
    state.thief.comboTimer = 5.0;

    sfx.playPerfectDodge();
    this.triggerHaptic('success');
    this.spawnShockwave(state.thief.x, state.thief.y, 92, '#38bdf8');
    this.spawnCoinSparks(state.thief.x, state.thief.y, 14);
    this.spawnFlyingCoin(state.thief.x, state.thief.y - 10, true);
    this.spawnFlyingCoin(state.thief.x + 10, state.thief.y - 6, true);
    this.spawnFloatingText(
      state.thief.x,
      state.thief.y - 54,
      `⚡极限闪避! 攻速+60%(4s) +${formatNumber(bonusGold)}金`,
      '#7dd3fc',
      1.22,
      true,
      true
    );
    this.showToast(`⚡ 极限闪避红圈！攻速 +60% (4s) + 赏金爆发 +${formatNumber(bonusGold)} 金币！`);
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
      // In Infinite Abyss, record epic termination reason, keep 100% locked floor + 50% unbanked bonus & auto-submit to SQLite!
      if (state.abyss.active && !state.abyss.cashedOut) {
        state.abyss.terminationReason = enemy.isDoomReaper
          ? '☠️ 终焉裁决死神斩破圣殿大门'
          : enemy.abyssEnraged
          ? '☠️ 深渊灭世狂暴冲破防线'
          : state.abyss.collapseActive
          ? '☠️ 终焉崩塌深渊狂潮攻破圣殿'
          : '🌌 深渊魔潮攻破圣殿防线';
        const currentScore = computeLiveInfiniteScore(state, this.derived.totalEquipStars);
        const banked = state.abyss.bankedFloorScore;
        const unbankedBonus = Math.max(0, currentScore - banked);
        state.infiniteScore = Math.round(banked + unbankedBonus * 0.5);
        const bloodMult = Math.pow(BLOOD_PACT_STEP, state.abyss.bloodPactStacks);
        const totalCrystals = Math.round(
          state.abyss.bankedCrystals + state.abyss.unbankedCrystals * bloodMult * 0.5
        );
        metaStore.awardAbyssRewards({
          crystals: totalCrystals,
          score: state.infiniteScore,
          maxWave: state.wave,
        });
        state.abyss.autoSubmitPending = true;
      }
      if (!state.matchRecorded) {
        state.matchRecorded = true;
        metaStore.recordMatchCompleted(
          state.difficulty,
          state.activeTrials,
          false,
          state.mode === 'endless' || state.abyss.active ? state.wave : 0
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
    rewardAbyssScore?: number;
    rewardEquipBoxChance?: number;
    challengeEpoch?: number;
    challengeHueShift?: number;
    eliteTraitKind?: 'shield_pulse' | 'haste_burst' | 'barrier_start' | 'abyss_fury';
    pigEpochTier?: 1 | 2 | 3;
    isChallenge: boolean;
    goldStealMult: number;
    phantomBeastId?: PhantomBeastId;
    waveNum?: number;
    species?: MonsterSpecies;
    isSplitChild?: boolean;
    visualOverlay?: string;
    themeColor?: string;
    accentColor?: string;
    buffMechanic?: string;
    buffTag?: string;
    barrierHp?: number;
    speciesTimer?: number;
    startX?: number;
    startY?: number;
    startWaypoint?: number;
    tenacity?: number;
    abyssRankTier?: 0 | 1 | 2 | 3 | 4;
    abyssEnraged?: boolean;
    isDoomReaper?: boolean;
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
        e.rewardAbyssScore = cfg.rewardAbyssScore ?? 0;
        e.rewardEquipBoxChance = cfg.rewardEquipBoxChance ?? 0;
        e.challengeEpoch = cfg.challengeEpoch ?? 0;
        e.challengeHueShift = cfg.challengeHueShift ?? 0;
        e.eliteTraitKind = cfg.eliteTraitKind;
        e.eliteTraitTimer = cfg.eliteTraitKind ? 3.2 : 0;
        e.pigEpochTier = cfg.pigEpochTier;
        e.isChallenge = cfg.isChallenge;
        e.goldStealMult = cfg.goldStealMult;
        e.phantomBeastId = cfg.phantomBeastId;
        e.waveNum = cfg.waveNum ?? 0;
        e.species = cfg.species ?? 'slime';
        e.isSplitChild = cfg.isSplitChild ?? false;
        e.visualOverlay = cfg.visualOverlay;
        e.themeColor = cfg.themeColor;
        e.accentColor = cfg.accentColor;
        e.buffMechanic = cfg.buffMechanic;
        e.buffTag = cfg.buffTag;
        e.barrierHp = cfg.barrierHp ?? 0;
        e.maxBarrierHp = cfg.barrierHp ?? 0;
        e.isGoldenShield = false;
        e.hasteTimer = 0;
        e.frenzied = false;
        e.armorShredTimer = 0;
        e.cannonShredTimer = 0;
        e.speciesTimer =
          cfg.speciesTimer ??
          (e.species === 'treant' || e.species === 'necromancer' ? Math.random() * 2.8 : 0);
        e.undyingTriggered = false;
        e.undyingTimer = 0;
        e.shadowBlinkTriggered = false;
        e.overdriveActive = false;
        e.bossEnraged = false;
        e.damageTakenThisSec = 0;
        e.bossPhase = 0;
        e.phaseBarrierTimer = 0;
        e.trackProgress = getTrackProgress(e.x, e.y, e.waypointIndex);
        e.age = 0;
        e.tenacity = cfg.tenacity ?? 0;
        e.abyssRankTier = cfg.abyssRankTier ?? 0;
        e.abyssEnraged = cfg.abyssEnraged ?? false;
        e.isDoomReaper = cfg.isDoomReaper ?? false;
        e.bleedTimer = 0;
        e.bleedDps = 0;
        e.gamblerVulnTimer = 0;
        e.berserkerShredTimer = 0;
        e.bountyMarkTimer = 0;
        e.soulCurseTimer = 0;
        e.soulCurseStacks = 0;
        e.soulCurseTickTimer = 1.0;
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
    stealScale?: number;
    towerLevel?: number;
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
        p.stealScale = cfg.stealScale ?? 1.0;
        p.towerLevel = cfg.towerLevel ?? 1;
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

    // 1. Interactive Map Event: Tapping near 🌟 黄金盗宝哥布林 fires a free instant Assassin Strike!
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active || e.kind !== 'treasure_goblin') continue;
      if (Math.hypot(worldX - e.x, worldY - e.y) <= 68) {
        const bonusGold = Math.max(1200, Math.round(this.derived.goldStealCreep * 10));
        const bonusWood = 25 + this.state.wave * 4;
        this.state.gold += bonusGold;
        this.state.wood += bonusWood;
        this.state.thief.totalGoldStolen += bonusGold;
        this.state.thief.comboCount += 5;
        this.state.thief.comboTimer = 5.0;

        const strikeDmg = Math.max(this.derived.totalAtk * 5, e.maxHp * 0.28);
        this.spawnSlashArc(e.x, e.y, Math.random() * Math.PI * 2, '#fde047');
        this.spawnShockwave(e.x, e.y, 58, '#facc15');
        this.spawnCoinSparks(e.x, e.y, 12);
        this.spawnFlyingCoin(e.x, e.y - 10, true);
        this.spawnFloatingText(
          e.x,
          e.y - 38,
          `⚡暴击夺宝! +${formatNumber(bonusGold)}金`,
          '#fef08a',
          1.2,
          true,
          true
        );
        sfx.playCoin(true);
        this.triggerHaptic('medium');
        this.applyDamageToEnemy(e, strikeDmg, true, true, '#fde047', 'phys');
        this.notify();
        return;
      }
    }

    // 2. Direct Tap on 基地大门 triggers Gate Aegis Knockback Blast if ready!
    const gate = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    if (Math.hypot(worldX - gate.x, worldY - gate.y) <= 52) {
      this.castGateAegis(false);
      return;
    }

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
    const { thief, bossSlam } = this.state;
    const clampedX = Math.max(COURTYARD_BOUNDS.minX, Math.min(COURTYARD_BOUNDS.maxX, worldX));
    const clampedY = Math.max(COURTYARD_BOUNDS.minY, Math.min(COURTYARD_BOUNDS.maxY, worldY));

    const sprite: SpriteKey = getThiefSpriteKeyForEvo(thief.evoLevel, this.state.heroId);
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

    // Check Perfect Dodge out of Boss Red-Circle Slam Telegraph!
    if (bossSlam.active && bossSlam.thiefStartedInside && !bossSlam.dodged) {
      const distOut = Math.hypot(clampedX - bossSlam.x, clampedY - bossSlam.y);
      if (distOut > bossSlam.radius) {
        bossSlam.dodged = true;
        this.grantPerfectDodgeReward();
      }
    }

    this.notify();
  }

  public evolveThief(silent = false): boolean {
    if (this.state.thief.evoLevel >= THIEF_MAX_EVO) {
      return this.ascendGodhood(silent);
    }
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
      const heroFormName = getHeroFormName(state.heroId, state.thief.evoLevel);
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
        `✨ 升阶变身：【${state.thief.evoLevel}阶 · ${heroFormName}】！`,
        appearance.palette.nameColor,
        1.32,
        true,
        false
      );
      this.showToast(
        `✨ 升阶变身：【${state.thief.evoLevel}阶 · ${heroFormName}】！偷金×${nextMult}`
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

  /** Wave 41+ Unbounded Sink 1: ✨ 神格破界 (godhoodLevel: 0 -> ∞, ×1.18 Final Dmg + +22% Gold/Wood Steal per tier!) */
  public ascendGodhood(silent = false): boolean {
    if (!silent) sfx.unlock();
    const { state } = this;
    if (state.thief.evoLevel < THIEF_MAX_EVO) {
      if (!silent) {
        sfx.playError();
        this.showToast('需先满 51 阶进化方可开启【神格破界】！');
        this.notify();
      }
      return false;
    }

    const repeat = silent ? 1 : state.bulkMode;
    let ascended = 0;
    for (let i = 0; i < repeat; i++) {
      const nextLv = state.thief.godhoodLevel + 1;
      const cost = getGodhoodCost(nextLv);
      if (state.wood < cost.wood || state.gold < cost.gold) break;
      state.wood -= cost.wood;
      state.gold -= cost.gold;
      state.thief.godhoodLevel = nextLv;
      ascended++;
    }

    if (ascended > 0) {
      const lv = state.thief.godhoodLevel;
      const dmgMult = Math.pow(1.18, lv + state.archiveHook.pioneerGodhoodLv).toFixed(2);
      sfx.playEvolution();
      this.triggerHaptic('heavy');
      this.triggerScreenShake(6.5, 0.32);
      this.spawnLightPillar(state.thief.x, state.thief.y, 100, '#c084fc', 'saint');
      this.spawnShockwave(state.thief.x, state.thief.y, 155, '#facc15');
      this.spawnCoinSparks(state.thief.x, state.thief.y - 12, 22);
      this.spawnBurstParticles(state.thief.x, state.thief.y, '#e879f9', 22);
      this.spawnFloatingText(
        state.thief.x,
        state.thief.y - 98,
        `✨ 神格飞升 · 第 ${lv} 重！(终伤×${dmgMult})`,
        '#f0abfc',
        1.34,
        true,
        false
      );
      this.showToast(
        `✨ 神格破界成功！当前【神格第 ${lv} 重】终伤 ×${dmgMult} · 偷金木 +${lv * 22}% (+${ascended * 8000}深渊分)`
      );
      this.notify();
      return true;
    }

    if (!silent) {
      const cost = getGodhoodCost(state.thief.godhoodLevel + 1);
      sfx.playError();
      this.showToast(
        `神格第 ${state.thief.godhoodLevel + 1} 重资源不足（需 ${formatNumber(cost.wood)}木 + ${formatNumber(cost.gold)}金）`
      );
      this.notify();
    }
    return false;
  }

  /** Wave 41+ Unbounded Sink 3: ☯ 四象光环合一 (All 4 Combat Auras active at 100% simultaneously!) */
  public canUnlockOmniAura(): boolean {
    const { state } = this;
    if (state.thief.auras.omniAuraActive) return false;
    const allLv5 = COMBAT_AURAS.every((a) => (state.thief.auras.levels[a.id] ?? 0) >= 5);
    return state.wave >= 41 || allLv5;
  }

  public unlockOmniAura(): boolean {
    sfx.unlock();
    const { state } = this;
    if (state.thief.auras.omniAuraActive) return true;
    if (!this.canUnlockOmniAura()) {
      sfx.playError();
      this.showToast('需抵达第 41 波或四大光环均达 Lv.5 方可融合【四象合一神域】！');
      this.notify();
      return false;
    }
    if (state.gold < OMNI_AURA_UNLOCK_COST) {
      sfx.playError();
      this.showToast(`金币不足（四象合一需 ${formatNumber(OMNI_AURA_UNLOCK_COST)} 金币）`);
      this.notify();
      return false;
    }
    state.gold -= OMNI_AURA_UNLOCK_COST;
    state.thief.auras.omniAuraActive = true;
    for (const a of COMBAT_AURAS) {
      if ((state.thief.auras.levels[a.id] ?? 0) < 1) {
        state.thief.auras.levels[a.id] = 1;
      }
    }
    sfx.playBossVictory();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(7.5, 0.35);
    this.spawnLightPillar(state.thief.x, state.thief.y, 112, '#fde047', 'saint');
    this.spawnShockwave(state.thief.x, state.thief.y, 175, '#38bdf8');
    this.spawnShockwave(state.thief.x, state.thief.y, 140, '#f43f5e');
    this.spawnBurstParticles(state.thief.x, state.thief.y, '#34d399', 26);
    this.spawnFloatingText(
      state.thief.x,
      state.thief.y - 78,
      '☯ 四象光环合一觉醒！全光环100%生效！',
      '#fef08a',
      1.36,
      true,
      false
    );
    this.showToast('☯ 四象合一神域觉醒！金辉贪婪 + 玄霜减速 + 疾风狂暴 + 破甲裁决 100% 同时生效！');
    this.notify();
    return true;
  }

  public setSecondaryAura(id: CombatAuraId): boolean {
    sfx.unlock();
    const { state } = this;
    if (state.archiveHook.twinAuraEff <= 0 || state.thief.auras.omniAuraActive) return false;
    if ((state.thief.auras.levels[id] ?? 0) < 1 || state.thief.auras.active === id) return false;
    state.thief.auras.secondary = id;
    const cfg = COMBAT_AURAS.find((a) => a.id === id);
    sfx.playUpgrade();
    this.showToast(`☯ 副光环设定为【${cfg?.name ?? id}】(${Math.round(state.archiveHook.twinAuraEff * 100)}%生效)`);
    this.notify();
    return true;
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

  public selectHero(heroId: HeroId) {
    sfx.unlock();
    const heroDef = getHeroDef(heroId);
    this.state.heroId = heroId;
    this.state.heroSelected = true;
    this.state.thief.gamblerHand = [];
    this.state.thief.necroKillCounter = 0;
    this.state.thief.necroBossTimer = 0;
    this.state.thief.berserkerFrenzyActive = false;
    this.state.thief.stompCooldown = 0;
    // Open Opening Talent 3-Pick immediately after hero selection (unless already chosen)
    if (!this.state.roguelike.talentId) {
      this.state.roguelike.talentModalOpen = true;
    }
    this.derived = computeDerivedStats(this.state);
    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.spawnLightPillar(this.state.thief.x, this.state.thief.y, 88, heroDef.glowColor, 'saint');
    this.spawnShockwave(this.state.thief.x, this.state.thief.y, 140, heroDef.glowColor);
    this.showToast(`${heroDef.emoji} 已选定出战英雄：【${heroDef.name}】！`);
    this.notify();
  }

  private findUltimateTargetCluster(): { x: number; y: number } {
    let best: Enemy | null = null;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
      const eBoss = e.kind === 'stage_boss' || e.kind === 'final_boss' || e.kind === 'phantom_beast';
      const bBoss =
        best &&
        (best.kind === 'stage_boss' || best.kind === 'final_boss' || best.kind === 'phantom_beast');
      if (!best || (eBoss && !bBoss) || (eBoss === bBoss && e.trackProgress > best.trackProgress)) {
        best = e;
      }
    }
    if (best) return { x: best.x, y: best.y };
    // Default to middle road right above Golden Spot when no creeps are active yet
    return { x: GOLDEN_SPOT.x, y: 274 };
  }

  public castHeroUltimate(): boolean {
    return this.castStomp();
  }

  public castStomp(): boolean {
    sfx.unlock();
    const { state, derived } = this;
    const { thief } = state;
    if (thief.stompCooldown > 0) {
      sfx.playError();
      return false;
    }

    const heroDef = getHeroDef(state.heroId);
    thief.stompCooldown = heroDef.ultCd;
    this.triggerHaptic('heavy');

    if (state.heroId === 'rogue') {
      // ① 暗影诡盗 · 维恩: [Z] 影狱千刃阵 (CD 35s)
      const center = this.findUltimateTargetCluster();
      this.rogueShadowArray = {
        active: true,
        x: center.x,
        y: center.y,
        radius: 220,
        life: 0,
        maxLife: 2.15,
        slashTimer: 0,
        burstDone: false,
      };
      thief.ultimateHiddenTimer = 1.8;
      sfx.playStomp();
      sfx.playWaveProc('agi');
      this.triggerScreenShake(6.5, 0.32);
      this.spawnShockwave(center.x, center.y, 220, '#a855f7');

      let stunnedCount = 0;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - center.x, e.y - center.y) <= 220 + e.radius) {
          if (this.applyStunToEnemy(e, 4.5, true)) stunnedCount++;
        }
      }
      this.spawnFloatingText(
        center.x,
        center.y - 68,
        `⚔️ 影狱千刃阵! 定身 4.5s (${stunnedCount}目标)`,
        '#e879f9',
        1.28,
        true,
        false
      );
      this.showToast(`⚔️ 【影狱千刃阵】展开！6道紫金残影瞬斩并定身 4.5s！`);
    } else if (state.heroId === 'gambler') {
      // ② 秘奥赌徒 · 卡斯特: [Z] 黑桃皇权结界 (CD 40s)
      const center = this.findUltimateTargetCluster();
      this.gamblerSpadeMatrix = {
        active: true,
        x: center.x,
        y: center.y,
        radius: 240,
        life: 0,
        maxLife: 5.0,
        tickTimer: 0,
        swordDropped: false,
        swordLife: 0,
      };
      sfx.playEvolution();
      this.triggerScreenShake(5.5, 0.25);
      this.spawnShockwave(center.x, center.y, 240, '#facc15');
      this.spawnFloatingText(
        center.x,
        center.y - 72,
        `♠️ 黑桃皇权结界! 减速55% · 易伤+60%`,
        '#fef08a',
        1.28,
        true,
        false
      );
      this.showToast(`♠️ 【黑桃皇权结界】展开 5s！阵内敌军易伤 +60%，终结天降黑桃裁决重剑！`);
    } else if (state.heroId === 'berserker') {
      // ③ 血锤狂猎 · 格罗姆: [Z] 黄金断头台 (CD 42s)
      const center = this.findUltimateTargetCluster();
      this.berserkerGuillotine = {
        active: true,
        x: center.x,
        y: center.y,
        radius: 210,
        life: 0,
        impactTime: 0.4,
        impacted: false,
        craterLife: 0,
        maxCraterLife: 5.0,
      };
      thief.ultimateHiddenTimer = 0.42;
      sfx.playBossHorn();
      this.spawnShockwave(thief.x, thief.y, 90, '#fb923c');
      this.spawnFloatingText(
        center.x,
        center.y - 74,
        `🪓 黄金断头台锁定!`,
        '#fdba74',
        1.32,
        true,
        false
      );
      this.showToast(`🔥 格罗姆燃焰腾空！施放【黄金断头台】碎盾 50% + 眩晕 5s + 3倍悬赏！`);
    } else {
      // ④ 冥渊死灵 · 莫甘娜: [Z] 冥河百鬼夜行 (CD 45s)
      const gatePt = getPointAtTrackProgress(0.985);
      this.necroBoneDragon = {
        active: true,
        progress: 0.99,
        x: gatePt.x,
        y: gatePt.y,
        angle: Math.PI,
        life: 0,
        maxLife: 2.4,
        hitIds: [],
      };
      sfx.playBossHorn();
      sfx.playWaveProc('int');
      this.triggerScreenShake(7.5, 0.45);
      this.spawnShockwave(gatePt.x, gatePt.y, 170, '#10b981');
      this.spawnBurstParticles(gatePt.x, gatePt.y, '#34d399', 26);
      this.spawnFloatingText(
        gatePt.x - 120,
        gatePt.y - 68,
        `🐉 冥河百鬼夜行 · 幽冥骨龙逆袭!`,
        '#6ee7b7',
        1.34,
        true,
        false
      );
      // Also raise 2 immediate Golden Skeleton Knights at the rear to reinforce!
      this.spawnGoldenSkeleton(0.86);
      this.spawnGoldenSkeleton(0.62);
      this.showToast(`🐉 【冥河百鬼夜行】开启！幽冥骨龙从圣殿大门全程逆向冲刷跑道收税！`);
    }

    void derived;
    this.notify();
    return true;
  }

  // ============================================================
  // 4-Hero Combat Impact & Passive Implementations
  // ============================================================
  private onMotherCoinImpact(firstTarget: Enemy, baseDmg: number, isCrit: boolean) {
    const { state, derived } = this;
    const hitSet = new Set<number>();
    const points: Array<{ x: number; y: number }> = [{ x: state.thief.x, y: state.thief.y - 10 }];
    let current: Enemy | null = firstTarget;
    const finalDmg = baseDmg * (isCrit ? derived.physCritMult : 1);
    const bleedDps = (derived.totalAtk * 0.9 + derived.totalAgi * 6) * derived.physDmgMult;

    for (let hop = 0; hop < 6 && current; hop++) {
      hitSet.add(current.id);
      points.push({ x: current.x, y: current.y - 6 });
      // Steal 150% Gold & Wood per bounce!
      const isPig = current.kind === 'gold_pig';
      const stolen = Math.max(
        1,
        Math.round((isPig ? derived.goldStealPig : derived.goldStealCreep * current.goldStealMult) * 1.5)
      );
      state.gold += stolen;
      state.thief.totalGoldStolen += stolen;
      if (derived.woodPerHit > 0) {
        state.wood += derived.woodPerHit * (1 + derived.woodBonusPct) * 1.5;
      }
      if (isPig) {
        this.applyEvolvedPigHitBonus(current, 1.5);
      }
      this.spawnFlyingCoin(current.x, current.y - 8, hop === 0);
      this.spawnCoinSparks(current.x, current.y, 5);
      this.spawnSlashArc(current.x, current.y, Math.random() * Math.PI * 2, '#e879f9');
      if (hop < 3) {
        this.spawnFloatingText(
          current.x,
          current.y - 28,
          `⚙+${formatNumber(stolen)}`,
          '#f0abfc',
          1.0,
          hop === 0,
          true
        );
      }
      if (!current.invulnerable) {
        current.bleedTimer = Math.max(current.bleedTimer, 4.0);
        current.bleedDps = Math.max(current.bleedDps, bleedDps);
        this.applyDamageToEnemy(current, finalDmg, true, isCrit, '#e879f9', 'phys', 1.2, true);
      }

      // Bounce to nearest unhit enemy within 255px
      let nearest: Enemy | null = null;
      let bestDist = 255;
      for (let i = 0; i < this.enemies.length; i++) {
        const cand = this.enemies[i];
        if (!cand.active || hitSet.has(cand.id)) continue;
        const d = Math.hypot(cand.x - current.x, cand.y - current.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = cand;
        }
      }
      current = nearest;
    }

    this.spawnLightningChain(points, '#facc15');
    this.spawnLightningChain(points, '#c084fc');
    sfx.playCoin(true);
    sfx.playWaveProc('agi');
  }

  private onTarotCardImpact(
    target: Enemy,
    kind: 'tarot_gold' | 'tarot_blue' | 'tarot_red',
    rawWhiteDmg: number,
    stealScale: number
  ) {
    const { state, derived } = this;
    // Always trigger standard gold/wood steal + TianShu proc via onThiefHitEnemy
    this.onThiefHitEnemy(target, rawWhiteDmg, false, stealScale);

    if (kind === 'tarot_gold') {
      // Gold Card (50%): extra golden coin burst sparkle
      this.spawnCoinSparks(target.x, target.y - 6, 8);
      this.spawnFlyingCoin(target.x, target.y - 12, true);
    } else if (kind === 'tarot_blue') {
      // Blue Card (30%): pierces nearby creeps along impact dealing armor-ignoring INT+Atk spell dmg + 25% slow (2s)
      const spellDmg = (derived.totalAtk * 1.15 + derived.totalInt * 7.5) * derived.magicDmgMult;
      this.spawnShockwave(target.x, target.y, 76, '#38bdf8');
      this.spawnBurstParticles(target.x, target.y, '#7dd3fc', 8);
      let pierced = 0;
      for (let i = 0; i < this.enemies.length && pierced < 4; i++) {
        const e = this.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - target.x, e.y - target.y) <= 84 + e.radius) {
          this.applySlowToEnemy(e, 2.0, 0.25);
          if (!e.invulnerable) {
            this.applyDamageToEnemy(e, spellDmg, true, false, '#38bdf8', 'magic', 1.0, true);
          }
          pierced++;
        }
      }
    } else {
      // Red Ace (20%): Guaranteed 300% Arcane Crit explosion + grants +2 TianShu Crystals!
      const redDmg = (derived.totalAtk * 1.8 + derived.totalInt * 10) * derived.magicDmgMult * 3.0;
      state.crystals += Math.max(2, Math.round(2 * derived.crystalGainMult));
      this.spawnShockwave(target.x, target.y, 92, '#fb7185');
      this.spawnBurstParticles(target.x, target.y, '#fda4af', 12);
      this.spawnFloatingText(target.x, target.y - 34, `♦红A必暴 +2水晶!`, '#fda4af', 1.04, true, false);
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.invulnerable) continue;
        if (Math.hypot(e.x - target.x, e.y - target.y) <= 88 + e.radius) {
          this.applyDamageToEnemy(e, redDmg, true, true, '#fb7185', 'magic', 1.25, true);
        }
      }
      sfx.playWaveProc('int');
    }
  }

  private triggerGamblerFateWheel(hand: TarotSuit[]) {
    const { state, derived } = this;
    const { thief } = state;
    const counts: Record<TarotSuit, number> = { gold: 0, blue: 0, red: 0 };
    for (const s of hand) counts[s]++;
    const maxSame = Math.max(counts.gold, counts.blue, counts.red);

    const isJackpot = maxSame === 5 || Math.random() < 0.25;
    const isFlush = !isJackpot && maxSame >= 3;
    const mult = isJackpot ? 7 : isFlush ? 4 : 2;
    const label = isJackpot ? '🎰 777 JACKPOT ×7!' : isFlush ? '🃏 皇家同花 ×4!' : '🃏 命运顺彩 ×2!';

    this.gamblerWheelVfx = {
      active: true,
      x: thief.x,
      y: thief.y - 72,
      label,
      mult,
      isJackpot,
      life: 0,
      maxLife: isJackpot ? 2.0 : 1.35,
    };

    const bonusGold = Math.max(120, Math.round(derived.goldStealCreep * (isJackpot ? 12 : isFlush ? 6 : 3)));
    state.gold += bonusGold;
    state.thief.totalGoldStolen += bonusGold;
    if (derived.woodPerHit > 0) {
      state.wood += derived.woodPerHit * (1 + derived.woodBonusPct) * (isJackpot ? 6 : isFlush ? 3 : 1.5);
    }
    this.spawnFloatingText(
      thief.x,
      thief.y - 96,
      `${label} +${formatNumber(bonusGold)}金`,
      isJackpot ? '#fef08a' : isFlush ? '#7dd3fc' : '#fde68a',
      isJackpot ? 1.32 : 1.12,
      true,
      true
    );

    if (isJackpot) {
      thief.gamblerJackpots++;
      sfx.playBossVictory();
      this.triggerScreenShake(6.0, 0.3);
      const meteorDmg = (derived.totalAtk * 5.5 + derived.totalInt * 24) * derived.magicDmgMult;
      let struck = 0;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
        struck++;
        if (struck <= 10) {
          this.spawnLightPillar(e.x, e.y, 44, '#facc15', 'meteor');
          this.spawnFlyingCoin(e.x, e.y - 10, true);
        }
        this.spawnBurstParticles(e.x, e.y, '#fde047', 6);
        this.applyDamageToEnemy(e, meteorDmg, true, true, '#fef08a', 'magic', 1.5, true);
      }
      for (let k = 0; k < 8; k++) {
        this.spawnFlyingCoin(thief.x + (Math.random() - 0.5) * 90, thief.y - 30, true);
      }
    } else if (isFlush) {
      sfx.playPigSpawn();
      const flushDmg = (derived.totalAtk * 2.8 + derived.totalInt * 14) * derived.magicDmgMult;
      let hits = 0;
      for (let i = 0; i < this.enemies.length && hits < 6; i++) {
        const e = this.enemies[i];
        if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
        hits++;
        this.spawnShockwave(e.x, e.y, 64, '#38bdf8');
        this.applyDamageToEnemy(e, flushDmg, true, true, '#7dd3fc', 'magic', 1.2, true);
      }
    } else {
      sfx.playCoin(true);
      this.spawnCoinSparks(thief.x, thief.y - 20, 10);
    }
  }

  private onLavaAxeImpact(target: Enemy, rawWhiteDmg: number, stealScale: number) {
    const { state } = this;
    // Primary 250% steal gold & wood!
    this.onThiefHitEnemy(target, rawWhiteDmg, false, stealScale);

    // Fiery 115px Magma AoE Splash (+35% radius while Boss/Elite active!) + 20% armor shred for 3s!
    const splashR = state.thief.berserkerFrenzyActive ? 155 : 115;
    this.spawnShockwave(target.x, target.y, splashR, '#f97316');
    this.spawnBurstParticles(target.x, target.y, '#fb923c', 10);
    const splashDmg = rawWhiteDmg * 0.85;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      if (Math.hypot(e.x - target.x, e.y - target.y) <= splashR + e.radius) {
        e.berserkerShredTimer = Math.max(e.berserkerShredTimer, 3.0);
        if (e.id !== target.id && !e.invulnerable) {
          this.applyDamageToEnemy(e, splashDmg, false, false, '#fb923c', 'phys', 1.5, false);
        }
      }
    }
  }

  private triggerBerserkerGroundCleave(angle: number) {
    const { state, derived } = this;
    const { thief } = state;
    const radius = thief.berserkerFrenzyActive ? 255 : 210;
    this.berserkerCleave = {
      active: true,
      x: thief.x,
      y: thief.y,
      angle,
      radius,
      life: 0,
      maxLife: 0.55,
    };
    sfx.playStomp();
    this.triggerScreenShake(5.0, 0.22);
    this.spawnShockwave(thief.x, thief.y, radius, '#ef4444');
    this.spawnFloatingText(thief.x, thief.y - 54, '🔥 熔岩裂地重劈 (破盾×4)!', '#fb923c', 1.18, true, false);

    const cleaveDmg = (derived.totalAtk * 5.0 + derived.totalStr * 9.0) * derived.physDmgMult;
    let extraGold = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      if (Math.hypot(e.x - thief.x, e.y - thief.y) <= radius + e.radius) {
        e.berserkerShredTimer = Math.max(e.berserkerShredTimer, 4.0);
        this.applyStunToEnemy(e, 0.6);
        if (!e.invulnerable) {
          this.applyDamageToEnemy(e, cleaveDmg, true, true, '#fb923c', 'phys', 4.0, true);
        }
        extraGold += Math.round(derived.goldStealCreep * 0.6);
      }
    }
    if (extraGold > 0) {
      state.gold += extraGold;
      state.thief.totalGoldStolen += extraGold;
      this.spawnFlyingCoin(thief.x, thief.y - 14, true);
    }
  }

  private onSoulOrbImpact(target: Enemy, rawWhiteDmg: number, stealScale: number) {
    // Standard hit steal + damage
    this.onThiefHitEnemy(target, rawWhiteDmg, false, stealScale);
    // Apply 【贪婪魂咒】 (6s, up to 3 stacks)
    target.soulCurseTimer = 6.0;
    target.soulCurseStacks = Math.min(3, target.soulCurseStacks + 1);
    if (target.soulCurseTickTimer <= 0 || target.soulCurseTickTimer > 1.0) {
      target.soulCurseTickTimer = 0.85;
    }
    this.spawnBurstParticles(target.x, target.y, '#34d399', 6);
  }

  private spawnGoldenSkeleton(spawnProgress?: number) {
    // Max 6 active Golden Skeleton Knights on track (replace oldest if full)
    let slot: GoldenSkeletonSummon | null = null;
    for (let i = 0; i < this.goldenSkeletons.length; i++) {
      if (!this.goldenSkeletons[i].active) {
        slot = this.goldenSkeletons[i];
        break;
      }
    }
    if (!slot) {
      slot = this.goldenSkeletons.reduce((oldest, cur) => (cur.life > oldest.life ? cur : oldest));
    }

    let prog = spawnProgress;
    if (prog === undefined) {
      // Spawn just ahead of the furthest active hostile enemy, or middle road 0.56
      let furthest = 0.56;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.active && e.kind !== 'gold_pig' && e.trackProgress > furthest) {
          furthest = Math.min(0.92, e.trackProgress + 0.03);
        }
      }
      prog = furthest;
    }
    const clampedProg = Math.max(0.12, Math.min(0.95, prog));
    const pt = getPointAtTrackProgress(clampedProg);

    slot.id = this.nextSkeletonId++;
    slot.active = true;
    slot.progress = clampedProg;
    slot.x = pt.x;
    slot.y = pt.y;
    slot.life = 0;
    slot.maxLife = 16.0;
    slot.attackCooldown = 0.2;
    slot.attackAnimTimer = 0;
    slot.facing = -1;

    this.spawnShockwave(pt.x, pt.y, 44, '#10b981');
    this.spawnBurstParticles(pt.x, pt.y, '#34d399', 10);
    this.spawnFloatingText(pt.x, pt.y - 32, '💀 召唤黄金骸骨死骑!', '#6ee7b7', 0.96, false, false);
    sfx.playUpgrade();
  }

  private updateHeroUltimatesAndSummons(dt: number) {
    const { state, derived } = this;

    // 1. Gambler Brass Fate Wheel VFX timer
    if (this.gamblerWheelVfx.active) {
      this.gamblerWheelVfx.life += dt;
      this.gamblerWheelVfx.x = state.thief.x;
      this.gamblerWheelVfx.y = state.thief.y - 76;
      if (this.gamblerWheelVfx.life >= this.gamblerWheelVfx.maxLife) {
        this.gamblerWheelVfx.active = false;
      }
    }

    // 2. Berserker Ground Cleave Wave VFX timer
    if (this.berserkerCleave.active) {
      this.berserkerCleave.life += dt;
      if (this.berserkerCleave.life >= this.berserkerCleave.maxLife) {
        this.berserkerCleave.active = false;
      }
    }

    // 3. Rogue Ultimate: [Z] 影狱千刃阵 (1.8s shadow dance + final golden sword-pillar & 15 coin fountains!)
    if (this.rogueShadowArray.active) {
      const arr = this.rogueShadowArray;
      arr.life += dt;
      arr.slashTimer -= dt;

      if (arr.life < 1.8 && arr.slashTimer <= 0) {
        arr.slashTimer = 0.14;
        // Rapid violet-gold crescent slices across the hexagram seal!
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * arr.radius * 0.72;
        const sx = arr.x + Math.cos(a) * r;
        const sy = arr.y + Math.sin(a) * r;
        this.spawnSlashArc(sx, sy, Math.random() * Math.PI * 2, Math.random() < 0.5 ? '#c084fc' : '#facc15');
        this.spawnBurstParticles(sx, sy, '#e879f9', 4);
        const tickDmg = (derived.totalAtk * 1.4 + derived.totalAgi * 6.5) * derived.physDmgMult;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active) continue;
          if (Math.hypot(e.x - arr.x, e.y - arr.y) <= arr.radius + e.radius) {
            this.applyStunToEnemy(e, 0.5);
            if (!e.invulnerable) {
              this.applyDamageToEnemy(e, tickDmg, true, Math.random() < derived.physCritChance, '#e879f9', 'phys', 1.2, true);
            }
          }
        }
        sfx.playSlash();
      }

      if (!arr.burstDone && arr.life >= 1.8) {
        arr.burstDone = true;
        sfx.playBossVictory();
        this.triggerScreenShake(8.0, 0.35);
        this.spawnLightPillar(arr.x, arr.y, 110, '#facc15', 'saint');
        this.spawnShockwave(arr.x, arr.y, arr.radius * 1.15, '#facc15');
        this.spawnBurstParticles(arr.x, arr.y, '#fef08a', 26);
        const burstDmg = (derived.totalAtk * 14 + derived.totalAgi * 45) * derived.physDmgMult;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active || e.invulnerable) continue;
          if (Math.hypot(e.x - arr.x, e.y - arr.y) <= arr.radius + e.radius) {
            this.applyDamageToEnemy(e, burstDmg, true, true, '#fef08a', 'phys', 2.0, true);
          }
        }
        // Burst 15 bonus gold coin fountains!
        const totalBonusGold = Math.max(500, Math.round(derived.goldStealCreep * 18));
        state.gold += totalBonusGold;
        state.thief.totalGoldStolen += totalBonusGold;
        for (let k = 0; k < 15; k++) {
          const ang = (k / 15) * Math.PI * 2;
          const dist = 25 + (k % 3) * 35;
          this.spawnFlyingCoin(arr.x + Math.cos(ang) * dist, arr.y + Math.sin(ang) * dist, k % 2 === 0);
        }
        this.spawnFloatingText(
          arr.x,
          arr.y - 60,
          `⚔️ 破甲收刀 +${formatNumber(totalBonusGold)}金!`,
          '#fef08a',
          1.34,
          true,
          true
        );
      }

      if (arr.life >= arr.maxLife) {
        arr.active = false;
      }
    }

    // 4. Gambler Ultimate: [Z] 黑桃皇权结界 (5.0s slow 55% + vuln +60%, then colossal Spade Greatsword plunge!)
    if (this.gamblerSpadeMatrix.active) {
      const m = this.gamblerSpadeMatrix;
      m.life += dt;
      if (!m.swordDropped) {
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active) continue;
          if (Math.hypot(e.x - m.x, e.y - m.y) <= m.radius + e.radius) {
            this.applySlowToEnemy(e, 0.35, 0.55);
            e.gamblerVulnTimer = Math.max(e.gamblerVulnTimer, 0.45);
          }
        }
        if (m.life >= m.maxLife) {
          m.swordDropped = true;
          m.swordLife = 0;
          sfx.playGateAegis();
          this.triggerScreenShake(9.0, 0.42);
          this.spawnLightPillar(m.x, m.y, 124, '#facc15', 'saint');
          this.spawnShockwave(m.x, m.y, m.radius * 1.15, '#c084fc');
          this.spawnShockwave(m.x, m.y, m.radius * 0.78, '#facc15');
          this.spawnBurstParticles(m.x, m.y, '#fef08a', 28);
          const swordDmg = (derived.totalAtk * 16 + derived.totalInt * 55) * derived.magicDmgMult;
          let bonusGold = Math.round(derived.goldStealCreep * 10);
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.active || e.invulnerable) continue;
            if (Math.hypot(e.x - m.x, e.y - m.y) <= m.radius + e.radius) {
              e.gamblerVulnTimer = Math.max(e.gamblerVulnTimer, 2.0);
              this.applyDamageToEnemy(e, swordDmg, true, true, '#fef08a', 'magic', 2.2, true);
              bonusGold += Math.round(derived.goldStealCreep * 1.5);
            }
          }
          state.gold += bonusGold;
          state.thief.totalGoldStolen += bonusGold;
          for (let k = 0; k < 10; k++) {
            this.spawnFlyingCoin(m.x + (Math.random() - 0.5) * 140, m.y + (Math.random() - 0.5) * 80, true);
          }
          this.spawnFloatingText(
            m.x,
            m.y - 74,
            `♠️ 黑桃裁决圣剑! +${formatNumber(bonusGold)}金`,
            '#fef08a',
            1.36,
            true,
            true
          );
        }
      } else {
        m.swordLife += dt;
        if (m.swordLife >= 0.95) {
          m.active = false;
        }
      }
    }

    // 5. Berserker Ultimate: [Z] 黄金断头台 (0.4s leap -> heavy slam 5s stun + shatter 50% shield + 5s burning crater!)
    if (this.berserkerGuillotine.active) {
      const g = this.berserkerGuillotine;
      g.life += dt;
      if (!g.impacted && g.life >= g.impactTime) {
        g.impacted = true;
        g.craterLife = 0;
        sfx.playGateAegis();
        sfx.playShieldShatter();
        this.triggerScreenShake(11.0, 0.48);
        this.spawnLightPillar(g.x, g.y, 118, '#ef4444', 'meteor');
        this.spawnShockwave(g.x, g.y, g.radius * 1.12, '#fb923c');
        this.spawnShockwave(g.x, g.y, g.radius * 0.65, '#facc15');
        this.spawnBurstParticles(g.x, g.y, '#fb923c', 30);

        const slamDmg = (derived.totalAtk * 18 + derived.totalStr * 36) * derived.physDmgMult;
        let hitCount = 0;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active) continue;
          if (Math.hypot(e.x - g.x, e.y - g.y) <= g.radius + e.radius) {
            hitCount++;
            this.applyStunToEnemy(e, 5.0, true);
            e.bountyMarkTimer = Math.max(e.bountyMarkTimer, 5.5);
            e.berserkerShredTimer = Math.max(e.berserkerShredTimer, 5.0);
            // Instantly shatter 50% of current Shield HP!
            if (e.barrierHp > 0 && e.phaseBarrierTimer <= 0) {
              e.barrierHp = Math.floor(e.barrierHp * 0.5);
              this.spawnFloatingText(e.x, e.y - 44, '💥 碎盾50%!', '#fdba74', 1.18, true, false);
            }
            if (!e.invulnerable) {
              this.applyDamageToEnemy(e, slamDmg, true, true, '#fb923c', 'phys', 3.0, true);
            }
          }
        }
        this.spawnFloatingText(
          g.x,
          g.y - 68,
          `🔥 黄金断头台重砸! 晕5s · 悬赏×3 (${hitCount}目标)`,
          '#fef08a',
          1.34,
          true,
          false
        );
      } else if (g.impacted) {
        g.craterLife += dt;
        // Enemies inside burning magma crater stay bounty-marked & take fire DoT!
        const burnDps = (derived.totalAtk * 1.8 + derived.totalStr * 4.5) * derived.physDmgMult;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.active) continue;
          if (Math.hypot(e.x - g.x, e.y - g.y) <= g.radius + e.radius) {
            e.bountyMarkTimer = Math.max(e.bountyMarkTimer, 1.5);
            if (!e.invulnerable) {
              this.applyDamageToEnemy(e, burnDps * dt, true, false, '#fb923c', 'phys', 1.5, true);
            }
          }
        }
        if (g.craterLife >= g.maxCraterLife) {
          g.active = false;
        }
      }
    }

    // 6. Necromancer Ultimate: [Z] 冥河百鬼夜行 (Colossal Bone Dragon surging backward 1.0 -> 0.0 over 2.4s!)
    if (this.necroBoneDragon.active) {
      const d = this.necroBoneDragon;
      d.life += dt;
      const t = Math.min(1, d.life / d.maxLife);
      const nextProg = Math.max(0.01, 0.99 - t * 0.98);
      const prevPt = { x: d.x, y: d.y };
      const curPt = getPointAtTrackProgress(nextProg);
      d.progress = nextProg;
      d.x = curPt.x;
      d.y = curPt.y;
      if (Math.hypot(curPt.x - prevPt.x, curPt.y - prevPt.y) > 0.5) {
        d.angle = Math.atan2(curPt.y - prevPt.y, curPt.x - prevPt.x);
      }

      if (Math.random() < 0.65) {
        this.spawnBurstParticles(d.x + (Math.random() - 0.5) * 40, d.y + (Math.random() - 0.5) * 30, '#34d399', 2);
      }

      const dragonDmg = (derived.totalAtk * 14 + derived.totalInt * 48) * derived.magicDmgMult;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || d.hitIds.includes(e.id)) continue;
        if (Math.hypot(e.x - d.x, e.y - d.y) <= 102 + e.radius) {
          d.hitIds.push(e.id);
          // 60% slow (5s), max 3-stack soul curse, slight pushback (-0.06), true dmg + soul-tax Gold & Wood!
          this.applySlowToEnemy(e, 5.0, 0.6);
          e.soulCurseTimer = 6.0;
          e.soulCurseStacks = 3;
          if (e.tenacity < 1 && !e.abyssEnraged && !e.isDoomReaper && e.phaseBarrierTimer <= 0 && !e.invulnerable) {
            const pushedProg = Math.max(0.02, e.trackProgress - 0.06 * (1 - e.tenacity));
            const pushedPt = getPointAtTrackProgress(pushedProg);
            e.x = pushedPt.x;
            e.y = pushedPt.y;
            e.waypointIndex = pushedPt.waypointIndex;
            e.trackProgress = pushedProg;
          }
          const taxGold = Math.max(20, Math.round(derived.goldStealCreep * 2.5));
          state.gold += taxGold;
          state.thief.totalGoldStolen += taxGold;
          if (derived.woodPerHit > 0) {
            state.wood += derived.woodPerHit * (1 + derived.woodBonusPct) * 2.5;
          }
          this.spawnFlyingCoin(e.x, e.y - 10, true);
          this.spawnBurstParticles(e.x, e.y, '#6ee7b7', 7);
          if (!e.invulnerable) {
            this.applyDamageToEnemy(e, dragonDmg, true, true, '#34d399', 'magic', 2.0, true);
          }
        }
      }

      if (d.life >= d.maxLife) {
        d.active = false;
      }
    }

    // 7. Necromancer Passive Summons: Armored Golden Skeleton Knights walking BACKWARD along ROAD_WAYPOINTS!
    let activeSkeletons = 0;
    for (let s = 0; s < this.goldenSkeletons.length; s++) {
      const sk = this.goldenSkeletons[s];
      if (!sk.active) continue;
      sk.life += dt;
      if (sk.life >= sk.maxLife) {
        sk.active = false;
        this.spawnBurstParticles(sk.x, sk.y, '#34d399', 8);
        continue;
      }
      activeSkeletons++;
      if (sk.attackCooldown > 0) sk.attackCooldown = Math.max(0, sk.attackCooldown - dt);
      if (sk.attackAnimTimer > 0) sk.attackAnimTimer = Math.max(0, sk.attackAnimTimer - dt);

      // Check for nearby enemies within 64px to engage in melee & slow by 65%!
      let engagedTarget: Enemy | null = null;
      let bestDist = 68;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.kind === 'gold_pig') continue;
        const dist = Math.hypot(e.x - sk.x, e.y - sk.y);
        if (dist <= bestDist + e.radius) {
          bestDist = dist;
          engagedTarget = e;
        }
      }

      if (engagedTarget) {
        sk.facing = engagedTarget.x >= sk.x ? 1 : -1;
        this.applySlowToEnemy(engagedTarget, 0.35, 0.65);

        if (sk.attackCooldown <= 0) {
          sk.attackCooldown = 0.9;
          sk.attackAnimTimer = 0.22;
          const cleaveDmg = (derived.totalAtk + derived.totalInt * 6) * derived.magicDmgMult;
          const ang = Math.atan2(engagedTarget.y - sk.y, engagedTarget.x - sk.x);
          this.spawnSlashArc(sk.x + Math.cos(ang) * 18, sk.y + Math.sin(ang) * 18, ang, '#facc15');

          let cleaved = 0;
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.active || e.kind === 'gold_pig') continue;
            if (Math.hypot(e.x - sk.x, e.y - sk.y) <= 74 + e.radius) {
              cleaved++;
              this.applySlowToEnemy(e, 0.75, 0.65);
              if (!e.invulnerable) {
                this.applyDamageToEnemy(e, cleaveDmg, true, false, '#facc15', 'magic', 1.2, true);
              }
            }
          }
          // Trigger 45% of Morgana's Gold & Wood steal per swing!
          if (cleaved > 0) {
            const stolen = Math.max(1, Math.round(derived.goldStealCreep * 0.45));
            state.gold += stolen;
            state.thief.totalGoldStolen += stolen;
            if (derived.woodPerHit > 0) {
              state.wood += derived.woodPerHit * (1 + derived.woodBonusPct) * 0.45;
            }
            if (Math.random() < 0.55) {
              this.spawnFlyingCoin(sk.x, sk.y - 12, false);
              this.spawnFloatingText(sk.x, sk.y - 26, `⚔️+${formatNumber(stolen)}`, '#fde047', 0.84, false, true);
            }
          }
        }
      } else if (sk.progress > 0.08) {
        // March BACKWARD along ROAD_WAYPOINTS toward spawn portal (progress -> 0.08)
        const prevX = sk.x;
        sk.progress = Math.max(0.08, sk.progress - 0.042 * dt);
        const pt = getPointAtTrackProgress(sk.progress);
        sk.x = pt.x;
        sk.y = pt.y;
        if (Math.abs(sk.x - prevX) > 0.2) {
          sk.facing = sk.x >= prevX ? 1 : -1;
        }
      }
    }
    state.thief.activeSkeletonCount = activeSkeletons;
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

  private applyEvolvedPigHitBonus(enemy: Enemy, stealScale: number) {
    const { state, derived } = this;
    const pigEvo = getGoldenPigEvolution(Math.max(1, state.wave));
    const shouldSplashWood =
      pigEvo.splashWoodPerHit > 0 &&
      (pigEvo.splashEveryNHits <= 1 || state.thief.totalHits % pigEvo.splashEveryNHits === 0);
    if (shouldSplashWood) {
      const woodSplash = Math.max(
        1,
        Math.round(pigEvo.splashWoodPerHit * (1 + derived.woodBonusPct) * derived.godhoodStealMult * stealScale)
      );
      state.wood += woodSplash;
      if (pigEvo.splashEveryNHits > 1 || Math.random() < 0.28) {
        this.spawnFloatingText(
          enemy.x + (Math.random() - 0.5) * 34,
          enemy.y - 44,
          `🪵+${formatNumber(woodSplash)}木`,
          '#4ade80',
          1.0,
          false,
          false
        );
      }
    }
    if (pigEvo.crystalOnHitChance > 0 && Math.random() < pigEvo.crystalOnHitChance) {
      const crystalGain = Math.max(1, Math.round(pigEvo.crystalOnHitAmt * derived.crystalGainMult * stealScale));
      state.crystals += crystalGain;
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 28,
        enemy.y - 58,
        `💎+${crystalGain}水晶`,
        '#e879f9',
        1.08,
        true,
        false
      );
    }
    if (pigEvo.abyssScoreOnHit > 0) {
      const scoreAdd = Math.max(1, Math.round(pigEvo.abyssScoreOnHit * stealScale));
      state.abyss.bloodMoonBonusScore += scoreAdd;
      if (Math.random() < 0.2) {
        this.spawnFloatingText(
          enemy.x,
          enemy.y - 70,
          `🌌+${scoreAdd}深渊分`,
          '#fb7185',
          1.05,
          false,
          false
        );
      }
    }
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

    const waveRef = Math.max(1, state.wave);
    const epoch = getChallengeEpoch(waveRef);
    const epochEntry = getChallengeEpochEntry(key, waveRef);
    const preset = this.getDifficultyPreset();
    const woodClears = state.challenges.clears.wood;
    const baseCreepHp = this.computeWaveCreepBaseHp(waveRef, preset.hpMult);
    const hp =
      key === 'wood'
        ? Math.max(450, baseCreepHp * meta.hpMult * Math.pow(1.13, Math.min(woodClears, 28)) * epoch.hpEpochMult)
        : meta.row === 1
        ? Math.max(320, baseCreepHp * meta.hpMult * 0.65 * epoch.hpEpochMult)
        : Math.max(2_200, baseCreepHp * meta.hpMult * 0.55 * epoch.hpEpochMult);
    const armor = Math.floor(
      meta.armorBase +
        (meta.row === 1 ? waveRef * 0.6 : waveRef * 1.15) +
        preset.armorBonus +
        (meta.row === 2 ? epoch.armorBonus : Math.floor(epoch.armorBonus * 0.35))
    );
    const crystalExtra = state.archiveHook.crystalBonus;

    let rewardGold = 0;
    let rewardWood = 0;
    let rewardKills = 0;
    let rewardKillsIgnoreEff = false;
    let rewardPop = 0;
    let rewardCrystals = 0;
    let rewardStatType: 'str' | 'agi' | 'int' | 'all' | undefined;
    let rewardStatAmount = 0;
    let rewardAbyssScore = epoch.abyssScoreBonus;
    let rewardEquipBoxChance = 0;

    const eliteWaveScale = 1 + waveRef * 0.06;
    const eliteWoodWaveScale = Math.pow(1.088, Math.min(waveRef, 40));

    switch (key) {
      case 'gold':
        rewardGold = Math.round(12_000 * Math.pow(1.06, Math.min(waveRef, 40)) * epoch.row1ResMult);
        break;
      case 'wood':
        rewardWood = Math.round(
          450 * Math.pow(1.132, Math.min(woodClears, 28)) * epoch.row1ResMult * (1 + waveRef * 0.04)
        );
        break;
      case 'kill':
        rewardKills = epoch.killReward + (state.difficulty >= 10 ? Math.round(epoch.killReward * 0.5) : 0);
        rewardKillsIgnoreEff = true;
        break;
      case 'pop':
        rewardPop = epoch.popReward;
        break;
      case 'ogre':
        rewardGold = Math.round(65_000 * eliteWaveScale * epoch.eliteRewardMult);
        rewardWood = Math.round(480 * eliteWoodWaveScale * epoch.eliteRewardMult);
        rewardStatType = 'str';
        rewardStatAmount = Math.round(120 * eliteWaveScale * epoch.eliteRewardMult);
        rewardCrystals = computeEliteCrystalReward(meta.crystalsBase, waveRef, state.difficulty, crystalExtra);
        rewardEquipBoxChance = epoch.equipDropChance;
        rewardAbyssScore = epoch.abyssScoreBonus * 2;
        break;
      case 'warlock':
        rewardGold = Math.round(110_000 * eliteWaveScale * epoch.eliteRewardMult);
        rewardWood = Math.round(740 * eliteWoodWaveScale * epoch.eliteRewardMult);
        rewardStatType = 'int';
        rewardStatAmount = Math.round(160 * eliteWaveScale * epoch.eliteRewardMult);
        rewardCrystals = computeEliteCrystalReward(meta.crystalsBase, waveRef, state.difficulty, crystalExtra);
        rewardEquipBoxChance = epoch.equipDropChance;
        rewardAbyssScore = epoch.abyssScoreBonus * 2;
        break;
      case 'dreadlord':
        rewardGold = Math.round(220_000 * eliteWaveScale * epoch.eliteRewardMult);
        rewardWood = Math.round(1_200 * eliteWoodWaveScale * epoch.eliteRewardMult);
        rewardStatType = 'agi';
        rewardStatAmount = Math.round(220 * eliteWaveScale * epoch.eliteRewardMult);
        rewardCrystals = computeEliteCrystalReward(meta.crystalsBase, waveRef, state.difficulty, crystalExtra);
        rewardEquipBoxChance = epoch.equipDropChance;
        rewardAbyssScore = epoch.abyssScoreBonus * 2;
        break;
      case 'ghoul':
        rewardGold = Math.round(450_000 * eliteWaveScale * epoch.eliteRewardMult);
        rewardWood = Math.round(1_850 * eliteWoodWaveScale * epoch.eliteRewardMult);
        rewardStatType = 'all';
        rewardStatAmount = Math.round(260 * eliteWaveScale * epoch.eliteRewardMult);
        rewardCrystals = computeEliteCrystalReward(meta.crystalsBase, waveRef, state.difficulty, crystalExtra);
        rewardEquipBoxChance = epoch.equipDropChance;
        rewardAbyssScore = epoch.abyssScoreBonus * 3;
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

    const startBarrier =
      epochEntry.traitKind === 'barrier_start' ||
      epochEntry.traitKind === 'shield_pulse' ||
      epochEntry.traitKind === 'abyss_fury'
        ? Math.round(hp * 0.22)
        : 0;

    this.allocEnemy({
      kind: challengeKindMap[key],
      sprite: epochEntry.sprite,
      species: epochEntry.species,
      themeColor: epochEntry.themeColor,
      accentColor: epochEntry.accentColor,
      buffTag: epochEntry.traitTag,
      barrierHp: startBarrier,
      name: `[纪元${epoch.roman}] ${epochEntry.name}`,
      hp,
      armor,
      baseSpeed: meta.row === 2 ? 46 : 54,
      radius: meta.row === 2 ? 25 : 19,
      scale: (meta.row === 2 ? 1.15 : 0.94) * epochEntry.scaleBoost,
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
      rewardAbyssScore,
      rewardEquipBoxChance,
      challengeEpoch: epoch.id,
      challengeHueShift: epochEntry.hueShift,
      eliteTraitKind: epochEntry.traitKind,
      isChallenge: true,
      goldStealMult: meta.row === 2 ? 1.5 + (epoch.id - 1) * 0.25 : 1.0,
      waveNum: waveRef,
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

    const pigEvo = getGoldenPigEvolution(Math.max(1, this.state.wave));

    this.allocEnemy({
      kind: 'gold_pig',
      sprite: pigEvo.sprite,
      name: `${pigEvo.name} (${this.derived.pigStealMult}x)`,
      themeColor: pigEvo.haloColor,
      accentColor: pigEvo.badgeColor,
      hp: 999_999_999,
      armor: 0,
      baseSpeed: 28,
      radius: 26 + (pigEvo.tier - 1) * 3,
      scale: pigEvo.scale,
      invulnerable: true,
      lifetime: GOLD_PIG_DURATION,
      leakDamage: 0,
      rewardGold: 0,
      rewardWood: 0,
      rewardKills: 0,
      rewardKillsIgnoreEff: false,
      rewardPop: 0,
      rewardCrystals: 0,
      pigEpochTier: pigEvo.tier,
      isChallenge: true,
      goldStealMult: this.derived.pigStealMult,
      startX: 600,
      startY: 274,
      startWaypoint: 3,
    });

    sfx.playPigSpawn();
    this.triggerHaptic('medium');
    this.triggerScreenShake(5.0 + (pigEvo.tier - 1) * 1.5, 0.28);
    this.spawnLightPillar(600, 274, 84 + (pigEvo.tier - 1) * 16, pigEvo.haloColor, 'saint');
    this.spawnShockwave(600, 274, 130 + (pigEvo.tier - 1) * 20, pigEvo.haloColor);
    this.spawnCoinSparks(600, 274, 16 + (pigEvo.tier - 1) * 6);
    this.spawnFloatingText(
      600,
      238,
      `🐷 【${pigEvo.name}】${this.derived.pigStealMult}倍降临！`,
      pigEvo.badgeColor,
      1.32,
      true,
      true
    );
    this.showToast(
      freeBonus
        ? `宝物触发！额外【${pigEvo.name}】现身（${this.derived.pigStealMult}倍偷金 · ${pigEvo.bonusDropTag}）！`
        : `【${pigEvo.name}】现身！30秒内${this.derived.pigStealMult}倍偷金（${pigEvo.bonusDropTag}）！`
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
    const mineApp = getMineAppearance(nextCfg.level);
    sfx.playEvolution();
    this.spawnLightPillar(state.mine.x, state.mine.y, 64 + nextCfg.level * 6, '#fde047', 'saint');
    this.spawnShockwave(state.mine.x, state.mine.y, 92 + nextCfg.level * 8, '#fde047');
    this.spawnBurstParticles(state.mine.x, state.mine.y, '#fde047', 18);
    this.spawnFloatingText(
      state.mine.x,
      state.mine.y - 44,
      `⛏ 进阶【Lv.${nextCfg.level} ${mineApp.stageName}】!`,
      '#fef08a',
      1.16,
      true,
      true
    );
    this.showToast(`金矿进化为【Lv.${nextCfg.level} ${mineApp.stageName}】（偷金率 ${nextCfg.label}）！`);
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

  public setTowerSpec(towerId: 1 | 2, spec: TowerSpec): boolean {
    sfx.unlock();
    const tower = this.state.towers[towerId - 1];
    if (!tower || tower.spec === spec) return false;
    const cfg = TOWER_SPEC_CONFIGS.find((s) => s.id === spec);
    if (!cfg) return false;
    tower.spec = spec;
    this.spawnShockwave(tower.x, tower.y, 78, cfg.borderColor);
    this.spawnBurstParticles(tower.x, tower.y, cfg.color, 12);
    sfx.playUpgrade();
    this.showToast(`${tower.name} 已切换专精：【${cfg.emoji} ${cfg.name}】！`);
    this.notify();
    return true;
  }

  public upgradeTowerLevel(towerId: 1 | 2): boolean {
    sfx.unlock();
    const { state } = this;
    const tower = state.towers[towerId - 1];
    if (!tower || tower.level >= MAX_TOWER_LV) {
      sfx.playError();
      return false;
    }
    const nextLv = tower.level + 1;
    const cost = TOWER_UPGRADE_COSTS[nextLv - 1] ?? Infinity;
    if (state.gold < cost) {
      sfx.playError();
      this.showToast(`金币不足（升级 ${tower.name} Lv.${nextLv} 需 ${formatNumber(cost)}）`);
      this.notify();
      return false;
    }
    state.gold -= cost;
    const prevTier = getTowerAppearance(tower.spec, tower.level).tier;
    tower.level = nextLv;
    const nextApp = getTowerAppearance(tower.spec, nextLv);
    const tierBreakthrough = nextApp.tier > prevTier;
    const cfg = TOWER_SPEC_CONFIGS.find((s) => s.id === tower.spec) ?? TOWER_SPEC_CONFIGS[0];
    this.spawnLightPillar(
      tower.x,
      tower.y,
      tierBreakthrough ? 92 : 58,
      tierBreakthrough ? '#fde047' : nextApp.primaryColor,
      tierBreakthrough ? 'saint' : 'meteor'
    );
    this.spawnShockwave(tower.x, tower.y, tierBreakthrough ? 128 : 88, tierBreakthrough ? '#fde047' : cfg.borderColor);
    this.spawnBurstParticles(tower.x, tower.y, nextApp.primaryColor, tierBreakthrough ? 24 : 14);
    this.spawnFloatingText(
      tower.x,
      tower.y - 48,
      tierBreakthrough
        ? `✨ ${nextApp.tierLabel}蜕变！Lv.${nextLv} ${nextApp.stageName}`
        : `⬆ Lv.${nextLv} ${nextApp.stageName}`,
      tierBreakthrough ? '#fef08a' : nextApp.primaryColor,
      tierBreakthrough ? 1.24 : 1.08,
      true,
      tierBreakthrough
    );
    if (tierBreakthrough) {
      sfx.playEvolution();
      this.triggerScreenShake(4.5, 0.22);
    } else {
      sfx.playUpgrade();
    }
    this.showToast(
      tierBreakthrough
        ? `✨ ${tower.name} 外观蜕变！【Lv.${nextLv} ${nextApp.stageName}】（${nextApp.tierLabel}形态觉醒！）`
        : `${tower.name} 进阶为【Lv.${nextLv} ${nextApp.stageName}】（伤害+35% / 攻速+8%）！`
    );
    this.notify();
    return true;
  }

  public castGateAegis(isAuto = false): boolean {
    if (!isAuto) sfx.unlock();
    const { gateAegis, abyss } = this.state;
    // W75+ Abyssal Collapse completely seals the Sanctuary Gate Aegis!
    if (abyss.collapseActive && abyss.collapseLevel >= 11) {
      if (!isAuto) {
        sfx.playError();
        this.showToast('☠️ 终焉崩塌压制：第75波起圣殿守门圣盾已被深渊吞噬！');
        this.notify();
      }
      return false;
    }
    if (gateAegis.cooldown > 0) {
      if (!isAuto) {
        sfx.playError();
        this.showToast(`守门圣盾充能中（剩 ${Math.ceil(gateAegis.cooldown)}s）`);
        this.notify();
      }
      return false;
    }

    const gate = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    const stunDur = 1.5 + (gateAegis.level - 1) * 0.3;
    const holyDmg = Math.max(450, this.derived.totalAtk * (1.8 + gateAegis.level * 0.6));
    let affected = 0;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active || e.invulnerable || e.leakDamage <= 0) continue;
      const distGate = Math.hypot(e.x - gate.x, e.y - gate.y);
      if (e.trackProgress >= 0.62 || distGate <= 280) {
        // Respect W41+ Unstoppable Tenacity (0 knockback & 0 stun at W74+ / Enraged / Doom Reaper!)
        const unstoppable = e.tenacity >= 1 || e.abyssEnraged || e.isDoomReaper || e.phaseBarrierTimer > 0;
        const effPush = unstoppable ? 0 : GATE_AEGIS_PUSHBACK * Math.max(0, 1 - e.tenacity);
        if (effPush > 0.005) {
          const nextProg = Math.max(0.05, e.trackProgress - effPush);
          const pt = getPointAtTrackProgress(nextProg);
          e.x = pt.x;
          e.y = pt.y;
          e.waypointIndex = pt.waypointIndex;
          e.trackProgress = nextProg;
        }
        this.applyStunToEnemy(e, stunDur, true);
        this.applyDamageToEnemy(e, holyDmg, true, false, '#fde047', 'magic', 2.5, true);
        affected++;
      }
    }

    if (affected === 0 && isAuto) return false;

    // Boss Perk 🛡️ 神圣反击: Gate Aegis ALSO blasts ALL active enemies on the battlefield for 15% current HP (capped vs Doom Reaper)!
    if (this.hasBossPerk('aegis_wrath')) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.active || e.invulnerable || e.kind === 'gold_pig') continue;
        const pctRatio = e.isDoomReaper ? 0.005 : 0.15;
        const wrathDmg = Math.max(holyDmg * 0.5, e.hp * pctRatio);
        this.spawnLightPillar(e.x, e.y, 38, '#fde047', 'saint');
        this.applyDamageToEnemy(e, wrathDmg, true, true, '#fef08a', 'magic', 2.5, true);
      }
    }

    const baseMaxCd = Math.max(25, GATE_AEGIS_BASE_CD - (gateAegis.level - 1) * 5);
    gateAegis.maxCooldown = Math.max(14, Math.round(baseMaxCd * this.derived.aegisCdMult));
    gateAegis.cooldown = gateAegis.maxCooldown;
    gateAegis.blastCount++;

    sfx.playGateAegis();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(7.5, 0.35);
    this.spawnLightPillar(gate.x, gate.y, 110, '#fde047', 'saint');
    this.spawnShockwave(gate.x, gate.y, 260, '#38bdf8');
    this.spawnShockwave(gate.x, gate.y, 180, '#fde047');
    this.spawnBurstParticles(gate.x, gate.y, '#fef08a', 26);
    this.spawnFloatingText(
      gate.x - 40,
      gate.y - 48,
      `🏰 守门圣盾! 击退15% + 眩晕${stunDur.toFixed(1)}s (${affected}敌)`,
      '#fef08a',
      1.22,
      true,
      false
    );
    this.showToast(
      isAuto
        ? `🏰 危急救场！基地守门圣盾自动爆发，击退 ${affected} 名敌军 15% 路程！`
        : `🏰 基地守门圣盾爆发！击退 ${affected} 名敌军并眩晕 ${stunDur.toFixed(1)}s！`
    );
    this.notify();
    return true;
  }

  public upgradeGateAegis(): boolean {
    sfx.unlock();
    const { state } = this;
    const { gateAegis } = state;
    if (gateAegis.level >= MAX_GATE_AEGIS_LV) {
      sfx.playError();
      return false;
    }
    const nextLv = gateAegis.level + 1;
    const cost = GATE_AEGIS_UPGRADE_COSTS[nextLv - 1] ?? Infinity;
    if (state.gold < cost) {
      sfx.playError();
      this.showToast(`金币不足（升级守门圣盾 Lv.${nextLv} 需 ${formatNumber(cost)}）`);
      this.notify();
      return false;
    }
    state.gold -= cost;
    gateAegis.level = nextLv;
    const baseMaxCd = Math.max(25, GATE_AEGIS_BASE_CD - (nextLv - 1) * 5);
    gateAegis.maxCooldown = Math.max(14, Math.round(baseMaxCd * this.derived.aegisCdMult));
    gateAegis.cooldown = Math.min(gateAegis.cooldown, gateAegis.maxCooldown);
    sfx.playEvolution();
    const gate = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    const gateApp = getGateAegisAppearance(nextLv);
    this.spawnLightPillar(gate.x, gate.y, 78 + nextLv * 6, '#fde047', 'saint');
    this.spawnShockwave(gate.x, gate.y, 128, '#fde047');
    this.spawnFloatingText(
      gate.x - 24,
      gate.y - 46,
      `🏰 进阶【Lv.${nextLv} ${gateApp.stageName}】!`,
      '#fef08a',
      1.16,
      true,
      true
    );
    this.showToast(
      `🏰 圣殿守门圣盾进化为【Lv.${nextLv} ${gateApp.stageName}】（冷却 ${gateAegis.maxCooldown}s / 眩晕 ${(1.5 + (nextLv - 1) * 0.3).toFixed(1)}s）！`
    );
    this.notify();
    return true;
  }

  public toggleGateAegisAuto() {
    sfx.unlock();
    this.state.gateAegis.autoTrigger = !this.state.gateAegis.autoTrigger;
    sfx.playUpgrade();
    this.showToast(
      this.state.gateAegis.autoTrigger
        ? '🏰 守门圣盾：已开启【防漏自动救场】'
        : '🏰 守门圣盾：已切为【手动释放】'
    );
    this.notify();
  }

  public toggleBgm() {
    sfx.unlock();
    const next = !this.state.settings.bgmMuted;
    this.updateSetting('bgmMuted', next);
    this.showToast(next ? '🔇 已关闭背景音乐' : '🎵 已开启暗黑史诗背景音乐');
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

  public getEquipBoxCost(boxTier: 'N' | 'R' | 'Y'): number {
    if (boxTier === 'Y') return EQUIP_BUY_Y_COST;
    const base = boxTier === 'N' ? EQUIP_BUY_N_COST : EQUIP_BUY_R_COST;
    return Math.round(base * this.derived.equipBoxDiscountMult);
  }

  /** Zero-Friction Smart Auto-Equip: fills empty 穿1..穿6 slots FIRST before placing in 24-slot bag! */
  private receiveNewEquip(item: EquipmentInstance): 'equipped' | 'bag' | 'full' {
    const eq = this.state.equipment;
    const emptyEquip = eq.equipped.findIndex((s) => s === null);
    if (emptyEquip !== -1) {
      eq.equipped[emptyEquip] = item;
      return 'equipped';
    }
    const emptyBag = eq.bag.findIndex((s) => s === null);
    if (emptyBag !== -1) {
      eq.bag[emptyBag] = item;
      return 'bag';
    }
    return 'full';
  }

  private fillEmptyEquippedFromBag(): number {
    const eq = this.state.equipment;
    let moved = 0;
    for (let slot = 0; slot < eq.equipped.length; slot++) {
      if (eq.equipped[slot] !== null) continue;
      let bestBagIdx = -1;
      let bestScore = -1;
      for (let b = 0; b < eq.bag.length; b++) {
        const it = eq.bag[b];
        if (!it) continue;
        const sc = getEquipPowerScore(it);
        if (sc > bestScore) {
          bestScore = sc;
          bestBagIdx = b;
        }
      }
      if (bestBagIdx === -1) break;
      eq.equipped[slot] = eq.bag[bestBagIdx];
      eq.bag[bestBagIdx] = null;
      moved++;
    }
    return moved;
  }

  /** Automatically swaps strictly higher-tier items from Bag into lowest-tier Equipped slots (when autoMergeEquip is ON!) */
  private autoUpgradeEquippedFromBag(): number {
    const eq = this.state.equipment;
    let swapped = this.fillEmptyEquippedFromBag();

    while (true) {
      let bestBagIdx = -1;
      let bestBagScore = -1;
      for (let b = 0; b < eq.bag.length; b++) {
        const it = eq.bag[b];
        if (!it) continue;
        const sc = getEquipPowerScore(it);
        if (sc > bestBagScore) {
          bestBagScore = sc;
          bestBagIdx = b;
        }
      }
      if (bestBagIdx === -1) break;
      const bestBagItem = eq.bag[bestBagIdx]!;

      let lowEqIdx = -1;
      let lowEqScore = Infinity;
      for (let e = 0; e < eq.equipped.length; e++) {
        const it = eq.equipped[e];
        if (!it) {
          lowEqIdx = e;
          lowEqScore = -1;
          break;
        }
        const sc = getEquipPowerScore(it);
        if (sc < lowEqScore) {
          lowEqScore = sc;
          lowEqIdx = e;
        }
      }
      if (lowEqIdx === -1) break;
      const lowEqItem = eq.equipped[lowEqIdx];
      if (lowEqItem && bestBagItem.tierIndex <= lowEqItem.tierIndex) break;

      eq.equipped[lowEqIdx] = bestBagItem;
      eq.bag[bestBagIdx] = lowEqItem;
      swapped++;
    }
    return swapped;
  }

  public hasBetterEquipInBag(): boolean {
    const eq = this.state.equipment;
    let maxBagTier = -1;
    for (let i = 0; i < eq.bag.length; i++) {
      const it = eq.bag[i];
      if (it && it.tierIndex > maxBagTier) maxBagTier = it.tierIndex;
    }
    if (maxBagTier < 0) return false;

    let minEquipTier = Infinity;
    for (let i = 0; i < eq.equipped.length; i++) {
      const it = eq.equipped[i];
      if (!it) return true; // Empty equipped slot while bag has item!
      if (it.tierIndex < minEquipTier) minEquipTier = it.tierIndex;
    }
    return maxBagTier > minEquipTier;
  }

  /** One-Tap ✨ 一键穿最强: equips top 6 highest-tier/score items from Equipped + Bag (never touches Reserve!) */
  public equipBestLoadout(): boolean {
    sfx.unlock();
    const eq = this.state.equipment;
    const pool: EquipmentInstance[] = [];
    for (let i = 0; i < eq.equipped.length; i++) {
      if (eq.equipped[i]) pool.push(eq.equipped[i]!);
    }
    for (let i = 0; i < eq.bag.length; i++) {
      if (eq.bag[i]) pool.push(eq.bag[i]!);
    }
    if (pool.length === 0) {
      sfx.playError();
      this.showToast('当前暂无可穿戴的装备，先抽几个装备箱吧！');
      this.notify();
      return false;
    }

    pool.sort((a, b) => getEquipPowerScore(b) - getEquipPowerScore(a));
    for (let i = 0; i < 6; i++) {
      eq.equipped[i] = pool[i] ?? null;
    }
    for (let i = 0; i < 24; i++) {
      eq.bag[i] = pool[6 + i] ?? null;
    }
    eq.selectedItem = null;

    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.spawnShockwave(this.state.thief.x, this.state.thief.y, 92, '#fde047');
    const topTier = EQUIP_TIERS[eq.equipped[0]!.tierIndex].code;
    this.showToast(`✨ 一键穿最强完成！已装备最强 ${Math.min(6, pool.length)} 件神装（最高 [${topTier}]）！`);
    this.notify();
    return true;
  }

  public buyEquipBox(boxTier: 'N' | 'R' | 'Y'): boolean {
    sfx.unlock();
    const { state, derived } = this;
    if (boxTier === 'Y' && !this.isYBoxUnlocked()) {
      sfx.playError();
      this.showToast('Y级装备箱需 N25+ / 小偷15阶 / 无尽模式 解锁！');
      this.notify();
      return false;
    }
    const cost = this.getEquipBoxCost(boxTier);
    const baseTierIndex = boxTier === 'N' ? 0 : boxTier === 'R' ? 1 : 7;
    const hasLuckyPerk = this.hasBossPerk('lucky_chest');

    let bought = 0;
    let autoEquippedCount = 0;
    let critJumpCount = 0;
    let bestCritItem: EquipmentInstance | null = null;
    let lastItem: EquipmentInstance | null = null;

    for (let i = 0; i < state.bulkMode; i++) {
      if (state.gold < cost) break;
      const hasSpace =
        state.equipment.equipped.some((s) => s === null) ||
        state.equipment.bag.some((s) => s === null);
      if (!hasSpace) break;

      state.gold -= cost;
      const def = EQUIP_DEFS[Math.floor(Math.random() * EQUIP_DEFS.length)];
      let rolledTier = baseTierIndex;
      if (boxTier !== 'Y' && Math.random() < derived.luckyBoxCritChance) {
        const doubleJumpChance = (hasLuckyPerk ? 0.35 : 0) + state.archiveHook.forgeDoubleJumpBonus;
        const jump = doubleJumpChance > 0 && Math.random() < doubleJumpChance ? 2 : 1;
        rolledTier = Math.min(9, baseTierIndex + jump);
        critJumpCount++;
      }

      const inst = this.createEquip(def.kind, rolledTier);
      const placed = this.receiveNewEquip(inst);
      if (placed === 'equipped') autoEquippedCount++;
      if (rolledTier > baseTierIndex && (!bestCritItem || rolledTier > bestCritItem.tierIndex)) {
        bestCritItem = inst;
      }
      lastItem = inst;
      bought++;
    }

    if (bought > 0 && lastItem) {
      if (critJumpCount > 0 && bestCritItem) {
        const cDef = EQUIP_DEFS.find((d) => d.kind === bestCritItem!.kind)!;
        const cTier = EQUIP_TIERS[bestCritItem.tierIndex];
        sfx.playEvolution();
        this.triggerHaptic('medium');
        this.spawnShockwave(state.thief.x, state.thief.y, 118, cTier.border);
        this.spawnCoinSparks(state.thief.x, state.thief.y - 12, 14);
        this.spawnFloatingText(
          state.thief.x,
          state.thief.y - 54,
          `✨ 欧皇暴击！开出 [${cTier.code}] ${cDef.name}！`,
          cTier.color,
          1.22,
          true,
          false
        );
        this.showToast(
          `✨ 欧皇暴击！直接开出 [${cTier.code}] ${cDef.name}${
            autoEquippedCount > 0 ? '（已自动穿戴！）' : '！'
          }`
        );
      } else {
        sfx.playUpgrade();
        const def = EQUIP_DEFS.find((d) => d.kind === lastItem!.kind)!;
        const tCode = EQUIP_TIERS[lastItem.tierIndex].code;
        this.showToast(
          bought > 1
            ? `批量购得 ${bought} 件 [${boxTier}] 装备${autoEquippedCount > 0 ? `（${autoEquippedCount}件已自动穿戴！）` : '！'}`
            : `购得 [${tCode}] ${def.name}（${autoEquippedCount > 0 ? '已自动穿戴生效!' : '已入黄砖区'}）`
        );
      }
      if (state.settings.autoMergeEquip) {
        this.mergeAllEquip(true);
        if (this.autoUpgradeEquippedFromBag() > 0) {
          this.sortEquipBag(true);
        }
      }
      this.notify();
      return true;
    }

    sfx.playError();
    const hasSpace =
      state.equipment.equipped.some((s) => s === null) ||
      state.equipment.bag.some((s) => s === null);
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

  /** 1-Tap Smart Cross-Merge (Hotkey G): checks Equipped + Bag same-kind 3-in-1 FIRST (upgrading equipped in place!), then Bag 3-in-1 (up to Z+) */
  public mergeAllEquip(silent = false): number {
    if (!silent) sfx.unlock();
    const eq = this.state.equipment;
    let totalMerges = 0;
    let inPlaceUpgrades = 0;
    let highestCreatedTier = -1;

    let mergedInPass = true;
    while (mergedInPass) {
      mergedInPass = false;

      // Pass A: Smart Cross-Merge (Equipped + Bag of the SAME kind & tierIndex -> upgrade equipped in place!)
      for (let tier = 0; tier <= 8 && !mergedInPass; tier++) {
        const byKind = new Map<EquipKind, { eqIdx: number[]; bagIdx: number[] }>();
        for (let i = 0; i < eq.equipped.length; i++) {
          const it = eq.equipped[i];
          if (it && it.tierIndex === tier) {
            const entry = byKind.get(it.kind) ?? { eqIdx: [], bagIdx: [] };
            entry.eqIdx.push(i);
            byKind.set(it.kind, entry);
          }
        }
        for (let i = 0; i < eq.bag.length; i++) {
          const it = eq.bag[i];
          if (it && it.tierIndex === tier) {
            const entry = byKind.get(it.kind) ?? { eqIdx: [], bagIdx: [] };
            entry.bagIdx.push(i);
            byKind.set(it.kind, entry);
          }
        }

        for (const [kind, group] of byKind.entries()) {
          if (group.eqIdx.length >= 1 && group.eqIdx.length + group.bagIdx.length >= 3) {
            const targetEqSlot = group.eqIdx[0];
            const carriedStar = Math.max(
              eq.equipped[targetEqSlot]?.starLevel ?? 0,
              ...group.bagIdx.slice(0, 2).map((idx) => eq.bag[idx]?.starLevel ?? 0)
            );
            // Consume 2 other copies, preferring bag copies first so equipped slots stay full!
            let needConsume = 2;
            for (const bIdx of group.bagIdx) {
              if (needConsume <= 0) break;
              eq.bag[bIdx] = null;
              needConsume--;
            }
            for (let k = 1; k < group.eqIdx.length && needConsume > 0; k++) {
              eq.equipped[group.eqIdx[k]] = null;
              needConsume--;
            }
            const upgraded = this.createEquip(kind, tier + 1);
            if (carriedStar > 0) upgraded.starLevel = carriedStar;
            eq.equipped[targetEqSlot] = upgraded;
            totalMerges++;
            inPlaceUpgrades++;
            highestCreatedTier = Math.max(highestCreatedTier, tier + 1);
            mergedInPass = true;
            break;
          }
        }
      }
      if (mergedInPass) continue;

      // Pass B1: Same-Kind 3-in-1 inside Bag (preserves exact kind!)
      for (let tier = 0; tier <= 8 && !mergedInPass; tier++) {
        const bagByKind = new Map<EquipKind, number[]>();
        for (let i = 0; i < 24; i++) {
          const it = eq.bag[i];
          if (it && it.tierIndex === tier) {
            const arr = bagByKind.get(it.kind) ?? [];
            arr.push(i);
            bagByKind.set(it.kind, arr);
          }
        }
        for (const [kind, indices] of bagByKind.entries()) {
          if (indices.length >= 3) {
            const take = indices.slice(0, 3);
            for (const idx of take) eq.bag[idx] = null;
            eq.bag[take[0]] = this.createEquip(kind, tier + 1);
            totalMerges++;
            highestCreatedTier = Math.max(highestCreatedTier, tier + 1);
            mergedInPass = true;
            break;
          }
        }
      }
      if (mergedInPass) continue;

      // Pass B2: Classic 3-in-1 Any-Kind Same-Tier inside Bag (up to Z+)
      for (let tier = 0; tier <= 8; tier++) {
        const indices: number[] = [];
        for (let i = 0; i < 24; i++) {
          const it = eq.bag[i];
          if (it && it.tierIndex === tier) indices.push(i);
        }
        if (indices.length >= 3) {
          const take = indices.slice(0, 3);
          const kinds = take.map((idx) => eq.bag[idx]!.kind);
          for (const idx of take) eq.bag[idx] = null;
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

    // Auto-fill any empty equipped slots, and when autoMergeEquip is ON, auto-swap higher-tier bag gear into worn slots!
    const autoFilled = this.state.settings.autoMergeEquip
      ? this.autoUpgradeEquippedFromBag()
      : this.fillEmptyEquippedFromBag();

    if (totalMerges > 0 || autoFilled > 0) {
      this.sortEquipBag(true);
      if (!silent) {
        sfx.playEvolution();
        this.triggerHaptic(highestCreatedTier >= 3 ? 'heavy' : 'light');
      }
      if (highestCreatedTier >= 3) {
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
      if (totalMerges > 0) {
        this.showToast(
          `⚒ 智能合成 ${totalMerges} 次${inPlaceUpgrades > 0 ? `（含${inPlaceUpgrades}件已穿戴原地升阶！）` : '！'}最高 [${EQUIP_TIERS[highestCreatedTier].code}]`
        );
      } else if (autoFilled > 0) {
        this.showToast(`✨ 已自动填满 ${autoFilled} 个空装备槽！`);
      }
      this.notify();
    } else if (!silent) {
      sfx.playError();
      this.showToast('当前暂无可3合1的同阶装备（Z+需点圣突破）');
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

  /** Wave 41+ Unbounded Sink 2: ⚒️ 装备星级神铸 (0 -> 99★, +30% all stats per star!) */
  public canStarForgeItem(item: EquipmentInstance | null): boolean {
    if (!item) return false;
    if ((item.starLevel ?? 0) >= MAX_EQUIP_STAR) return false;
    return this.state.wave >= 41 || this.state.abyss.active || item.tierIndex >= 3;
  }

  public starForgeSelectedEquip(): boolean {
    sfx.unlock();
    const sel = this.state.equipment.selectedItem;
    const item = this.getSelectedEquip();
    if (!sel || !item) {
      sfx.playError();
      this.showToast('请先选中一件已穿戴或 SSR+ 装备进行神铸升星！');
      this.notify();
      return false;
    }
    return this.starForgeEquip(sel.zone, sel.index);
  }

  public starForgeEquip(zone: 'equipped' | 'reserve' | 'bag', index: number): boolean {
    sfx.unlock();
    const { state } = this;
    const list =
      zone === 'equipped'
        ? state.equipment.equipped
        : zone === 'reserve'
        ? state.equipment.reserve
        : state.equipment.bag;
    const item = list[index];
    if (!item) return false;
    if (!this.canStarForgeItem(item)) {
      sfx.playError();
      this.showToast(
        (item.starLevel ?? 0) >= MAX_EQUIP_STAR
          ? `该装备已神铸至满星 ★${MAX_EQUIP_STAR}！`
          : '神铸升星需装备达到 SSR+ 品阶或进入第 41 波无穷深渊！'
      );
      this.notify();
      return false;
    }

    let forged = 0;
    for (let i = 0; i < state.bulkMode; i++) {
      if ((item.starLevel ?? 0) >= MAX_EQUIP_STAR) break;
      const cost = getEquipStarForgeCost(item);
      if (state.gold < cost) break;
      state.gold -= cost;
      item.starLevel = (item.starLevel ?? 0) + 1;
      forged++;
    }

    if (forged > 0) {
      const def = EQUIP_DEFS.find((d) => d.kind === item.kind);
      const stars = item.starLevel ?? 0;
      sfx.playEvolution();
      this.triggerHaptic('medium');
      this.spawnShockwave(state.thief.x, state.thief.y, 118, '#fde047');
      this.spawnCoinSparks(state.thief.x, state.thief.y - 10, 14);
      this.spawnFloatingText(
        state.thief.x,
        state.thief.y - 60,
        `★${stars} 神铸成功！属性 +${stars * 30}%`,
        '#fef08a',
        1.24,
        true,
        false
      );
      this.showToast(
        `⚒️ 神铸升星成功！[${EQUIP_TIERS[item.tierIndex].code}]${def?.name ?? ''} 晋升 ★${stars}（全属性 +${stars * 30}% · +${forged * 3500}深渊分）`
      );
      this.notify();
      return true;
    }

    const nextCost = getEquipStarForgeCost(item);
    sfx.playError();
    this.showToast(`金币不足（神铸 ★${(item.starLevel ?? 0) + 1} 需 ${formatNumber(nextCost)} 金币）`);
    this.notify();
    return false;
  }

  /** Sole Authorized Entry (Option 2): ONLY enterable after clearing Wave 40 Final Boss in this run! */
  public enterInfiniteAbyssFromPlaza(): boolean {
    sfx.unlock();
    const { state } = this;
    if ((state.phase !== 'plaza' && state.phase !== 'victory') || state.wave < TOTAL_WAVES) {
      this.showToast('🌌 需先在当前对局击败第 40 波终极魔王，方可踏入无穷深渊！');
      return false;
    }
    // Clear any leftover plaza phantom beasts cleanly
    for (const e of this.enemies) {
      if (e.active && e.kind === 'phantom_beast') e.active = false;
    }
    state.mode = 'endless';
    state.maxWaves = Infinity;
    state.phase = 'playing';
    state.abyss.active = true;
    state.abyss.cashedOut = false;
    state.abyss.altarModalOpen = false;
    state.abyss.lastAltarWave = Math.max(40, state.wave);
    state.abyss.waveAge = 0;
    state.abyss.waveEnraged = false;
    state.abyss.collapseActive = false;
    state.abyss.collapseLevel = 0;
    state.abyss.doomReaperSpawnedWave = 0;
    state.abyss.doomReaperActive = false;
    state.abyss.tenacityPct = 0;
    state.abyss.terminationReason = null;
    state.wave = Math.max(40, state.wave);
    state.baseHp = Math.max(state.baseHp, state.maxBaseHp);
    state.matchRecorded = false;

    sfx.playBossHorn();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(7.0, 0.35);
    this.spawnLightPillar(state.thief.x, state.thief.y, 110, '#a855f7', 'saint');
    this.spawnShockwave(state.thief.x, state.thief.y, 180, '#fde047');
    this.showToast('🌌 踏入【无穷深渊 · 第41波→∞】！保留全部满阶神装与天书，冲击排名榜！');
    this.startNextWave();
    return true;
  }

  /** Every-10-Wave Blood-Pact Altar Choice 1: 🏆 见好就收 · 荣耀结算上榜 */
  public cashOutAbyss(): { score: number; crystals: number; normalTickets: number; redTickets: number } {
    sfx.unlock();
    const { state } = this;
    state.abyss.altarModalOpen = false;
    state.abyss.cashedOut = true;
    const finalScore = computeLiveInfiniteScore(state, this.derived.totalEquipStars);
    state.infiniteScore = finalScore;
    const bloodMult = Math.pow(BLOOD_PACT_STEP, state.abyss.bloodPactStacks);
    const totalCrystals = Math.round(
      state.abyss.bankedCrystals + state.abyss.unbankedCrystals * bloodMult
    );
    const extraWaves = Math.max(10, state.wave - 40);
    const redTickets = Math.max(1, Math.floor(extraWaves / 10));
    const normalTickets = 5 + Math.floor(extraWaves / 5);

    metaStore.awardAbyssRewards({
      crystals: totalCrystals,
      score: finalScore,
      maxWave: state.wave,
      normalTickets,
      redTickets,
    });
    if (!state.matchRecorded) {
      state.matchRecorded = true;
      metaStore.recordMatchCompleted(state.difficulty, state.activeTrials, true, state.wave);
    }
    state.abyss.autoSubmitPending = true;
    state.phase = 'victory';

    sfx.playBossVictory();
    this.triggerHaptic('success');
    this.showToast(
      `🏆 荣耀结算成功！深渊总分 ${formatNumber(finalScore)} · 获得 ${totalCrystals} 深渊魔晶 + 红券×${redTickets} + 普券×${normalTickets}！`
    );
    this.notify();
    return { score: finalScore, crystals: totalCrystals, normalTickets, redTickets };
  }

  /** Every-10-Wave Blood-Pact Altar Choice 2: 🔥 签下深渊血契 · 再冲10层 (×1.6^stacks!) */
  public signBloodPact(): number {
    sfx.unlock();
    const { state } = this;
    const curScore = computeLiveInfiniteScore(state, this.derived.totalEquipStars);
    const curRaw = computeRawPerformanceScore(state, this.derived.totalEquipStars);
    const prevBloodMult = Math.pow(BLOOD_PACT_STEP, state.abyss.bloodPactStacks);

    // Safely bank the previous 10-wave floor score & Abyssal Crystals!
    state.abyss.bankedFloorScore = curScore;
    state.abyss.unbankedRawScore = curRaw;
    state.abyss.bankedCrystals += Math.round(state.abyss.unbankedCrystals * prevBloodMult);
    state.abyss.unbankedCrystals = 0;
    state.abyss.bloodPactStacks++;
    state.abyss.altarModalOpen = false;
    state.baseHp = Math.min(state.maxBaseHp, state.baseHp + 4);

    const newMult = Math.pow(BLOOD_PACT_STEP, state.abyss.bloodPactStacks);
    sfx.playBossHorn();
    this.triggerHaptic('heavy');
    this.triggerScreenShake(7.5, 0.38);
    this.spawnLightPillar(state.thief.x, state.thief.y, 115, '#f43f5e', 'saint');
    this.spawnShockwave(state.thief.x, state.thief.y, 185, '#ef4444');
    this.spawnFloatingText(
      state.thief.x,
      state.thief.y - 74,
      `🔥 深渊血契 第${state.abyss.bloodPactStacks}重 (×${newMult.toFixed(2)}分)!`,
      '#fda4af',
      1.35,
      true,
      false
    );
    this.showToast(
      `🔥 签下深渊血契 第${state.abyss.bloodPactStacks}重！已锁定底分 ${formatNumber(curScore)}，后续积分与魔晶倍率 ×${newMult.toFixed(2)}！`
    );
    this.startNextWave();
    return state.abyss.bloodPactStacks;
  }

  public getLeaderboardSubmitPayload(playerName: string): LeaderboardSubmitPayload {
    const { state, derived } = this;
    const heroDef = getHeroDef(state.heroId);
    const formName = getHeroFormName(state.heroId, state.thief.evoLevel);
    const heroForm =
      state.thief.godhoodLevel > 0
        ? `[${heroDef.shortClass}] 神格${state.thief.godhoodLevel}重·${formName}`
        : `[${heroDef.shortClass}] ${state.thief.evoLevel}阶·${formName}`;
    const synNames = state.roguelike.bossPerks
      .map((id) => BOSS_PERK_POOL.find((p) => p.id === id)?.name ?? id)
      .slice(0, 6)
      .join(',');
    return {
      player_name: playerName.trim().slice(0, 24) || '暗影窃贼',
      score: Math.max(1, Math.round(state.infiniteScore)),
      max_wave: Math.max(1, state.wave),
      difficulty: state.difficulty,
      godhood_level: state.thief.godhoodLevel,
      equip_stars: derived.totalEquipStars,
      blood_pacts: state.abyss.bloodPactStacks,
      hero_form: heroForm,
      synergies: synNames,
    };
  }

  public recordLeaderboardSubmitted(rank: number, score: number) {
    this.state.abyss.lastSubmittedRank = rank;
    this.state.abyss.lastSubmittedScore = score;
    this.state.abyss.autoSubmitPending = false;
    this.notify();
  }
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

  public pickBossPerk(id: BossPerkId): boolean {
    sfx.unlock();
    const rl = this.state.roguelike;
    if (rl.bossDraftQueue.length === 0) return false;
    const def = BOSS_PERK_POOL.find((p) => p.id === id);
    if (!def) return false;

    rl.bossDraftQueue.shift();
    if (!rl.bossPerks.includes(id)) {
      rl.bossPerks.push(id);
    }
    rl.bossDraftModalOpen = rl.bossDraftQueue.length > 0;

    // Immediate live perk adjustments (e.g. aegis_wrath trims current Gate Aegis CD right away!)
    if (id === 'aegis_wrath') {
      const baseMaxCd = Math.max(25, GATE_AEGIS_BASE_CD - (this.state.gateAegis.level - 1) * 5);
      this.state.gateAegis.maxCooldown = Math.max(14, Math.round(baseMaxCd * 0.65));
      this.state.gateAegis.cooldown = Math.min(this.state.gateAegis.cooldown, this.state.gateAegis.maxCooldown);
    }

    sfx.playBossVictory();
    this.triggerHaptic('heavy');
    this.spawnLightPillar(this.state.thief.x, this.state.thief.y, 88, def.borderColor, 'saint');
    this.spawnShockwave(this.state.thief.x, this.state.thief.y, 150, def.borderColor);
    this.spawnCoinSparks(this.state.thief.x, this.state.thief.y - 12, 18);
    this.spawnFloatingText(
      this.state.thief.x,
      this.state.thief.y - 62,
      `✨ 神赐觉醒：${def.emoji} ${def.name}！`,
      def.color,
      1.3,
      true,
      false
    );
    this.showToast(`✨ 流派神赐觉醒：【${def.emoji} ${def.name}】已生效！`);
    this.notify();
    return true;
  }

  public minimizeBossDraftModal() {
    this.state.roguelike.bossDraftModalOpen = false;
    this.notify();
  }

  public openBossDraftModal() {
    if (this.state.roguelike.bossDraftQueue.length > 0) {
      this.state.roguelike.bossDraftModalOpen = true;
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
    const hasSpace =
      state.equipment.equipped.some((s) => s === null) ||
      state.equipment.bag.some((s) => s === null);
    if (!hasSpace) {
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
    const placed = this.receiveNewEquip(inst);
    rl.lastLeapDrawItem = inst;

    sfx.playEvolution();
    this.triggerHaptic('medium');
    this.showToast(
      `🎲 四合一跃迁抽中 [${EQUIP_TIERS[tierIndex].code}] ${def.name}${placed === 'equipped' ? '（已自动穿戴！）' : '！'}`
    );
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

    const beastSpeciesMap: Record<PhantomBeastId, MonsterSpecies> = {
      boar_king: 'mammoth',
      earth_ogre: 'golem',
      shadow_hydra: 'assassin',
      ice_overlord: 'necromancer',
      frost_mammoth: 'mammoth',
    };

    this.allocEnemy({
      kind: 'phantom_beast',
      sprite: def.sprite,
      species: beastSpeciesMap[beastId] ?? 'mammoth',
      themeColor: '#38bdf8',
      accentColor: '#fef08a',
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
    if (key === 'bgmMuted') sfx.setBgmMuted(Boolean(val));
    this.state.settings[key] = val;
    if (key === 'autoMergeEquip' && val) {
      this.mergeAllEquip(true);
      if (this.autoUpgradeEquippedFromBag() > 0) {
        this.sortEquipBag(true);
      }
    }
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
    // Enforce Option 2: Infinite Abyss is ONLY enterable after defeating Wave 40 in that run!
    const normalizedCfg: RunConfig = {
      ...cfg,
      mode: cfg.mode === 'casual' ? 'casual' : 'main',
    };
    this.state = this.createInitialState(normalizedCfg);
    this.state.settings = prevSettings;
    this.derived = computeDerivedStats(this.state);
    const modeName =
      normalizedCfg.mode === 'casual'
        ? '休闲挂机模式'
        : `主线 N${normalizedCfg.difficulty}×T${normalizedCfg.tierMult}${
            normalizedCfg.activeTrials.length > 0 ? ` · ${normalizedCfg.activeTrials.length}试炼` : ''
          }`;
    this.showToast(`新对局开启 · ${modeName}（通关第40波可直入无穷深渊！）`);
    this.notify();
  }

  public restart(difficulty = this.state.difficulty) {
    this.startNewRun({
      mode: this.state.mode === 'casual' ? 'casual' : 'main',
      difficulty,
      tierMult: this.state.tierMult,
      activeTrials: this.state.activeTrials,
    });
  }
}
