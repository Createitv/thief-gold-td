export type GamePhase = 'countdown' | 'playing' | 'victory' | 'defeat';

export type BottomTab = 'thief' | 'challenge' | 'attr' | 'resource' | 'defense';

export type BulkBuyMode = 1 | 10;
export type GameSpeed = 1 | 2 | 3;

export type EnemyKind =
  | 'creep'
  | 'stage_boss'
  | 'final_boss'
  | 'challenge_gold'
  | 'challenge_wood'
  | 'challenge_kill'
  | 'challenge_pop'
  | 'elite_ogre'
  | 'elite_warlock'
  | 'elite_dreadlord'
  | 'elite_ghoul'
  | 'gold_pig';

export type SpriteKey =
  | 'thief_base'
  | 'thief_evolved'
  | 'gold_pig'
  | 'gold_mine'
  | 'arrow_tower'
  | 'boss_demon'
  | 'creep_gnoll'
  | 'beast_mammoth';

export type AffixType =
  | 'gold_pct'
  | 'wood_pct'
  | 'kill_pct'
  | 'gold_per_sec'
  | 'stat_per_kill'
  | 'stat_per_sec'
  | 'wave_dmg_pct';

export interface RolledAffix {
  id: string;
  source: 'agi' | 'int';
  level: 1 | 2;
  type: AffixType;
  label: string;
  value: number;
  statTarget?: 'agi' | 'int';
}

export interface ThiefState {
  x: number;
  y: number;
  facing: 1 | -1;
  evoLevel: number; // 0..51
  baseStr: number;
  baseAgi: number;
  baseInt: number;
  attackCooldown: number;
  blinkPauseTimer: number; // 0.15s attack pause after blink
  attackAnimTimer: number; // squash & stretch timer
  stompCooldown: number; // 180s CD
  agiGambleLevel: 0 | 1 | 2;
  intGambleLevel: 0 | 1 | 2;
  affixes: RolledAffix[];
  totalGoldStolen: number;
  totalHits: number;
}

export interface Enemy {
  id: number;
  active: boolean;
  kind: EnemyKind;
  sprite: SpriteKey;
  name: string;
  x: number;
  y: number;
  waypointIndex: number;
  hp: number;
  maxHp: number;
  armor: number;
  baseSpeed: number;
  radius: number;
  scale: number;
  invulnerable: boolean;
  lifetime: number; // >0 for gold pig (30s)
  maxLifetime: number;
  leakDamage: number; // 1 normal, 10 stage boss, 32 final boss, 0 challenge/pig
  hitFlashTimer: number; // 40ms white hit flash
  squashTimer: number;
  slowTimer: number;
  slowFactor: number; // 0.45 when slowed by frost aura
  stunTimer: number;
  rewardGold: number;
  rewardWood: number;
  rewardKills: number;
  rewardKillsIgnoreEff: boolean;
  rewardPop: number;
  rewardCrystals: number;
  rewardStatType?: 'str' | 'agi' | 'int' | 'all';
  rewardStatAmount?: number;
  isChallenge: boolean;
  goldStealMult: number; // 1 normal, 30 gold_pig
}

export type ProjectileKind = 'dagger' | 'agi_wave' | 'int_wave' | 'tower_arrow' | 'storm_bolt';

export interface Projectile {
  active: boolean;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  targetId: number | null; // -1 for gold mine, >0 for enemy, null for directional wave
  damage: number;
  isCrit: boolean;
  ignoresArmor: boolean;
  speed: number;
  life: number;
  maxLife: number;
  hitIds: number[];
  stunDuration: number;
  color: string;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
  isGold: boolean;
}

export interface FlyingCoin {
  active: boolean;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  t: number;
  duration: number;
  spinOffset: number;
  size: number;
  isJackpot: boolean;
}

