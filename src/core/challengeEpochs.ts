import type { ChallengeKey, MonsterSpecies, SpriteKey } from './types';

export type ChallengeEpochId = 1 | 2 | 3 | 4 | 5;

export interface ChallengeEpochDef {
  id: ChallengeEpochId;
  roman: 'I' | 'II' | 'III' | 'IV' | 'V';
  minWave: number;
  maxWave: number | null; // null = ∞
  waveRangeText: string;
  title: string;
  fullTitle: string;
  themeColor: string;
  borderColor: string;
  bgGradient: string;
  /** Row 1 gold & wood epoch multiplier (replaces unbridled compounding with crisp epoch power jumps!) */
  row1ResMult: number;
  /** Row 1 Kill Challenge fixed kill reward */
  killReward: number;
  /** Row 1 Pop Challenge reward per clear */
  popReward: number;
  /** Row 2 Elite crystal multiplier relative to Epoch I */
  crystalEpochMult: number;
  /** Row 2 Elite gold/wood/stat epoch multiplier */
  eliteRewardMult: number;
  /** Row 2 Elite HP/armor scaling */
  hpEpochMult: number;
  armorBonus: number;
  /** Row 2 Elite equipment box drop chance (0 in Epoch I-III, >0 in Epoch IV-V) */
  equipDropChance: number;
  /** Direct Abyss Score bonus on challenge clear (Epoch V W41+) */
  abyssScoreBonus: number;
  summaryTag: string;
  promoteBanner: string;
}

export const CHALLENGE_EPOCHS: ReadonlyArray<ChallengeEpochDef> = [
  {
    id: 1,
    roman: 'I',
    minWave: 1,
    maxWave: 9,
    waveRangeText: '第 1～9 波',
    title: '荒野悬赏期',
    fullTitle: '纪元 I · 荒野悬赏期',
    themeColor: '#fde047',
    borderColor: '#ca8a04',
    bgGradient: 'linear-gradient(135deg, rgba(66, 32, 6, 0.55) 0%, rgba(20, 16, 32, 0.94) 100%)',
    row1ResMult: 1.0,
    killReward: 50,
    popReward: 1,
    crystalEpochMult: 1.0,
    eliteRewardMult: 1.0,
    hpEpochMult: 1.0,
    armorBonus: 0,
    equipDropChance: 0,
    abyssScoreBonus: 0,
    summaryTag: '金木×1 · +50杀/+1人口 · 精英15~68晶',
    promoteBanner: '⚔️ 挑战殿堂开启：【纪元I · 荒野悬赏期】',
  },
  {
    id: 2,
    roman: 'II',
    minWave: 10,
    maxWave: 19,
    waveRangeText: '第 10～19 波',
    title: '黑曜秘境期',
    fullTitle: '纪元 II · 黑曜秘境期',
    themeColor: '#38bdf8',
    borderColor: '#0284c7',
    bgGradient: 'linear-gradient(135deg, rgba(12, 74, 110, 0.58) 0%, rgba(18, 16, 34, 0.95) 100%)',
    row1ResMult: 2.2,
    killReward: 120,
    popReward: 2,
    crystalEpochMult: 3.4,
    eliteRewardMult: 1.85,
    hpEpochMult: 1.25,
    armorBonus: 6,
    equipDropChance: 0,
    abyssScoreBonus: 0,
    summaryTag: '金木×2.2 · +120杀/+2人口 · 精英55~220晶',
    promoteBanner: '🔥 挑战殿堂晋升：【纪元II · 黑曜秘境】悬赏怪与奖励全面进化！',
  },
  {
    id: 3,
    roman: 'III',
    minWave: 20,
    maxWave: 29,
    waveRangeText: '第 20～29 波',
    title: '炼狱魔潮期',
    fullTitle: '纪元 III · 炼狱魔潮期',
    themeColor: '#fb923c',
    borderColor: '#ea580c',
    bgGradient: 'linear-gradient(135deg, rgba(124, 45, 18, 0.62) 0%, rgba(22, 14, 30, 0.95) 100%)',
    row1ResMult: 5.5,
    killReward: 280,
    popReward: 3,
    crystalEpochMult: 9.5,
    eliteRewardMult: 3.6,
    hpEpochMult: 1.55,
    armorBonus: 14,
    equipDropChance: 0,
    abyssScoreBonus: 0,
    summaryTag: '金木×5.5 · +280杀/+3人口 · 精英160~600晶',
    promoteBanner: '🔥 挑战殿堂晋升：【纪元III · 炼狱魔潮】双翼魔王降临，爆率飙升！',
  },
  {
    id: 4,
    roman: 'IV',
    minWave: 30,
    maxWave: 40,
    waveRangeText: '第 30～40 波',
    title: '古神黄昏期',
    fullTitle: '纪元 IV · 古神黄昏期',
    themeColor: '#e879f9',
    borderColor: '#a855f7',
    bgGradient: 'linear-gradient(135deg, rgba(88, 28, 135, 0.65) 0%, rgba(20, 12, 34, 0.96) 100%)',
    row1ResMult: 14.0,
    killReward: 650,
    popReward: 5,
    crystalEpochMult: 26.0,
    eliteRewardMult: 7.5,
    hpEpochMult: 1.95,
    armorBonus: 24,
    equipDropChance: 0.25,
    abyssScoreBonus: 0,
    summaryTag: '金木×14 · +650杀/+5人口 · 精英450~1.6K晶+装备箱!',
    promoteBanner: '⚡ 挑战殿堂晋升：【纪元IV · 古神黄昏】太古统帅现世，精英概率掉高阶神装箱！',
  },
  {
    id: 5,
    roman: 'V',
    minWave: 41,
    maxWave: null,
    waveRangeText: '第 41 波 → ∞',
    title: '无穷深渊悬赏期',
    fullTitle: '纪元 V · 无穷深渊悬赏期',
    themeColor: '#fb7185',
    borderColor: '#e11d48',
    bgGradient: 'linear-gradient(135deg, rgba(136, 19, 55, 0.68) 0%, rgba(16, 8, 26, 0.97) 100%)',
    row1ResMult: 28.0,
    killReward: 1200,
    popReward: 6,
    crystalEpochMult: 78.0,
    eliteRewardMult: 16.0,
    hpEpochMult: 2.6,
    armorBonus: 40,
    equipDropChance: 0.4,
    abyssScoreBonus: 2_500,
    summaryTag: '金木×28 · 精英1.5K~5K晶 + 高阶箱 + 直赠深渊积分!',
    promoteBanner: '🌌 挑战殿堂晋升：【纪元V · 无穷深渊悬赏】击杀悬赏怪直接赢取深渊积分！',
  },
];

