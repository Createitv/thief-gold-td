import type { AttackTechTier, ChallengeKey, CombatAuraId, ResTechKey, SpriteKey, TowerSpec } from './types';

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

export const BASELINE_PASSIVE_WOOD_PER_SEC = 3;

export const GOLD_MINE_LEVELS: ReadonlyArray<{
  level: number;
  cost: number;
  stealRate: number; // 1.00 .. 1.50
  woodPerSec: number; // passive wood/s from dual Gold-Wood Mine
  label: string;
}> = [
  { level: 1, cost: 0, stealRate: 1.0, woodPerSec: 3, label: '100%' },
  { level: 2, cost: 500_000, stealRate: 1.1, woodPerSec: 12, label: '110%' },
  { level: 3, cost: 2_000_000, stealRate: 1.2, woodPerSec: 32, label: '120%' },
  { level: 4, cost: 8_000_000, stealRate: 1.3, woodPerSec: 80, label: '130%' },
  { level: 5, cost: 30_000_000, stealRate: 1.5, woodPerSec: 180, label: '150%' },
];

// 2 Guard Arrow Towers (Module 8) + 3 Tactical Specializations + Gate Aegis
// Positioned to defend Middle + Left + Bottom corridor & Base Gate (never spawn-camping Top portal!)
export const TOWER_CONFIG = [
  { id: 1 as const, name: '北翼箭塔', x: 248, y: 392, range: 215, defaultSpec: 'frost_tower' as TowerSpec },
  { id: 2 as const, name: '南翼箭塔', x: 668, y: 492, range: 225, defaultSpec: 'cannon_tower' as TowerSpec },
];

export interface TowerSpecConfig {
  id: TowerSpec;
  emoji: string;
  name: string;
  shortName: string;
  color: string;
  borderColor: string;
  desc: string;
  attackCd: number;
  dmgMult: number;
}

export const TOWER_SPEC_CONFIGS: ReadonlyArray<TowerSpecConfig> = [
  {
    id: 'frost_tower',
    emoji: '❄️',
    name: '寒霜凝滞塔',
    shortName: '寒霜塔',
    color: '#38bdf8',
    borderColor: '#0ea5e9',
    desc: '范围冰晶溅射 · 全额减速 35% (2.5s)，黏住首领狂偷金',
    attackCd: 0.92,
    dmgMult: 1.0,
  },
  {
    id: 'cannon_tower',
    emoji: '💥',
    name: '碎甲重炮塔',
    shortName: '重炮塔',
    color: '#fb923c',
    borderColor: '#ea580c',
    desc: '爆裂重炮溅射 · 对护盾 3× 伤害 + 碎甲 30% (4s)',
    attackCd: 1.32,
    dmgMult: 1.65,
  },
  {
    id: 'tesla_tower',
    emoji: '⚡',
    name: '雷霆电塔',
    shortName: '雷电塔',
    color: '#c084fc',
    borderColor: '#9333ea',
    desc: '5 目标高频连锁闪电 · 瞬间清剿分裂史莱姆/毒蛛/冲门先锋',
    attackCd: 0.78,
    dmgMult: 0.95,
  },
];

export const MAX_TOWER_LV = 10;
export const TOWER_UPGRADE_COSTS: ReadonlyArray<number> = [
  0,
  12_000,    // Lv.2
  35_000,    // Lv.3
  90_000,    // Lv.4
  220_000,   // Lv.5
  550_000,   // Lv.6
  1_300_000, // Lv.7
  3_000_000, // Lv.8
  7_000_000, // Lv.9
  16_000_000,// Lv.10
];

export const MAX_GATE_AEGIS_LV = 5;
export const GATE_AEGIS_UPGRADE_COSTS: ReadonlyArray<number> = [
  0,
  30_000,    // Lv.2 (40s CD, 1.8s stun)
  120_000,   // Lv.3 (35s CD, 2.1s stun)
  480_000,   // Lv.4 (30s CD, 2.4s stun)
  1_800_000, // Lv.5 (25s CD, 2.8s stun)
];
export const GATE_AEGIS_BASE_CD = 45;
export const GATE_AEGIS_PUSHBACK = 0.15; // knocks enemies back 15% of corridor!