export interface SlashArc {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Afterimage {
  active: boolean;
  x: number;
  y: number;
  facing: 1 | -1;
  sprite: SpriteKey;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface GoldMineState {
  level: number; // 1..5
  x: number;
  y: number;
  radius: number;
  hitFlashTimer: number;
}

export interface GuardTowerState {
  id: 1 | 2;
  name: string;
  x: number;
  y: number;
  range: number;
  hasFrostAura: boolean;
  hasStormBolt: boolean;
  attackCooldown: number;
  stormBoltCooldown: number;
  pulseTimer: number;
}

export type ChallengeKey =
  | 'gold'
  | 'wood'
  | 'kill'
  | 'pop'
  | 'ogre'
  | 'warlock'
  | 'dreadlord'
  | 'ghoul';

export interface ChallengeSystemState {
  cooldowns: Record<ChallengeKey, number>;
  clears: Record<ChallengeKey, number>;
  pigCharges: number; // 0..3
  pigRechargeTimer: number; // counts down from 240s
  autoChallenge1: boolean;
  autoChallenge2: boolean;
}

export type AttackTechTier = 'basic' | 'advanced' | 'super' | 'divine';
export type GrowthStatKey = 'secStr' | 'secAgi' | 'secInt' | 'killStr' | 'killAgi' | 'killInt';

export interface AttrTechState {
  basicAtk: number;
  advancedAtk: number;
  superAtk: number;
  divineAtk: number;
  attackSpeed: number; // max 30
  attackRange: number; // max 40
  multishot: number; // max 10
  secStr: number;
  secAgi: number;
  secInt: number;
  killStr: number;
  killAgi: number;
  killInt: number;
}

export type ResTechKey =
  | 'woodPerSec'
  | 'killEfficiency'
  | 'fixedGoldSteal'
  | 'goldBonus'
  | 'physCrit'
  | 'magicCrit';

export interface ResTechState {
  woodPerSec: number;
  killEfficiency: number;
  fixedGoldSteal: number;
  goldBonus: number;
  physCrit: number; // max 15 (30%)
  magicCrit: number; // max 15 (30%)
}

export interface HighShopState {
  woodPerSecLv: number; // +0.2 wood/s, 5w gold + 1 pop
  killPerSecLv: number; // +0.1 kill/s, 5w gold + 5 pop
}

// ============================================================
// Stage 2 Clean Extension Hooks (Modules 7, 9, 10, 11, 12)
// ============================================================
export interface AmpTechHookState {
  physDmgPct: number;
  physCritDmgPct: number;
  agiWaveDmgPct: number;
  magicDmgPct: number;
  magicCritDmgPct: number;
  intWaveDmgPct: number;
  basicAtkDmgPct: number;
}

export interface TianShuSlotHook {
  slotIndex: number;
  skillId: string | null;
  level: number;
}

export interface EquipmentHookState {
  equippedIds: (string | null)[]; // 6 slots
  bagGridIds: (string | null)[]; // 24 slots (6x4 yellow tile zone)
  devouredIds: string[]; // up to 9
  autoSortTimer: number;
}

export interface RoguelikeHookState {
  talentId: string | null;
  goldBuffMult: number;
  goldBuffTimer: number;
  treasureRerolls: number;
}

export interface ArchiveHookState {
  gloryPoints: number;
  bonusAllStatPct: number;
  bonusAtkPct: number;
  bonusBaseAtk: number;
  bonusWoodPerHit: number;
}

export interface SettingsState {
  muted: boolean;
  autoEvolve: boolean;
  showRangeRing: boolean;
}

export interface DerivedStats {
  whiteAtk: number;
  totalStr: number;
  totalAgi: number;
  totalInt: number;
  totalAtk: number; // whiteAtk + totalStr
  attacksPerSec: number;
  attackRange: number;
  multishotTargets: number; // 3 + multishotTech
  baseFixedSteal: number;
  evoStealMult: number;
  goldBonusPct: number;
  woodBonusPct: number;
  killEfficiencyPct: number;
  physCritChance: number;
  magicCritChance: number;
  physCritMult: number;
  magicCritMult: number;
  agiWaveDamage: number;
  intWaveDamage: number;
  passiveGoldPerSec: number;
  passiveWoodPerSec: number;
  passiveKillsPerSec: number;
  secStrRate: number;
  secAgiRate: number;
  secIntRate: number;
  killStrGain: number;
  killAgiGain: number;
  killIntGain: number;
  woodPerHit: number;
  goldStealCreep: number;
  goldStealMine: number;
  goldStealPig: number;
  mineMult: number;
  combatPower: number;
  inGoldenSpot: boolean;
}

export interface ActivePigSummary {
  active: boolean;
  remaining: number;
  maxLifetime: number;
}

export interface GameState {
  phase: GamePhase;
  difficulty: number; // N1 .. N41
  elapsedTime: number;
  countdownTimer: number; // 15s pre-game
  wave: number; // 0 during countdown, 1..40
  maxWaves: number;
  waveTimer: number; // time until next wave
  waveCreepsRemaining: number;
  waveSpawnTimer: number;
  baseHp: number;
  maxBaseHp: number;
  speed: GameSpeed;
  bulkMode: BulkBuyMode;

  // 5 Currencies
  gold: number;
  wood: number;
  kills: number;
  killsFrac: number; // accumulates fractional passive kills
  pop: number; // available population
  popTotalEarned: number; // max 60
  maxPop: number;
  crystals: number;

  // Entities & Modules
  thief: ThiefState;
  mine: GoldMineState;
  towers: [GuardTowerState, GuardTowerState];
  challenges: ChallengeSystemState;
  attrTech: AttrTechState;
  resTech: ResTechState;
  highShop: HighShopState;
  settings: SettingsState;

  // Stage 2 Extension Hooks
  ampTech: AmpTechHookState;
  tianshuSlots: TianShuSlotHook[];
  equipmentHook: EquipmentHookState;
  roguelikeHook: RoguelikeHookState;
  archiveHook: ArchiveHookState;

  // UI Feedback
  goldHudPulse: number; // triggers HUD 1.0 -> 1.22 -> 1.0 pulse
  bossWarningText: string | null;
  bossWarningTimer: number;
  toastText: string | null;
  toastTimer: number;
  selectedWorldEntity: 'mine' | 'tower1' | 'tower2' | null;
  activePig: ActivePigSummary;
  enemiesAlive: number;
  totalKillsCount: number;
  bossesLeaked: number;
}