export function getChallengeEpoch(wave: number): ChallengeEpochDef {
  const w = Math.max(1, Math.floor(wave));
  if (w >= 41) return CHALLENGE_EPOCHS[4];
  if (w >= 30) return CHALLENGE_EPOCHS[3];
  if (w >= 20) return CHALLENGE_EPOCHS[2];
  if (w >= 10) return CHALLENGE_EPOCHS[1];
  return CHALLENGE_EPOCHS[0];
}

export function getNextChallengeEpoch(wave: number): { next: ChallengeEpochDef; wavesLeft: number } | null {
  const cur = getChallengeEpoch(wave);
  if (cur.id >= 5) return null;
  const next = CHALLENGE_EPOCHS[cur.id]; // id is 1-based so index=id is next epoch
  return {
    next,
    wavesLeft: Math.max(1, next.minWave - Math.max(1, Math.floor(wave))),
  };
}

export interface ChallengeEpochEntry {
  key: ChallengeKey;
  epochId: ChallengeEpochId;
  name: string;
  shortDesc: string;
  sprite: SpriteKey;
  species: MonsterSpecies;
  themeColor: string;
  accentColor: string;
  /** Optional hue-rotate tint for Epoch-distinct variants of reused base sprites */
  hueShift: number;
  scaleBoost: number;
  /** Special combat trait tag for Epoch II+ Elites (e.g. '护盾爆发' / '疾风突进' / '熔火霸体') */
  traitTag?: string;
  traitKind?: 'shield_pulse' | 'haste_burst' | 'barrier_start' | 'abyss_fury';
}

