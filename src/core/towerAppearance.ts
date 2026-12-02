import type { SpriteKey, TowerSpec } from './types';

export type TowerVisualTier = 1 | 2 | 3;

export interface TowerAppearance {
  spec: TowerSpec;
  level: number; // 1..10
  tier: TowerVisualTier; // 1 (Lv.1-3), 2 (Lv.4-6), 3 (Lv.7-10)
  tierLabel: string;
  stageName: string;
  spriteKey: SpriteKey;
  scale: number; // 1.00 .. 1.30
  hueDeg: number;
  saturatePct: number;
  brightnessPct: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  ringStyle: 'stone' | 'glow_trim' | 'runic' | 'gilded_t2' | 'double_seal' | 'hex_seal' | 'divine_t3' | 'radiant_crown' | 'dharma_dual' | 'sovereign';
  orbitCount: number; // 0..6 orbiting shards/shells/sparks
  orbitKind: 'ice_shard' | 'ember_shell' | 'lightning_orb';
  hasDivineHalo: boolean;
  hasRisingMotes: boolean;
  projectileTier: 1 | 2 | 3;
}

export interface MineAppearance {
  level: number; // 1..5
  stageName: string;
  scale: number;
  hueDeg: number;
  saturatePct: number;
  brightnessPct: number;
  crystalClusters: number; // 0..6 glowing ore crystals around base
  sparkleCount: number; // 2..8 orbiting gold sparkles
  hasWealthSeal: boolean;
  glowRadius: number;
}

export interface GateAegisAppearance {
  level: number; // 1..5
  stageName: string;
  ringCount: number; // 1..3 nested runic barrier rings
  hasWingCrests: boolean;
  hasRadiantCore: boolean;
  primaryColor: string;
  accentColor: string;
  baseRadius: number;
}

const FROST_STAGE_NAMES: ReadonlyArray<string> = [
  '寒晶哨塔',     // Lv.1
  '凝霜棱塔',     // Lv.2
  '凛冬方尖碑',   // Lv.3
  '秘银冰冠塔',   // Lv.4 (T2)
  '霜环星棱堡',   // Lv.5 (T2)
  '冰川圣契塔',   // Lv.6 (T2)
  '极地冰凰塔',   // Lv.7 (T3)
  '永冻天穹碑',   // Lv.8 (T3)
  '苍霜神域塔',   // Lv.9 (T3)
  '极寒冰凰神枢', // Lv.10 (T3 Max)
];

const CANNON_STAGE_NAMES: ReadonlyArray<string> = [
  '黑铁火炮台',   // Lv.1
  '鎏金臼炮堡',   // Lv.2
  '碎甲攻城塔',   // Lv.3
  '双管熔岩炮',   // Lv.4 (T2)
  '赤铜裂阵炮',   // Lv.5 (T2)
  '炽焰要塞炮',   // Lv.6 (T2)
  '龙首熔炉堡',   // Lv.7 (T3)
  '狱火三联炮',   // Lv.8 (T3)
  '焚天黑曜炮',   // Lv.9 (T3)
  '狱火龙首主炮', // Lv.10 (T3 Max)
];

const TESLA_STAGE_NAMES: ReadonlyArray<string> = [
  '雷纹石柱塔',   // Lv.1
  '电弧线圈塔',   // Lv.2
  '暴风导雷塔',   // Lv.3
  '双戟磁暴塔',   // Lv.4 (T2)
  '紫电风暴塔',   // Lv.5 (T2)
  '天罚引雷堡',   // Lv.6 (T2)
  '雷神圣坛塔',   // Lv.7 (T3)
  '苍穹雷锤塔',   // Lv.8 (T3)
  '神龙劫雷塔',   // Lv.9 (T3)
  '天穹雷神神坛', // Lv.10 (T3 Max)
];

const RING_STYLES: ReadonlyArray<TowerAppearance['ringStyle']> = [
  'stone',         // Lv.1
  'glow_trim',     // Lv.2
  'runic',         // Lv.3
  'gilded_t2',     // Lv.4
  'double_seal',   // Lv.5
  'hex_seal',      // Lv.6
  'divine_t3',     // Lv.7
  'radiant_crown', // Lv.8
  'dharma_dual',   // Lv.9
  'sovereign',     // Lv.10
];

const ORBIT_COUNTS: ReadonlyArray<number> = [0, 0, 1, 2, 3, 4, 4, 5, 6, 6];

export function getTowerTier(level: number): TowerVisualTier {
  if (level >= 7) return 3;
  if (level >= 4) return 2;
  return 1;
}

export function getTowerTierLabel(tier: TowerVisualTier): string {
  if (tier === 3) return '三阶神塔';
  if (tier === 2) return '二阶宗师';
  return '一阶哨塔';
}