// Spawn-Corridor Momentum Ward & Raid Boss Per-Second Damage Ceiling Constants
export const SPAWN_MOMENTUM_WARD_PROGRESS = 0.11; // First 11% of corridor emerging from portal
export const SPAWN_MOMENTUM_WARD_DMG_MULT = 0.18; // -82% incoming HP damage (gold/wood steal stays 100%!)
export const BOSS_STAGE_MAX_DPS_PCT = 0.075; // Stage Raid Boss max 7.5% MaxHP lost per game-second
export const BOSS_STAGE_SHREDDED_DPS_PCT = 0.095; // Rises to 9.5%/s while armor-shredded by Crit Aura / Cannon
export const BOSS_FINAL_MAX_DPS_PCT = 0.05; // Wave 40 Final Boss max 5.0% MaxHP lost per game-second
export const BOSS_PHASE_BARRIER_DURATION = 1.2; // 1.2s Unstoppable Phase Barrier at 66% & 33% HP
export const AUTO_EVOLVE_INTERVAL = 0.35; // Rapid ceremonial auto-evolve cadence (1 step / 0.35s)
export const BOSS_WOOD_TRIBUTES: ReadonlyArray<number> = [
  800,       // W5
  3_500,     // W10
  12_000,    // W15
  40_000,    // W20
  120_000,   // W25
  320_000,   // W30
  800_000,   // W35
  1_800_000, // W40
];
export const BOSS_SLAM_CD = 7.0; // seconds between Red-Circle Slams
export const BOSS_SLAM_RADIUS = 75;
export const BOSS_SLAM_DURATION = 1.8; // countdown before detonation
export const BOSS_SLAM_STUN = 2.2; // seconds Thief is stunned if hit
export const PERFECT_DODGE_BUFF_DURATION = 4.0; // seconds
export const PERFECT_DODGE_ASPD_BONUS = 0.6; // +60% ASPD!
export const GATE_DANGER_PROGRESS = 0.72; // 72% track triggers Base Gate Danger Alarm
export const TREASURE_GOBLIN_INTERVAL = 28; // spawns every ~28s during active waves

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
export const INITIAL_START_GOLD = 3_000;
export const THIEF_BASE_ATK = 60;
export const THIEF_BASE_ASPD = 1.25; // attacks/sec
export const THIEF_BASE_RANGE = 480; // +35 per Range Tech Lv (covers Mid/Pig + Mine + Bottom at 00:00!)
export const THIEF_RANGE_PER_LV = 35;
export const THIEF_INNATE_MULTISHOT = 2; // 1 primary + 2 secondary = 3 targets
export const THIEF_BLINK_PAUSE = 0.15; // seconds
export const THIEF_STOMP_CD = 180; // seconds
export const THIEF_STOMP_STUN = 5.0; // seconds
export const THIEF_STOMP_RADIUS = 270;
export const THIEF_MAX_EVO = 51;
export const OMNI_AURA_UNLOCK_COST = 20_000_000; // 2000万金解锁 ☯ 四象光环合一
export const MAX_EQUIP_STAR = 99;
export const EQUIP_STAR_STAT_BONUS = 0.3; // +30% all stats per star!
export const GODHOOD_DMG_STEP = 1.18; // ×1.18 independent Final Damage per tier
export const GODHOOD_STEAL_STEP = 0.22; // +22% Gold & Wood steal per tier
export const BLOOD_PACT_STEP = 1.6; // ×1.6^stacks bonus score & Abyssal Crystal multiplier!

export interface AbyssCalamityDef {
  id: 'dual_boss' | 'blood_moon' | 'void_warp' | 'abyss_lightning';
  name: string;
  tag: string;
  color: string;
  desc: string;
}

export const ABYSS_CALAMITIES: ReadonlyArray<AbyssCalamityDef> = [
  {
    id: 'dual_boss',
    name: '【双生魔神】',
    tag: '双BOSS',
    color: '#f43f5e',
    desc: '本波将间隔 4 秒连续降临 2 只深渊首领！击败双神斩获双倍神赐与巨额深渊积分！',
  },
  {
    id: 'blood_moon',
    name: '【血月狂潮】',
    tag: '血月+50%分',
    color: '#fb7185',
    desc: '敌军移速 +25%，但深渊积分与偷金收益同步暴涨 +50%！',
  },
  {
    id: 'void_warp',
    name: '【虚空折跃】',
    tag: '折跃+35%分',
    color: '#c084fc',
    desc: '敌军每 6 秒虚空折跃前进 3% 跑道，全波深渊积分加成 +35%！',
  },
  {
    id: 'abyss_lightning',
    name: '【深渊魔雷】',
    tag: '双红圈预警',
    color: '#fde047',
    desc: '首领施放毁灭重击时同时降下【双红圈预警】，完美闪避可触发双倍闪避积分！',
  },
];

export interface AbyssAstrolabeUpgradeDef {
  key: 'twinAuraLv' | 'forgeHammerLv' | 'pioneerMarkLv';
  name: string;
  emoji: string;
  maxLv: number;
  costs: ReadonlyArray<number>;
  desc: (lv: number) => string;
}