const EPOCH_ROSTER: Record<ChallengeEpochId, Record<ChallengeKey, Omit<ChallengeEpochEntry, 'key' | 'epochId'>>> = {
  // 纪元 I（第 1～9 波 · 荒野悬赏期）
  1: {
    gold: {
      name: '矿洞夺金贼',
      shortDesc: '悬赏金币',
      sprite: 'mon_goblin',
      species: 'goblin',
      themeColor: '#facc15',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.0,
    },
    wood: {
      name: '枯木树精',
      shortDesc: '成长木材',
      sprite: 'mon_treant',
      species: 'treant',
      themeColor: '#22c55e',
      accentColor: '#86efac',
      hueShift: 0,
      scaleBoost: 1.0,
    },
    kill: {
      name: '骸骨试炼兵',
      shortDesc: '+50固定杀敌',
      sprite: 'mon_skeleton',
      species: 'skeleton',
      themeColor: '#22d3ee',
      accentColor: '#e0f2fe',
      hueShift: 0,
      scaleBoost: 1.0,
    },
    pop: {
      name: '荒野募兵兽',
      shortDesc: '+1人口(限60)',
      sprite: 'mon_slime',
      species: 'slime',
      themeColor: '#60a5fa',
      accentColor: '#dbeafe',
      hueShift: 0,
      scaleBoost: 1.0,
    },
    ogre: {
      name: '荒野食人魔',
      shortDesc: '金木+力量',
      sprite: 'mon_golem',
      species: 'golem',
      themeColor: '#f97316',
      accentColor: '#fed7aa',
      hueShift: 0,
      scaleBoost: 1.05,
    },
    warlock: {
      name: '暗影术士',
      shortDesc: '金木+智力',
      sprite: 'mon_necromancer',
      species: 'necromancer',
      themeColor: '#a855f7',
      accentColor: '#e9d5ff',
      hueShift: 0,
      scaleBoost: 1.06,
    },
    dreadlord: {
      name: '恐惧魔王',
      shortDesc: '巨额金木+敏捷',
      sprite: 'boss_demon',
      species: 'gargoyle',
      themeColor: '#f43f5e',
      accentColor: '#fecdd3',
      hueShift: 0,
      scaleBoost: 1.12,
    },
    ghoul: {
      name: '荒古狂暴巨象',
      shortDesc: '极品金木+全三维',
      sprite: 'beast_mammoth',
      species: 'mammoth',
      themeColor: '#ef4444',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.14,
    },
  },

  // 纪元 II（第 10～19 波 · 黑曜秘境期）
  2: {
    gold: {
      name: '秘银宝箱怪',
      shortDesc: '金币×2.2',
      sprite: 'mon_mimic',
      species: 'goblin',
      themeColor: '#fde047',
      accentColor: '#e0f2fe',
      hueShift: 0,
      scaleBoost: 1.06,
    },
    wood: {
      name: '荆棘古树王',
      shortDesc: '木材×2.2',
      sprite: 'mon_treant',
      species: 'treant',
      themeColor: '#34d399',
      accentColor: '#fef08a',
      hueShift: 36, // emerald-gold tint
      scaleBoost: 1.08,
    },
    kill: {
      name: '死骑统领',
      shortDesc: '+120固定杀敌',
      sprite: 'summon_gold_skeleton',
      species: 'skeleton',
      themeColor: '#fb7185',
      accentColor: '#fef08a',
      hueShift: -125, // dark-crimson tint
      scaleBoost: 1.08,
    },
    pop: {
      name: '黑曜重装卫',
      shortDesc: '+2人口(限60)',
      sprite: 'mon_golem',
      species: 'golem',
      themeColor: '#38bdf8',
      accentColor: '#bae6fd',
      hueShift: 155,
      scaleBoost: 1.06,
    },
    ogre: {
      name: '黑曜熔炉巨人',
      shortDesc: '高额金木+力量',
      sprite: 'chal_inferno_titan',
      species: 'magma',
      themeColor: '#fb923c',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.16,
      traitTag: '🛡熔岩盾',
      traitKind: 'barrier_start',
    },
    warlock: {
      name: '深渊巫妖领主',
      shortDesc: '高额金木+智力',
      sprite: 'chal_lich_king',
      species: 'necromancer',
      themeColor: '#34d399',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.16,
      traitTag: '✨魂盾脉冲',
      traitKind: 'shield_pulse',
    },
    dreadlord: {
      name: '虚空刃翼统帅',
      shortDesc: '巨额金木+敏捷',
      sprite: 'chal_void_reaver',
      species: 'assassin',
      themeColor: '#c084fc',
      accentColor: '#f5d0fe',
      hueShift: 0,
      scaleBoost: 1.18,
      traitTag: '⚡疾风突进',
      traitKind: 'haste_burst',
    },
    ghoul: {
      name: '秘境骸骨魔龙',
      shortDesc: '极品金木+全三维',
      sprite: 'chal_bone_wyrm',
      species: 'gargoyle',
      themeColor: '#e879f9',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.22,
      traitTag: '🛡龙晶护盾',
      traitKind: 'barrier_start',
    },
  },

  // 纪元 III（第 20～29 波 · 炼狱魔潮期）
  3: {
    gold: {
      name: '黄金圣柜魔',
      shortDesc: '金币×5.5',
      sprite: 'mon_mimic',
      species: 'goblin',
      themeColor: '#f59e0b',
      accentColor: '#fef9c3',
      hueShift: -14,
      scaleBoost: 1.12,
    },
    wood: {
      name: '世界树灵巨怪',
      shortDesc: '木材×5.5',
      sprite: 'mon_treant',
      species: 'treant',
      themeColor: '#4ade80',
      accentColor: '#fde047',
      hueShift: 65,
      scaleBoost: 1.14,
    },
    kill: {
      name: '虚空斩首者',
      shortDesc: '+280固定杀敌',
      sprite: 'mon_assassin',
      species: 'assassin',
      themeColor: '#c084fc',
      accentColor: '#f0abfc',
      hueShift: 24,
      scaleBoost: 1.12,
    },
    pop: {
      name: '蒸汽重甲统帅',
      shortDesc: '+3人口(限60)',
      sprite: 'mon_mech',
      species: 'mech',
      themeColor: '#fb923c',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.14,
    },
    ogre: {
      name: '狱火黑曜巨神',
      shortDesc: '海量金木+力量',
      sprite: 'chal_inferno_titan',
      species: 'magma',
      themeColor: '#f97316',
      accentColor: '#fde047',
      hueShift: -12,
      scaleBoost: 1.24,
      traitTag: '🔥狱火护盾',
      traitKind: 'shield_pulse',
    },
    warlock: {
      name: '死灵天灾巫妖王',
      shortDesc: '海量金木+智力',
      sprite: 'chal_lich_king',
      species: 'necromancer',
      themeColor: '#10b981',
      accentColor: '#a7f3d0',
      hueShift: 18,
      scaleBoost: 1.24,
      traitTag: '✨天灾法盾',
      traitKind: 'shield_pulse',
    },
    dreadlord: {
      name: '炼狱四刃魔将',
      shortDesc: '海量金木+敏捷',
      sprite: 'chal_void_reaver',
      species: 'assassin',
      themeColor: '#f43f5e',
      accentColor: '#fda4af',
      hueShift: 42,
      scaleBoost: 1.26,
      traitTag: '⚡虚空狂飙',
      traitKind: 'haste_burst',
    },
    ghoul: {
      name: '灭世晶棘恐龙',
      shortDesc: '天量金木+全三维',
      sprite: 'chal_bone_wyrm',
      species: 'gargoyle',
      themeColor: '#c084fc',
      accentColor: '#fde047',
      hueShift: 22,
      scaleBoost: 1.28,
      traitTag: '🔥龙威狂怒',
      traitKind: 'abyss_fury',
    },
  },

  // 纪元 IV（第 30～40 波 · 古神黄昏期）
  4: {
    gold: {
      name: '神王吞金巨兽',
      shortDesc: '金币×14',
      sprite: 'beast_mammoth',
      species: 'mammoth',
      themeColor: '#facc15',
      accentColor: '#fef9c3',
      hueShift: 28,
      scaleBoost: 1.18,
    },
    wood: {
      name: '熔火创世巨魔',
      shortDesc: '木材×14',
      sprite: 'chal_inferno_titan',
      species: 'magma',
      themeColor: '#fb923c',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.18,
    },
    kill: {
      name: '冥界万魂巫妖',
      shortDesc: '+650固定杀敌',
      sprite: 'chal_lich_king',
      species: 'necromancer',
      themeColor: '#34d399',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.18,
    },
    pop: {
      name: '星界虚空统帅',
      shortDesc: '+5人口(限60)',
      sprite: 'chal_void_reaver',
      species: 'assassin',
      themeColor: '#c084fc',
      accentColor: '#f5d0fe',
      hueShift: 0,
      scaleBoost: 1.18,
    },
    ogre: {
      name: '古神烈焰泰坦',
      shortDesc: '金木+力量+25%神装箱',
      sprite: 'chal_inferno_titan',
      species: 'magma',
      themeColor: '#ef4444',
      accentColor: '#fef08a',
      hueShift: -24,
      scaleBoost: 1.3,
      traitTag: '🛡古神金盾',
      traitKind: 'shield_pulse',
    },
    warlock: {
      name: '万魂冥帝大巫妖',
      shortDesc: '金木+智力+25%神装箱',
      sprite: 'chal_lich_king',
      species: 'necromancer',
      themeColor: '#2dd4bf',
      accentColor: '#fef08a',
      hueShift: -26,
      scaleBoost: 1.3,
      traitTag: '✨冥界魂壁',
      traitKind: 'shield_pulse',
    },
    dreadlord: {
      name: '黄昏裁决魔君',
      shortDesc: '金木+敏捷+25%神装箱',
      sprite: 'boss_overlord',
      species: 'gargoyle',
      themeColor: '#e879f9',
      accentColor: '#fef08a',
      hueShift: 0,
      scaleBoost: 1.32,
      traitTag: '⚡星界极速',
      traitKind: 'haste_burst',
    },
    ghoul: {
      name: '太古深渊骸骨龙皇',
      shortDesc: '全三维+25%神装箱',
      sprite: 'chal_bone_wyrm',
      species: 'gargoyle',
      themeColor: '#f43f5e',
      accentColor: '#fde047',
      hueShift: -32,
      scaleBoost: 1.34,
      traitTag: '🔥古神狂澜',
      traitKind: 'abyss_fury',
    },
  },

  // 纪元 V（第 41 波 → ∞ · 无穷深渊悬赏期）
  5: {
    gold: {
      name: '深渊神格宝库怪',
      shortDesc: '金币×28+深渊分',
      sprite: 'mon_mimic',
      species: 'goblin',
      themeColor: '#fde047',
      accentColor: '#f43f5e',
      hueShift: 48,
      scaleBoost: 1.22,
    },
    wood: {
      name: '太古混沌神木',
      shortDesc: '木材×28+深渊分',
      sprite: 'chal_inferno_titan',
      species: 'treant',
      themeColor: '#4ade80',
      accentColor: '#facc15',
      hueShift: 92,
      scaleBoost: 1.22,
    },
    kill: {
      name: '终焉百战魔将',
      shortDesc: '+1200杀+深渊分',
      sprite: 'chal_void_reaver',
      species: 'assassin',
      themeColor: '#fb7185',
      accentColor: '#fef08a',
      hueShift: 65,
      scaleBoost: 1.22,
    },
    pop: {
      name: '深渊魔神督军',
      shortDesc: '+6人口+深渊分',
      sprite: 'boss_demon',
      species: 'golem',
      themeColor: '#e879f9',
      accentColor: '#fef08a',
      hueShift: 35,
      scaleBoost: 1.24,
    },
    ogre: {
      name: '深渊焚世泰坦王',
      shortDesc: '力量+40%箱+深渊分',
      sprite: 'chal_inferno_titan',
      species: 'magma',
      themeColor: '#fb7185',
      accentColor: '#fef08a',
      hueShift: 15,
      scaleBoost: 1.36,
      traitTag: '🔥深渊神盾',
      traitKind: 'abyss_fury',
    },
    warlock: {
      name: '混沌永生大巫妖皇',
      shortDesc: '智力+40%箱+深渊分',
      sprite: 'chal_lich_king',
      species: 'necromancer',
      themeColor: '#c084fc',
      accentColor: '#fef08a',
      hueShift: 120,
      scaleBoost: 1.36,
      traitTag: '✨混沌护盾',
      traitKind: 'shield_pulse',
    },
    dreadlord: {
      name: '无穷虚空湮灭魔帝',
      shortDesc: '敏捷+40%箱+深渊分',
      sprite: 'chal_void_reaver',
      species: 'assassin',
      themeColor: '#f43f5e',
      accentColor: '#fde047',
      hueShift: -28,
      scaleBoost: 1.38,
      traitTag: '⚡虚空暴走',
      traitKind: 'abyss_fury',
    },
    ghoul: {
      name: '终焉灭界太古魔龙',
      shortDesc: '全三维+40%箱+深渊分',
      sprite: 'chal_bone_wyrm',
      species: 'gargoyle',
      themeColor: '#facc15',
      accentColor: '#fb7185',
      hueShift: 45,
      scaleBoost: 1.42,
      traitTag: '☠终焉龙皇',
      traitKind: 'abyss_fury',
    },
  },
};