export function getTowerSpriteKey(spec: TowerSpec, level: number): SpriteKey {
  const tier = getTowerTier(level);
  if (spec === 'frost_tower') {
    return tier === 3 ? 'tower_frost_t3' : tier === 2 ? 'tower_frost_t2' : 'tower_frost';
  }
  if (spec === 'cannon_tower') {
    return tier === 3 ? 'tower_cannon_t3' : tier === 2 ? 'tower_cannon_t2' : 'tower_cannon';
  }
  return tier === 3 ? 'tower_tesla_t3' : tier === 2 ? 'tower_tesla_t2' : 'tower_tesla';
}

function buildTowerAppearance(spec: TowerSpec, rawLevel: number): TowerAppearance {
  const lv = Math.max(1, Math.min(10, Math.floor(rawLevel)));
  const idx = lv - 1;
  const tier = getTowerTier(lv);
  const spriteKey = getTowerSpriteKey(spec, lv);
  // Smooth stature growth: 1.00 at Lv.1 -> 1.30 at Lv.10
  const scale = Number((1.0 + idx * (0.3 / 9)).toFixed(3));

  // Subtle curated per-level painterly grading so EVERY single level visibly enriches
  // while preserving crisp dark ink lines and gothic gold/obsidian palette!
  const inTierStep = tier === 1 ? lv - 1 : tier === 2 ? lv - 4 : lv - 7; // 0..2 or 0..3

  if (spec === 'frost_tower') {
    const hueOffsets = [0, -8, 10, 0, -10, 14, 0, -12, 16, 6];
    const satBoosts = [100, 108, 118, 104, 114, 124, 106, 116, 126, 134];
    const briBoosts = [100, 104, 108, 102, 106, 111, 104, 108, 112, 116];
    return {
      spec,
      level: lv,
      tier,
      tierLabel: getTowerTierLabel(tier),
      stageName: FROST_STAGE_NAMES[idx],
      spriteKey,
      scale,
      hueDeg: hueOffsets[idx],
      saturatePct: satBoosts[idx],
      brightnessPct: briBoosts[idx],
      primaryColor: tier === 3 ? '#e0f2fe' : tier === 2 ? '#7dd3fc' : '#38bdf8',
      secondaryColor: tier === 3 ? '#facc15' : '#0ea5e9',
      glowColor: inTierStep >= 2 ? '#67e8f9' : '#38bdf8',
      ringStyle: RING_STYLES[idx],
      orbitCount: ORBIT_COUNTS[idx],
      orbitKind: 'ice_shard',
      hasDivineHalo: lv >= 7,
      hasRisingMotes: lv >= 5,
      projectileTier: tier,
    };
  }

  if (spec === 'cannon_tower') {
    const hueOffsets = [0, -6, 8, 0, -8, 10, 0, -10, 8, -4];
    const satBoosts = [100, 109, 118, 104, 115, 125, 108, 118, 128, 136];
    const briBoosts = [100, 103, 107, 102, 106, 110, 104, 108, 112, 115];
    return {
      spec,
      level: lv,
      tier,
      tierLabel: getTowerTierLabel(tier),
      stageName: CANNON_STAGE_NAMES[idx],
      spriteKey,
      scale,
      hueDeg: hueOffsets[idx],
      saturatePct: satBoosts[idx],
      brightnessPct: briBoosts[idx],
      primaryColor: tier === 3 ? '#fef08a' : tier === 2 ? '#fdba74' : '#fb923c',
      secondaryColor: tier === 3 ? '#ef4444' : '#ea580c',
      glowColor: lv >= 7 ? '#f59e0b' : '#f97316',
      ringStyle: RING_STYLES[idx],
      orbitCount: ORBIT_COUNTS[idx],
      orbitKind: 'ember_shell',
      hasDivineHalo: lv >= 7,
      hasRisingMotes: lv >= 5,
      projectileTier: tier,
    };
  }

  // tesla_tower
  const hueOffsets = [0, 12, -12, 0, 14, -14, 0, 12, -10, 6];
  const satBoosts = [100, 110, 120, 105, 115, 125, 108, 118, 128, 136];
  const briBoosts = [100, 104, 108, 103, 107, 111, 105, 109, 113, 117];
  return {
    spec,
    level: lv,
    tier,
    tierLabel: getTowerTierLabel(tier),
    stageName: TESLA_STAGE_NAMES[idx],
    spriteKey,
    scale,
    hueDeg: hueOffsets[idx],
    saturatePct: satBoosts[idx],
    brightnessPct: briBoosts[idx],
    primaryColor: tier === 3 ? '#fef08a' : tier === 2 ? '#d8b4fe' : '#c084fc',
    secondaryColor: tier === 3 ? '#38bdf8' : '#9333ea',
    glowColor: lv >= 7 ? '#facc15' : '#a855f7',
    ringStyle: RING_STYLES[idx],
    orbitCount: ORBIT_COUNTS[idx],
    orbitKind: 'lightning_orb',
    hasDivineHalo: lv >= 7,
    hasRisingMotes: lv >= 5,
    projectileTier: tier,
  };
}