export const ABYSS_ASTROLABE_UPGRADES: ReadonlyArray<AbyssAstrolabeUpgradeDef> = [
  {
    key: 'twinAuraLv',
    name: '双生光环权',
    emoji: '☯',
    maxLv: 5,
    costs: [40, 80, 150, 260, 420],
    desc: (lv) =>
      lv <= 0
        ? '常规局也可同时生效副光环 50%~100% 效果（Lv.1 起效 50%）'
        : `常规局副光环同时生效 ${Math.round((0.5 + (lv - 1) * 0.125) * 100)}% 强度`,
  },
  {
    key: 'forgeHammerLv',
    name: '神匠连跳锤',
    emoji: '🔨',
    maxLv: 5,
    costs: [35, 75, 140, 240, 380],
    desc: (lv) =>
      lv <= 0
        ? '抽箱暴击时额外 +10%~50% 概率直接连跳 2 大品阶'
        : `抽箱暴击连跳 2 阶概率额外 +${lv * 10}%`,
  },
  {
    key: 'pioneerMarkLv',
    name: '深渊先驱印',
    emoji: '🌌',
    maxLv: 5,
    costs: [50, 100, 180, 300, 500],
    desc: (lv) =>
      lv <= 0
        ? '开局永久赋予神格先驱共鸣：全伤害 ×1.18^Lv · 偷金 +22%/级'
        : `开局永久自带 ${lv} 重先驱神格共鸣（全伤 ×${Math.pow(1.18, lv).toFixed(2)} · 偷金 +${lv * 22}%）`,
  },
];
export const THIEF_BASE_STEAL = 160; // ~180-220/hit at Lv.0 (with Lv.1 Gold Aura ~220/hit!)
export const THIEF_ATK_STEAL_RATIO = 0.25; // Atk -> gold steal conversion
export const GAMBLE_COSTS: readonly [number, number] = [10_000_000, 45_000_000]; // 1000万 / 4500万

// 4 Always-Visible Switchable & Upgradable Combat Auras
export const MAX_AURA_LV = 10;

export interface CombatAuraConfig {
  id: CombatAuraId;
  emoji: string;
  name: string;
  shortName: string;
  color: string;
  borderColor: string;
  bgTint: string;
  getDesc: (lv: number) => string;
}

export const COMBAT_AURAS: ReadonlyArray<CombatAuraConfig> = [
  {
    id: 'gold',
    emoji: '💰',
    name: '金辉贪婪光环',
    shortName: '金辉贪婪',
    color: '#fde047',
    borderColor: '#facc15',
    bgTint: 'rgba(133, 77, 14, 0.35)',
    getDesc: (lv) => {
      const effLv = Math.max(1, lv);
      const pct = 25 + 12 * (effLv - 1);
      const burst = 15 + 5 * (effLv - 1);
      return `偷金 +${pct}% · 矿/金猪额外爆金 +${burst}%`;
    },
  },
  {
    id: 'frost',
    emoji: '❄️',
    name: '玄霜减速光环',
    shortName: '玄霜减速',
    color: '#38bdf8',
    borderColor: '#0ea5e9',
    bgTint: 'rgba(12, 74, 110, 0.38)',
    getDesc: (lv) => {
      const effLv = Math.max(1, lv);
      const slow = 18 + 2 * effLv;
      return `射程内全敌减速 ${slow}% (含BOSS多偷刀!)`;
    },
  },
  {
    id: 'haste',
    emoji: '⚡',
    name: '疾风狂暴光环',
    shortName: '疾风狂暴',
    color: '#34d399',
    borderColor: '#10b981',
    bgTint: 'rgba(6, 78, 59, 0.38)',
    getDesc: (lv) => {
      const effLv = Math.max(1, lv);
      const haste = 20 + 6 * effLv;
      return `小偷 & 箭塔攻速 +${haste}%`;
    },
  },
  {
    id: 'crit',
    emoji: '🔥',
    name: '破甲裁决光环',
    shortName: '破甲裁决',
    color: '#fb7185',
    borderColor: '#f43f5e',
    bgTint: 'rgba(136, 19, 55, 0.38)',
    getDesc: (lv) => {
      const effLv = Math.max(1, lv);
      const crit = (6 + 1.5 * effLv).toFixed(1).replace(/\.0$/, '');
      const dmg = 20 + 10 * effLv;
      return `破甲25% · 双暴+${crit}% · 全伤+${dmg}%`;
    },
  },
];