export function getChallengeEpochEntry(key: ChallengeKey, wave: number): ChallengeEpochEntry {
  const epoch = getChallengeEpoch(wave);
  const spec = EPOCH_ROSTER[epoch.id][key];
  return {
    key,
    epochId: epoch.id,
    ...spec,
  };
}

/** Computes exact Crystal drop preview for Row 2 Elites at a given wave & difficulty */
export function computeEliteCrystalReward(
  crystalsBase: number,
  wave: number,
  difficulty: number,
  crystalBonus: number
): number {
  const epoch = getChallengeEpoch(wave);
  const diffMult = difficulty >= 6 ? 1.55 : 1.0;
  // Base anchors at N1: ogre(10)->15, warlock(18)->27, dreadlord(28)->42, ghoul(45)->68
  // Epoch II: ~52..230; Epoch III: ~150..640; Epoch IV: ~450..1,750; Epoch V: ~1,500..5,200
  const raw = Math.round(crystalsBase * 1.5 * epoch.crystalEpochMult * diffMult);
  return raw + crystalBonus;
}

// ============================================================
// Row 3: Golden Pig Evolution (W1-14 -> W15-29 -> W30-40 -> W41+)
// ============================================================
export interface GoldenPigEvolution {
  tier: 1 | 2 | 3;
  name: string;
  sprite: SpriteKey;
  baseStealMult: number; // 30 / 48 / 80 / 120
  scale: number;
  haloColor: string;
  badgeColor: string;
  bonusDropTag: string;
  nextHint: string | null;
  splashWoodPerHit: number; // extra wood splashed on hit!
  splashEveryNHits: number; // 3 for Epoch I Golden Pig, 1 for Armored/Divine Pig!
  crystalOnHitChance: number; // chance per hit to burst TianShu Crystals!
  crystalOnHitAmt: number;
  abyssScoreOnHit: number; // W41+ direct Abyss Score bonus per hit!
}

