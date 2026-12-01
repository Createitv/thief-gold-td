import type { AttackTechTier, ChallengeKey, ResTechKey, SpriteKey } from './types';

// Logical world coordinate system for the Battlefield Canvas (aspect ~ 4:3)
export const WORLD_WIDTH = 1000;
export const WORLD_HEIGHT = 720;

// U-shaped / S-switchback Dalaran stone corridor waypoints
// Top-left spawn -> right -> down -> left -> down -> right -> Base Exit Gate
export const ROAD_WIDTH = 66;

export const ROAD_WAYPOINTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 64, y: 112 },
  { x: 904, y: 112 },
  { x: 904, y: 274 },
  { x: 116, y: 274 },
  { x: 116, y: 586 },
  { x: 912, y: 586 },
];

// Base courtyard playable bounds (where Thief can Blink)
export const COURTYARD_BOUNDS = {
  minX: 175,
  maxX: 895,
  minY: 325,
  maxY: 530,
};

// Golden Standing Spot: right above the Gold Mine, within reach of BOTH middle/bottom road & Gold Mine
export const GOLDEN_SPOT = {
  x: 470,
  y: 356,
  radius: 34,
};

// Upgradable Gold Mine (Module 8)
export const GOLD_MINE_POS = {
  x: 470,
  y: 458,
  radius: 42,
};

export const GOLD_MINE_LEVELS: ReadonlyArray<{
  level: number;
  cost: number;
  stealRate: number; // 1.00 .. 1.50
  label: string;
}> = [
  { level: 1, cost: 0, stealRate: 1.0, label: '100%' },
  { level: 2, cost: 500_000, stealRate: 1.1, label: '110%' },
  { level: 3, cost: 2_000_000, stealRate: 1.2, label: '120%' },
  { level: 4, cost: 8_000_000, stealRate: 1.3, label: '130%' },
  { level: 5, cost: 30_000_000, stealRate: 1.5, label: '150%' },
];

// 2 Guard Arrow Towers (Module 8)
export const TOWER_CONFIG = [
  { id: 1 as const, name: '北翼箭塔', x: 248, y: 368, range: 235 },
  { id: 2 as const, name: '南翼箭塔', x: 668, y: 492, range: 235 },
];

export const TOWER_FROST_AURA_COST = 2_000_000; // 200万
export const TOWER_STORM_BOLT_COST = 2_000_000; // 200万
export const TOWER_FROST_SLOW = 0.45; // -45% move speed
export const TOWER_STORM_BOLT_CD = 6.0; // 6s CD
export const TOWER_STORM_BOLT_STUN = 2.5; // 2.5s stun

// Yellow Tile Equipment Prep Area (Stage 2 visual hook: 6x4 grid on right courtyard)
export const PREP_GRID_RECT = {
  x: 742,
  y: 348,
  cols: 6,
  rows: 4,
  cellSize: 22,
};

// Module 1: Waves & Base HP
export const INITIAL_BASE_HP = 32;
export const PRE_GAME_COUNTDOWN = 15; // seconds
export const TOTAL_WAVES = 40;
export const CREEPS_PER_WAVE = 40;
export const WAVE_DURATION = 42; // seconds between waves (40 waves ≈ 28-30 min at 1x)
export const CREEP_SPAWN_INTERVAL = 0.62; // 40 * 0.62 = 24.8s spawn window per wave

// Module 3: Thief Constants
export const THIEF_BASE_ATK = 45;
export const THIEF_BASE_ASPD = 1.25; // attacks/sec
export const THIEF_BASE_RANGE = 400; // +50 per Range Tech Lv (Lv.12 = 1000 range!)
export const THIEF_INNATE_MULTISHOT = 2; // 1 primary + 2 secondary = 3 targets
export const THIEF_BLINK_PAUSE = 0.15; // seconds
export const THIEF_STOMP_CD = 180; // seconds
export const THIEF_STOMP_STUN = 5.0; // seconds
export const THIEF_STOMP_RADIUS = 270;
export const THIEF_MAX_EVO = 51;
export const THIEF_BASE_STEAL = 18;
export const THIEF_ATK_STEAL_RATIO = 0.22; // Atk -> gold steal conversion
export const GAMBLE_COSTS: readonly [number, number] = [10_000_000, 45_000_000]; // 1000万 / 4500万

export interface EvoTitleTier {
  minLv: number;
  title: string;
  color: string;
  glow: string;
}

export const EVO_TITLES: ReadonlyArray<EvoTitleTier> = [
  { minLv: 51, title: '出神入化', color: '#fef08a', glow: '#f59e0b' },
  { minLv: 35, title: '傲视群雄', color: '#fed7aa', glow: '#ea580c' },
  { minLv: 20, title: '登峰造极', color: '#fde68a', glow: '#d97706' },
  { minLv: 10, title: '一代宗师', color: '#f5d0fe', glow: '#c026d3' },
  { minLv: 6, title: '炉火纯青', color: '#bae6fd', glow: '#0284c7' },
  { minLv: 3, title: '登堂入室', color: '#bbf7d0', glow: '#16a34a' },
  { minLv: 1, title: '初窥门径', color: '#e2e8f0', glow: '#64748b' },
  { minLv: 0, title: '初出茅庐', color: '#cbd5e1', glow: '#475569' },
];