export const AURA_UPGRADE_COSTS: ReadonlyArray<{ gold: number; wood: number }> = [
  { gold: 2_000, wood: 0 },       // Lv.1 (Unlock)
  { gold: 8_000, wood: 0 },       // Lv.2
  { gold: 22_000, wood: 80 },     // Lv.3
  { gold: 55_000, wood: 180 },    // Lv.4
  { gold: 120_000, wood: 350 },   // Lv.5
  { gold: 280_000, wood: 650 },   // Lv.6
  { gold: 650_000, wood: 1_200 }, // Lv.7
  { gold: 1_500_000, wood: 2_200 }, // Lv.8
  { gold: 3_500_000, wood: 4_000 }, // Lv.9
  { gold: 8_000_000, wood: 7_000 }, // Lv.10
];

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
    hpMult: 1.5,
    armorBase: 0,
    crystalsBase: 0,
  },
  wood: {
    key: 'wood',
    row: 1,
    name: '木材挑战',
    shortDesc: '指数成长木材',
    cooldown: 45,
    sprite: 'creep_gnoll',
    hpMult: 2.2,
    armorBase: 1,
    crystalsBase: 0,
  },
  kill: {
    key: 'kill',
    row: 1,
    name: '杀敌挑战',
    shortDesc: '+50固定杀敌',
    cooldown: 16,
    sprite: 'creep_gnoll',
    hpMult: 1.8,
    armorBase: 1,
    crystalsBase: 0,
  },
  pop: {
    key: 'pop',
    row: 1,
    name: '人口挑战',
    shortDesc: '+1人口(限60)',
    cooldown: 22,
    sprite: 'creep_gnoll',
    hpMult: 2.1,
    armorBase: 2,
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
    baseCost: 1_500_000,
    stepCost: 750_000,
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

// Smooth Early Curve for Basic Attack (Lv.1=800 -> Lv.10=48,000, then linear +16k, Lv.31+ x4 cliff)
export const BASIC_ATK_EARLY_COSTS: ReadonlyArray<number> = [
  800,    // Lv.1
  1_500,  // Lv.2
  2_800,  // Lv.3
  5_000,  // Lv.4
  9_000,  // Lv.5
  14_500, // Lv.6
  22_000, // Lv.7
  31_000, // Lv.8
  40_000, // Lv.9
  48_000, // Lv.10
];

// Smooth 30-level Attack Speed Cost Ladder (Lv.1=1,000 -> Lv.8=45,000 -> Lv.20=200万 -> Lv.21 CLIFF = 800万/lv!)
export const ATTACK_SPEED_COSTS: ReadonlyArray<number> = [
  1_000,     // Lv.1
  2_200,     // Lv.2
  4_500,     // Lv.3
  8_500,     // Lv.4
  14_000,    // Lv.5
  22_000,    // Lv.6
  32_000,    // Lv.7
  45_000,    // Lv.8
  70_000,    // Lv.9
  110_000,   // Lv.10
  165_000,   // Lv.11
  240_000,   // Lv.12
  340_000,   // Lv.13
  480_000,   // Lv.14
  660_000,   // Lv.15
  880_000,   // Lv.16
  1_150_000, // Lv.17
  1_450_000, // Lv.18
  1_750_000, // Lv.19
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

// Smooth Attack Range Costs (+35 range/lv): 5,000 -> 1.5万 -> 4万 -> 10万...
export const RANGE_TECH_EARLY_COSTS: ReadonlyArray<number> = [
  5_000,
  15_000,
  40_000,
  100_000,
  220_000,
  420_000,
  700_000,
  1_100_000,
  1_600_000,
  2_200_000,
];

// Smooth Multishot Costs (+1 target/lv): 6万 -> 18万 -> 45万 -> 100万...
export const MULTISHOT_TECH_COSTS: ReadonlyArray<number> = [
  60_000,
  180_000,
  450_000,
  1_000_000,
  2_200_000,
  4_500_000,
  8_500_000,
  15_000_000,
  25_000_000,
  40_000_000,
];

export const MAX_ASPD_LV = 30;
export const MAX_RANGE_LV = 40;
export const MAX_MULTISHOT_LV = 10;

// Smooth Early-Mid Growth Stat Costs (Lv.1-6: 8万 -> 16万 -> 30万 -> 55万 -> 100万 -> 180万, ramping to 400万+ at Lv.8+)
export const GROWTH_TECH_EARLY_COSTS: ReadonlyArray<number> = [
  80_000,    // Lv.1 (8万)
  160_000,   // Lv.2 (16万)
  300_000,   // Lv.3 (30万)
  550_000,   // Lv.4 (55万)
  1_000_000, // Lv.5 (100万)
  1_800_000, // Lv.6 (180万)
  2_900_000, // Lv.7 (290万)
];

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
    effectText: '秒木 +12起(随波/阶暴涨)',
    baseCost: 80,
    stepCost: 120, // 80 -> 200 -> 320 -> 440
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