const TOWER_APPEARANCE_CACHE: Record<TowerSpec, TowerAppearance[]> = {
  frost_tower: Array.from({ length: 10 }, (_, i) => buildTowerAppearance('frost_tower', i + 1)),
  cannon_tower: Array.from({ length: 10 }, (_, i) => buildTowerAppearance('cannon_tower', i + 1)),
  tesla_tower: Array.from({ length: 10 }, (_, i) => buildTowerAppearance('tesla_tower', i + 1)),
};

export function getTowerAppearance(spec: TowerSpec, level: number): TowerAppearance {
  const idx = Math.max(0, Math.min(9, Math.floor(level) - 1));
  return TOWER_APPEARANCE_CACHE[spec][idx];
}

export function getNextTowerAppearance(spec: TowerSpec, level: number): TowerAppearance | null {
  if (level >= 10) return null;
  return getTowerAppearance(spec, level + 1);
}

const MINE_APPEARANCES: ReadonlyArray<MineAppearance> = [
  {
    level: 1,
    stageName: '露天金矿脉',
    scale: 1.0,
    hueDeg: 0,
    saturatePct: 100,
    brightnessPct: 100,
    crystalClusters: 0,
    sparkleCount: 2,
    hasWealthSeal: false,
    glowRadius: 56,
  },
  {
    level: 2,
    stageName: '精炼金晶矿',
    scale: 1.06,
    hueDeg: -4,
    saturatePct: 109,
    brightnessPct: 104,
    crystalClusters: 2,
    sparkleCount: 4,
    hasWealthSeal: false,
    glowRadius: 64,
  },
  {
    level: 3,
    stageName: '秘银宝矿窟',
    scale: 1.12,
    hueDeg: 5,
    saturatePct: 118,
    brightnessPct: 108,
    crystalClusters: 4,
    sparkleCount: 5,
    hasWealthSeal: false,
    glowRadius: 72,
  },
  {
    level: 4,
    stageName: '皇家聚宝矿',
    scale: 1.18,
    hueDeg: -6,
    saturatePct: 126,
    brightnessPct: 112,
    crystalClusters: 5,
    sparkleCount: 7,
    hasWealthSeal: true,
    glowRadius: 82,
  },
  {
    level: 5,
    stageName: '黄金圣域宝库',
    scale: 1.24,
    hueDeg: 4,
    saturatePct: 135,
    brightnessPct: 116,
    crystalClusters: 6,
    sparkleCount: 9,
    hasWealthSeal: true,
    glowRadius: 94,
  },
];

export function getMineAppearance(level: number): MineAppearance {
  const idx = Math.max(0, Math.min(MINE_APPEARANCES.length - 1, Math.floor(level) - 1));
  return MINE_APPEARANCES[idx];
}

const GATE_AEGIS_APPEARANCES: ReadonlyArray<GateAegisAppearance> = [
  {
    level: 1,
    stageName: '圣光门环',
    ringCount: 1,
    hasWingCrests: false,
    hasRadiantCore: false,
    primaryColor: '#facc15',
    accentColor: '#38bdf8',
    baseRadius: 42,
  },
  {
    level: 2,
    stageName: '符文护门阵',
    ringCount: 2,
    hasWingCrests: false,
    hasRadiantCore: false,
    primaryColor: '#fde047',
    accentColor: '#38bdf8',
    baseRadius: 46,
  },
  {
    level: 3,
    stageName: '金翼圣盾门',
    ringCount: 2,
    hasWingCrests: true,
    hasRadiantCore: false,
    primaryColor: '#fef08a',
    accentColor: '#60a5fa',
    baseRadius: 50,
  },
  {
    level: 4,
    stageName: '炽光天穹壁',
    ringCount: 3,
    hasWingCrests: true,
    hasRadiantCore: true,
    primaryColor: '#fef08a',
    accentColor: '#c084fc',
    baseRadius: 54,
  },
  {
    level: 5,
    stageName: '苍穹永固圣殿',
    ringCount: 3,
    hasWingCrests: true,
    hasRadiantCore: true,
    primaryColor: '#fffbeb',
    accentColor: '#f59e0b',
    baseRadius: 58,
  },
];

export function getGateAegisAppearance(level: number): GateAegisAppearance {
  const idx = Math.max(0, Math.min(GATE_AEGIS_APPEARANCES.length - 1, Math.floor(level) - 1));
  return GATE_AEGIS_APPEARANCES[idx];
}