export function getEvoTitle(evoLevel: number): EvoTitleTier {
  for (const tier of EVO_TITLES) {
    if (evoLevel >= tier.minLv) return tier;
  }
  return EVO_TITLES[EVO_TITLES.length - 1];
}

// Module 4: Challenges
export const GOLD_PIG_RECHARGE_TIME = 240; // seconds
export const GOLD_PIG_MAX_CHARGES = 3;
export const GOLD_PIG_DURATION = 30; // seconds invulnerable
export const GOLD_PIG_STEAL_MULT = 30; // 30x gold steal per hit

export interface ChallengeMeta {
  key: ChallengeKey;
  row: 1 | 2;
  name: string;
  shortDesc: string;
  cooldown: number;
  sprite: SpriteKey;
  hpMult: number;
  armorBase: number;
  crystalsBase: number;
}

export const CHALLENGE_META: Record<ChallengeKey, ChallengeMeta> = {
  gold: {
    key: 'gold',
    row: 1,
    name: '金币挑战',
    shortDesc: '+1万+金币',
    cooldown: 14,
    sprite: 'creep_gnoll',
    hpMult: 1.8,
    armorBase: 2,
    crystalsBase: 0,
  },
  wood: {
    key: 'wood',
    row: 1,
    name: '木材挑战',
    shortDesc: '+250木材',
    cooldown: 14,
    sprite: 'creep_gnoll',
    hpMult: 1.9,
    armorBase: 2,
    crystalsBase: 0,
  },
  kill: {
    key: 'kill',
    row: 1,
    name: '杀敌挑战',
    shortDesc: '+50固定杀敌',
    cooldown: 16,
    sprite: 'creep_gnoll',
    hpMult: 2.1,
    armorBase: 3,
    crystalsBase: 0,
  },
  pop: {
    key: 'pop',
    row: 1,
    name: '人口挑战',
    shortDesc: '+1人口(限60)',
    cooldown: 22,
    sprite: 'creep_gnoll',
    hpMult: 2.4,
    armorBase: 4,
    crystalsBase: 0,
  },
  ogre: {
    key: 'ogre',
    row: 2,
    name: '食人魔',
    shortDesc: '大额金木+力量',
    cooldown: 32,
    sprite: 'boss_demon',
    hpMult: 8.5,
    armorBase: 8,
    crystalsBase: 10,
  },
  warlock: {
    key: 'warlock',
    row: 2,
    name: '暗影术士',
    shortDesc: '大额金木+智力',
    cooldown: 36,
    sprite: 'boss_demon',
    hpMult: 14,
    armorBase: 12,
    crystalsBase: 18,
  },
  dreadlord: {
    key: 'dreadlord',
    row: 2,
    name: '恐惧魔王',
    shortDesc: '巨额金木+敏捷',
    cooldown: 42,
    sprite: 'boss_demon',
    hpMult: 24,
    armorBase: 18,
    crystalsBase: 28,
  },
  ghoul: {
    key: 'ghoul',
    row: 2,
    name: '狂暴食尸鬼',
    shortDesc: '极品金木+全三维',
    cooldown: 48,
    sprite: 'beast_mammoth',
    hpMult: 40,
    armorBase: 26,
    crystalsBase: 45,
  },
};

export const ROW1_CHALLENGES: ChallengeKey[] = ['gold', 'wood', 'kill', 'pop'];
export const ROW2_CHALLENGES: ChallengeKey[] = ['ogre', 'warlock', 'dreadlord', 'ghoul'];

// Module 5: Attribute Tech Constants
export interface AttackTechConfig {
  tier: AttackTechTier;
  stateKey: 'basicAtk' | 'advancedAtk' | 'superAtk' | 'divineAtk';
  name: string;
  gain: number;
  baseCost: number;
  stepCost: number;
  cliffLevel: number; // 31 (4x jump)
  iconKey: string;
  tip: string;
}

export const ATTACK_TECH_CONFIGS: ReadonlyArray<AttackTechConfig> = [
  {
    tier: 'basic',
    stateKey: 'basicAtk',
    name: '基础攻击',
    gain: 120,
    baseCost: 48_000,
    stepCost: 16_000,
    cliffLevel: 31,
    iconKey: 'sword_basic',
    tip: '前期过渡1~3级',
  },
  {
    tier: 'advanced',
    stateKey: 'advancedAtk',
    name: '进阶攻击',
    gain: 1_200,
    baseCost: 400_000,
    stepCost: 100_000,
    cliffLevel: 31,
    iconKey: 'sword_adv',
    tip: '开局高性价比主力',
  },
  {
    tier: 'super',
    stateKey: 'superAtk',
    name: '超级攻击',
    gain: 8_000,
    baseCost: 4_000_000,
    stepCost: 1_000_000,
    cliffLevel: 31,
    iconKey: 'sword_super',
    tip: '首只金猪后主力',
  },
  {
    tier: 'divine',
    stateKey: 'divineAtk',
    name: '神级攻击',
    gain: 16_000,
    baseCost: 20_000_000,
    stepCost: 5_000_000,
    cliffLevel: 31,
    iconKey: 'sword_divine',
    tip: '中后期白字核心',
  },
];