export function getGoldenPigEvolution(wave: number): GoldenPigEvolution {
  const w = Math.max(1, Math.floor(wave));
  if (w >= 41) {
    return {
      tier: 3,
      name: '六翼圣辉天猪皇',
      sprite: 'gold_pig_divine',
      baseStealMult: 120,
      scale: 1.44,
      haloColor: '#f43f5e',
      badgeColor: '#fef08a',
      bonusDropTag: '受击溅射木材 + 天书水晶 + 深渊积分!',
      nextHint: null,
      splashWoodPerHit: 180,
      splashEveryNHits: 1,
      crystalOnHitChance: 0.35,
      crystalOnHitAmt: 12,
      abyssScoreOnHit: 85,
    };
  }
  if (w >= 30) {
    return {
      tier: 3,
      name: '六翼圣辉天猪皇',
      sprite: 'gold_pig_divine',
      baseStealMult: 80,
      scale: 1.4,
      haloColor: '#e879f9',
      badgeColor: '#fef08a',
      bonusDropTag: '受击溅射大量木材 + 爆天书水晶!',
      nextHint: 'W41 无穷深渊进化至 120× 偷金 + 爆深渊积分',
      splashWoodPerHit: 95,
      splashEveryNHits: 1,
      crystalOnHitChance: 0.25,
      crystalOnHitAmt: 5,
      abyssScoreOnHit: 0,
    };
  }
  if (w >= 15) {
    return {
      tier: 2,
      name: '秘银重甲战猪',
      sprite: 'gold_pig_armored',
      baseStealMult: 48,
      scale: 1.33,
      haloColor: '#38bdf8',
      badgeColor: '#bae6fd',
      bonusDropTag: '受击额外溅射木材!',
      nextHint: `距 W30 进化【六翼圣辉天猪皇 80×】还差 ${30 - w} 波`,
      splashWoodPerHit: 34,
      splashEveryNHits: 1,
      crystalOnHitChance: 0,
      crystalOnHitAmt: 0,
      abyssScoreOnHit: 0,
    };
  }
  return {
    tier: 1,
    name: '黄金福猪',
    sprite: 'gold_pig',
    baseStealMult: 30,
    scale: 1.26,
    haloColor: '#facc15',
    badgeColor: '#fef08a',
    bonusDropTag: '30×偷金 · 每3击溅射灵木!',
    nextHint: `距 W15 进化【秘银重甲战猪 48×】还差 ${15 - w} 波`,
    splashWoodPerHit: 10,
    splashEveryNHits: 3,
    crystalOnHitChance: 0,
    crystalOnHitAmt: 0,
    abyssScoreOnHit: 0,
  };
}