// Exact 30-level Attack Speed Cost Ladder (in gold):
// Lv.1=4w, Lv.2=12w, Lv.3=20w ... Lv.20=200w -> Lv.21 CLIFF = 800w/lv!
export const ATTACK_SPEED_COSTS: ReadonlyArray<number> = [
  40_000, // Lv.1
  120_000, // Lv.2
  200_000, // Lv.3
  280_000, // Lv.4
  360_000, // Lv.5
  440_000, // Lv.6
  520_000, // Lv.7
  600_000, // Lv.8
  680_000, // Lv.9
  760_000, // Lv.10
  880_000, // Lv.11
  1_000_000, // Lv.12
  1_120_000, // Lv.13
  1_240_000, // Lv.14
  1_360_000, // Lv.15
  1_480_000, // Lv.16
  1_600_000, // Lv.17
  1_720_000, // Lv.18
  1_860_000, // Lv.19
  2_000_000, // Lv.20
  // Lv.21~30 Price Cliff: 800万/级!
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
  8_000_000,
];

export const MAX_ASPD_LV = 30;
export const MAX_RANGE_LV = 40;
export const MAX_MULTISHOT_LV = 10;

// Module 6: Resource Tech (Kill-count currency)
export interface ResTechConfig {
  key: ResTechKey;
  name: string;
  effectText: string;
  baseCost: number;
  stepCost: number;
  maxLevel: number | null;
  iconKey: string;
}

export const RES_TECH_CONFIGS: ReadonlyArray<ResTechConfig> = [
  {
    key: 'woodPerSec',
    name: '每秒木材 (W)',
    effectText: '每秒木材 +5',
    baseCost: 300,
    stepCost: 200, // 300 -> 500 -> 700 -> 900
    maxLevel: null,
    iconKey: 'orb_verdant',
  },
  {
    key: 'killEfficiency',
    name: '杀敌效率',
    effectText: '跑道杀敌 +8%',
    baseCost: 50,
    stepCost: 50, // 50 -> 100 -> 150 -> 200 -> 250
    maxLevel: null,
    iconKey: 'gale_blade',
  },
  {
    key: 'fixedGoldSteal',
    name: '普攻固定偷金',
    effectText: '每次普攻 +50金',
    baseCost: 100,
    stepCost: 100, // 100 -> 200 -> 300
    maxLevel: null,
    iconKey: 'ring_str',
  },
  {
    key: 'goldBonus',
    name: '金币收益',
    effectText: '偷金倍率 +25%',
    baseCost: 200,
    stepCost: 100, // 200 -> 300 -> 400
    maxLevel: null,
    iconKey: 'orb_omni',
  },
  {
    key: 'physCrit',
    name: '物理暴击率',
    effectText: '物理暴击 +2% (上限30%)',
    baseCost: 150,
    stepCost: 100,
    maxLevel: 15,
    iconKey: 'crimson_gem',
  },
  {
    key: 'magicCrit',
    name: '法术暴击率',
    effectText: '法术暴击 +2% (上限30%)',
    baseCost: 150,
    stepCost: 100,
    maxLevel: 15,
    iconKey: 'arcane_wand',
  },
];

// Difficulty presets (N1 .. N41)
export interface DifficultyPreset {
  n: number;
  label: string;
  desc: string;
  hpMult: number;
  armorBonus: number;
  crystalUnlocked: boolean;
}

export const DIFFICULTY_PRESETS: ReadonlyArray<DifficultyPreset> = [
  { n: 1, label: 'N1 新手初探', desc: '零存档标准局，体验偷金与金猪节奏', hpMult: 1.0, armorBonus: 0, crystalUnlocked: false },
  { n: 3, label: 'N3 试炼进阶', desc: '怪物护甲提升，推荐发展敏捷/智力波', hpMult: 2.2, armorBonus: 6, crystalUnlocked: false },
  { n: 6, label: 'N6 天书初启', desc: '开放第2排精英掉落【天书水晶】', hpMult: 5.5, armorBonus: 14, crystalUnlocked: true },
  { n: 10, label: 'N10 暴击破甲', desc: '高护甲波次，物理/法术暴击关键', hpMult: 14, armorBonus: 26, crystalUnlocked: true },
  { n: 15, label: 'N15 宗师试炼', desc: '严苛生存与经济博弈，善用放跑BOSS', hpMult: 38, armorBonus: 44, crystalUnlocked: true },
  { n: 20, label: 'N20 暗黑深渊', desc: '超高护甲与血量，极限数值挑战', hpMult: 110, armorBonus: 68, crystalUnlocked: true },
];
