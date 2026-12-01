import type { SpriteKey } from './types';

export type WaveBuffMechanic =
  | 'swift'      // +22% move speed
  | 'ironclad'   // +armor
  | 'regen'      // 2% maxHP/s regeneration
  | 'phantom'    // 15% dodge damage (still yields stolen gold!)
  | 'barrier'    // 15% maxHP absorb barrier ring
  | 'frenzy'     // <40% HP: +35% move speed & red rage aura
  | 'colossus'   // +40% HP, -12% speed, bigger body (juicy steal hits)
  | 'swarm'      // tighter pack (0.72x spawn interval)
  | 'spell_ward' // -25% spell/magic wave damage taken
  | 'bone_guard' // +armor, +25% spell damage taken
  | 'treasure'   // +35% stolen gold from this wave & extra kill gold
  | 'ember';     // death ember pulse: nearby creeps +20% haste for 2.5s

export type MonsterOverlayStyle =
  | 'horned_helm'
  | 'gold_sack'
  | 'bark_vines'
  | 'stone_armor'
  | 'war_crown'
  | 'spider_legs'
  | 'bone_shield'
  | 'crystal_back'
  | 'frost_spikes'
  | 'magma_core'
  | 'void_wings'
  | 'arcane_halo'
  | 'plague_cloud'
  | 'mech_gears'
  | 'blade_mantle'
  | 'abyss_crown';

export interface WaveBuffDef {
  mechanic: WaveBuffMechanic;
  tag: string;       // Short 2-3 char tag for HUD pill e.g. "再生"
  name: string;      // Unique thematic buff name per wave
  desc: string;      // Full combat tooltip
  color: string;     // Tag text/glow color
}

export interface WaveDefinition {
  wave: number;
  name: string;        // Unique creep name for this wave
  bossName?: string;   // Dedicated Boss name on waves 5, 10, ..., 40
  sprite: SpriteKey;
  bossSprite?: SpriteKey;
  scale: number;       // 0.85 .. 1.35
  themeColor: string;  // Primary aura/equipment tint
  accentColor: string; // Highlight/trim color
  overlay: MonsterOverlayStyle;
  buff: WaveBuffDef;
}

export const WAVE_CATALOG: ReadonlyArray<WaveDefinition> = [
  {
    wave: 1,
    name: '荒野豺狼人',
    sprite: 'creep_gnoll',
    scale: 0.88,
    themeColor: '#d97706',
    accentColor: '#fde68a',
    overlay: 'horned_helm',
    buff: {
      mechanic: 'treasure',
      tag: '藏宝',
      name: '荒野劫掠袋',
      desc: '本波怪物偷金收益 +35%，击杀额外掉落金币',
      color: '#fde047',
    },
  },
  {
    wave: 2,
    name: '矿洞偷金地精',
    sprite: 'creep_gnoll',
    scale: 0.85,
    themeColor: '#eab308',
    accentColor: '#fef08a',
    overlay: 'gold_sack',
    buff: {
      mechanic: 'swift',
      tag: '疾行',
      name: '地精疾步',
      desc: '移动速度 +22%，穿行矿道更快',
      color: '#38bdf8',
    },
  },
  {
    wave: 3,
    name: '腐木树妖',
    sprite: 'creep_gnoll',
    scale: 0.96,
    themeColor: '#22c55e',
    accentColor: '#86efac',
    overlay: 'bark_vines',
    buff: {
      mechanic: 'regen',
      tag: '再生',
      name: '腐木再生',
      desc: '每秒回复 2% 最大生命值',
      color: '#4ade80',
    },
  },
  {
    wave: 4,
    name: '岩甲穴居人',
    sprite: 'creep_gnoll',
    scale: 1.02,
    themeColor: '#94a3b8',
    accentColor: '#e2e8f0',
    overlay: 'stone_armor',
    buff: {
      mechanic: 'ironclad',
      tag: '铁甲',
      name: '花岗岩甲',
      desc: '护甲额外提升，降低白字普攻伤害',
      color: '#cbd5e1',
    },
  },
  {
    wave: 5,
    name: '血槌食人魔兵',
    bossName: '[首领] 血槌食人魔督军',
    sprite: 'creep_gnoll',
    bossSprite: 'boss_demon',
    scale: 1.12,
    themeColor: '#ef4444',
    accentColor: '#fca5a5',
    overlay: 'war_crown',
    buff: {
      mechanic: 'colossus',
      tag: '巨躯',
      name: '食人魔巨躯',
      desc: '生命 +40%，移速 -12%（可多偷几刀！）',
      color: '#fb923c',
    },
  },
  {
    wave: 6,
    name: '幽暗毒牙蛛',
    sprite: 'creep_gnoll',
    scale: 0.87,
    themeColor: '#84cc16',
    accentColor: '#d9f99d',
    overlay: 'spider_legs',
    buff: {
      mechanic: 'swarm',
      tag: '蜂拥',
      name: '蛛巢蜂拥',
      desc: '出怪间隔缩短 28%，成群涌出',
      color: '#a3e635',
    },
  },
  {
    wave: 7,
    name: '灰烬骷髅卫',
    sprite: 'creep_gnoll',
    scale: 0.92,
    themeColor: '#a8a29e',
    accentColor: '#f5f5f4',
    overlay: 'bone_shield',
    buff: {
      mechanic: 'bone_guard',
      tag: '物抗骨',
      name: '骸骨圆盾',
      desc: '护甲大幅提高，但受到法术伤害 +25%',
      color: '#e2e8f0',
    },
  },
  {
    wave: 8,
    name: '晶背掘地兽',
    sprite: 'creep_gnoll',
    scale: 1.0,
    themeColor: '#38bdf8',
    accentColor: '#bae6fd',
    overlay: 'crystal_back',
    buff: {
      mechanic: 'barrier',
      tag: '护盾',
      name: '晶核力场',
      desc: '开局自带 15% 最大生命的吸收护盾',
      color: '#7dd3fc',
    },
  },
  {
    wave: 9,
    name: '霜纹雪原狼',
    sprite: 'creep_gnoll',
    scale: 0.9,
    themeColor: '#06b6d4',
    accentColor: '#a5f3fc',
    overlay: 'frost_spikes',
    buff: {
      mechanic: 'phantom',
      tag: '幻影',
      name: '雪雾幻步',
      desc: '15% 概率闪避伤害（闪避依然正常被偷金！）',
      color: '#67e8f9',
    },
  },
  {
    wave: 10,
    name: '熔核黑曜魔',
    bossName: '[首领] 熔岩炎魔领主',
    sprite: 'boss_demon',
    bossSprite: 'boss_demon',
    scale: 1.05,
    themeColor: '#f97316',
    accentColor: '#fed7aa',
    overlay: 'magma_core',
    buff: {
      mechanic: 'ember',
      tag: '余烬',
      name: '熔核余烬',
      desc: '阵亡时激发余烬脉冲，周围友军获得 2.5s 疾速',
      color: '#fb923c',
    },
  },
  {
    wave: 11,
    name: '暗影蝠翼妖',
    sprite: 'creep_gnoll',
    scale: 0.91,
    themeColor: '#a855f7',
    accentColor: '#e9d5ff',
    overlay: 'void_wings',
    buff: {
      mechanic: 'swift',
      tag: '疾行',
      name: '夜翼掠影',
      desc: '移动速度 +22%，俯冲穿行战场',
      color: '#c084fc',
    },
  },
  {
    wave: 12,
    name: '奥术符文侍',
    sprite: 'creep_gnoll',
    scale: 0.95,
    themeColor: '#6366f1',
    accentColor: '#c7d2fe',
    overlay: 'arcane_halo',
    buff: {
      mechanic: 'spell_ward',
      tag: '魔抗鳞',
      name: '奥能抗魔阵',
      desc: '受到法术波与法术技能伤害 -25%',
      color: '#818cf8',
    },
  },
  {
    wave: 13,
    name: '瘟疫孢子怪',
    sprite: 'creep_gnoll',
    scale: 0.99,
    themeColor: '#10b981',
    accentColor: '#6ee7b7',
    overlay: 'plague_cloud',
    buff: {
      mechanic: 'regen',
      tag: '再生',
      name: '孢子自愈',
      desc: '每秒回复 2% 最大生命值',
      color: '#34d399',
    },
  },
  {
    wave: 14,
    name: '黄铜发条兵',
    sprite: 'creep_gnoll',
    scale: 1.03,
    themeColor: '#f59e0b',
    accentColor: '#fde68a',
    overlay: 'mech_gears',
    buff: {
      mechanic: 'ironclad',
      tag: '铁甲',
      name: '铆接铜甲',
      desc: '护甲大幅提升，抗物理普攻',
      color: '#fbbf24',
    },
  },
  {
    wave: 15,
    name: '绯红狂刃魔',
    bossName: '[首领] 绯红嗜血剑圣',
    sprite: 'boss_demon',
    bossSprite: 'boss_demon',
    scale: 1.08,
    themeColor: '#f43f5e',
    accentColor: '#fecdd3',
    overlay: 'blade_mantle',
    buff: {
      mechanic: 'frenzy',
      tag: '狂怒',
      name: '嗜血狂怒',
      desc: '生命低于 40% 时进入狂暴，移速 +35%',
      color: '#fb7185',
    },
  },
  {
    wave: 16,
    name: '黄金财宝哥布林',
    sprite: 'creep_gnoll',
    scale: 0.89,
    themeColor: '#facc15',
    accentColor: '#fef9c3',
    overlay: 'gold_sack',
    buff: {
      mechanic: 'treasure',
      tag: '藏宝',
      name: '满袋金砖',
      desc: '本波偷金收益 +35%，击杀爆出丰厚赏金',
      color: '#fef08a',
    },
  },
  {
    wave: 17,
    name: '深林荆棘巨魔',
    sprite: 'creep_gnoll',
    scale: 1.1,
    themeColor: '#16a34a',
    accentColor: '#bbf7d0',
    overlay: 'bark_vines',
    buff: {
      mechanic: 'colossus',
      tag: '巨躯',
      name: '巨魔体魄',
      desc: '生命 +40%，移速 -12%，极佳的偷金活靶',
      color: '#4ade80',
    },
  },
  {
    wave: 18,
    name: '幽冥死灵骑士',
    sprite: 'boss_demon',
    scale: 1.04,
    themeColor: '#64748b',
    accentColor: '#cbd5e1',
    overlay: 'bone_shield',
    buff: {
      mechanic: 'bone_guard',
      tag: '物抗骨',
      name: '冥铁重盾',
      desc: '护甲大幅提高，但受到法术伤害 +25%',
      color: '#94a3b8',
    },
  },
  {
    wave: 19,
    name: '极光水晶傀儡',
    sprite: 'beast_mammoth',
    scale: 0.94,
    themeColor: '#22d3ee',
    accentColor: '#cffafe',
    overlay: 'crystal_back',
    buff: {
      mechanic: 'barrier',
      tag: '护盾',
      name: '极光折射盾',
      desc: '开局自带 15% 最大生命吸收护盾',
      color: '#22d3ee',
    },
  },
  {
    wave: 20,
    name: '冰封巨牙战象',
    bossName: '[首领] 凛冬冰霜霸主',
    sprite: 'beast_mammoth',
    bossSprite: 'beast_mammoth',
    scale: 1.18,
    themeColor: '#0ea5e9',
    accentColor: '#bae6fd',
    overlay: 'frost_spikes',
    buff: {
      mechanic: 'spell_ward',
      tag: '魔抗鳞',
      name: '寒霜魔抗皮',
      desc: '受到法术波与法术技能伤害 -25%',
      color: '#38bdf8',
    },
  },
  {
    wave: 21,
    name: '裂谷影刃刺客',
    sprite: 'creep_gnoll',
    scale: 0.86,
    themeColor: '#c026d3',
    accentColor: '#f5d0fe',
    overlay: 'blade_mantle',
    buff: {
      mechanic: 'phantom',
      tag: '幻影',
      name: '影遁残像',
      desc: '15% 概率闪避伤害（依然正常产出偷金！）',
      color: '#e879f9',
    },
  },
  {
    wave: 22,
    name: '深渊毒液寡妇',
    sprite: 'creep_gnoll',
    scale: 0.93,
    themeColor: '#65a30d',
    accentColor: '#bef264',
    overlay: 'spider_legs',
    buff: {
      mechanic: 'swarm',
      tag: '蜂拥',
      name: '毒蛛潮涌',
      desc: '出怪更密集，瞬间铺满跑道',
      color: '#a3e635',
    },
  },
  {
    wave: 23,
    name: '黑铁攻城巨兽',
    sprite: 'beast_mammoth',
    scale: 1.15,
    themeColor: '#78716c',
    accentColor: '#e7e5e4',
    overlay: 'stone_armor',
    buff: {
      mechanic: 'ironclad',
      tag: '铁甲',
      name: '攻城重钢甲',
      desc: '高额护甲减免，考验破甲波与暴击',
      color: '#d6d3d1',
    },
  },
  {
    wave: 24,
    name: '焚天炼狱火灵',
    sprite: 'boss_demon',
    scale: 0.98,
    themeColor: '#ea580c',
    accentColor: '#ffedd5',
    overlay: 'magma_core',
    buff: {
      mechanic: 'ember',
      tag: '余烬',
      name: '火灵爆燃',
      desc: '阵亡引燃余烬，令周围怪物移速 +20%',
      color: '#fb923c',
    },
  },
  {
    wave: 25,
    name: '虚空恐惧卫士',
    bossName: '[首领] 虚空裂隙恐惧王',
    sprite: 'boss_demon',
    bossSprite: 'boss_demon',
    scale: 1.14,
    themeColor: '#7c3aed',
    accentColor: '#ddd6fe',
    overlay: 'void_wings',
    buff: {
      mechanic: 'barrier',
      tag: '护盾',
      name: '虚空暗能壁',
      desc: '开局自带 15% 最大生命吸收护盾',
      color: '#a78bfa',
    },
  },
  {
    wave: 26,
    name: '秘法星界先知',
    sprite: 'boss_demon',
    scale: 0.97,
    themeColor: '#2563eb',
    accentColor: '#bfdbfe',
    overlay: 'arcane_halo',
    buff: {
      mechanic: 'regen',
      tag: '再生',
      name: '星辉涌流',
      desc: '每秒回复 2% 最大生命值',
      color: '#60a5fa',
    },
  },
  {
    wave: 27,
    name: '腐化沼泽巨怪',
    sprite: 'beast_mammoth',
    scale: 1.16,
    themeColor: '#059669',
    accentColor: '#a7f3d0',
    overlay: 'plague_cloud',
    buff: {
      mechanic: 'colossus',
      tag: '巨躯',
      name: '沼泽庞躯',
      desc: '生命 +40%，移速 -12%，极适合狂偷金币',
      color: '#34d399',
    },
  },
  {
    wave: 28,
    name: '秘银蒸汽机兵',
    sprite: 'boss_demon',
    scale: 1.06,
    themeColor: '#d97706',
    accentColor: '#fef3c7',
    overlay: 'mech_gears',
    buff: {
      mechanic: 'swift',
      tag: '疾行',
      name: '超频蒸汽阀',
      desc: '移动速度 +22%，齿轮高速冲锋',
      color: '#fbbf24',
    },
  },
  {
    wave: 29,
    name: '血月狼人狂徒',
    sprite: 'creep_gnoll',
    scale: 1.01,
    themeColor: '#dc2626',
    accentColor: '#fecaca',
    overlay: 'horned_helm',
    buff: {
      mechanic: 'frenzy',
      tag: '狂怒',
      name: '血月狂化',
      desc: '生命低于 40% 时移速 +35% 并爆发红光',
      color: '#f87171',
    },
  },
  {
    wave: 30,
    name: '黄金圣殿守卫',
    bossName: '[首领] 黄金圣殿泰坦王',
    sprite: 'beast_mammoth',
    bossSprite: 'beast_mammoth',
    scale: 1.22,
    themeColor: '#eab308',
    accentColor: '#fef08a',
    overlay: 'war_crown',
    buff: {
      mechanic: 'treasure',
      tag: '藏宝',
      name: '圣殿宝库辉',
      desc: '本波偷金收益 +35%，黄金瀑布倾泻！',
      color: '#fde047',
    },
  },
  {
    wave: 31,
    name: '幽魂白骨魔将',
    sprite: 'boss_demon',
    scale: 1.07,
    themeColor: '#94a3b8',
    accentColor: '#f1f5f9',
    overlay: 'bone_shield',
    buff: {
      mechanic: 'bone_guard',
      tag: '物抗骨',
      name: '白骨冥甲',
      desc: '护甲额外提高，但受到法术伤害 +25%',
      color: '#e2e8f0',
    },
  },
  {
    wave: 32,
    name: '紫晶裂地巨兽',
    sprite: 'beast_mammoth',
    scale: 1.2,
    themeColor: '#9333ea',
    accentColor: '#f3e8ff',
    overlay: 'crystal_back',
    buff: {
      mechanic: 'spell_ward',
      tag: '魔抗鳞',
      name: '紫晶魔抗棱',
      desc: '受到法术波与法术技能伤害 -25%',
      color: '#c084fc',
    },
  },
  {
    wave: 33,
    name: '苍穹霜龙幼体',
    sprite: 'boss_demon',
    scale: 1.09,
    themeColor: '#0284c7',
    accentColor: '#e0f2fe',
    overlay: 'frost_spikes',
    buff: {
      mechanic: 'phantom',
      tag: '幻影',
      name: '霜雾偏折',
      desc: '15% 概率闪避伤害（闪避依然被偷金！）',
      color: '#7dd3fc',
    },
  },
  {
    wave: 34,
    name: '地狱火陨石傀',
    sprite: 'beast_mammoth',
    scale: 1.18,
    themeColor: '#c2410c',
    accentColor: '#fed7aa',
    overlay: 'magma_core',
    buff: {
      mechanic: 'ember',
      tag: '余烬',
      name: '陨火殉爆',
      desc: '阵亡触发余烬波，周围怪物加速 2.5s',
      color: '#fb923c',
    },
  },
  {
    wave: 35,
    name: '堕落翼魔统领',
    bossName: '[首领] 堕落暗翼大恶魔',
    sprite: 'boss_demon',
    bossSprite: 'boss_demon',
    scale: 1.24,
    themeColor: '#be123c',
    accentColor: '#fda4af',
    overlay: 'void_wings',
    buff: {
      mechanic: 'frenzy',
      tag: '狂怒',
      name: '堕翼狂飙',
      desc: '残血(<40%)时触发狂怒，移速 +35%',
      color: '#fb7185',
    },
  },
  {
    wave: 36,
    name: '星陨大魔导师',
    sprite: 'boss_demon',
    scale: 1.08,
    themeColor: '#4f46e5',
    accentColor: '#e0e7ff',
    overlay: 'arcane_halo',
    buff: {
      mechanic: 'barrier',
      tag: '护盾',
      name: '星陨法力盾',
      desc: '开局自带 15% 最大生命吸收护盾',
      color: '#818cf8',
    },
  },
  {
    wave: 37,
    name: '剧毒深渊蝎皇',
    sprite: 'beast_mammoth',
    scale: 1.16,
    themeColor: '#4d7c0f',
    accentColor: '#d9f99d',
    overlay: 'spider_legs',
    buff: {
      mechanic: 'swarm',
      tag: '蜂拥',
      name: '蝎群奔袭',
      desc: '出怪更紧凑，压迫感十足',
      color: '#a3e635',
    },
  },
  {
    wave: 38,
    name: '黑曜泰坦战傀',
    sprite: 'beast_mammoth',
    scale: 1.26,
    themeColor: '#475569',
    accentColor: '#fde047',
    overlay: 'mech_gears',
    buff: {
      mechanic: 'ironclad',
      tag: '铁甲',
      name: '黑曜泰坦壁',
      desc: '极高护甲防护，需高破甲或法术清场',
      color: '#facc15',
    },
  },
  {
    wave: 39,
    name: '混沌劫掠魔将',
    sprite: 'boss_demon',
    scale: 1.18,
    themeColor: '#db2777',
    accentColor: '#fbcfe8',
    overlay: 'blade_mantle',
    buff: {
      mechanic: 'regen',
      tag: '再生',
      name: '混沌血愈',
      desc: '每秒回复 2% 最大生命值，韧性极强',
      color: '#f472b6',
    },
  },
  {
    wave: 40,
    name: '灭世深渊近卫',
    bossName: '[终极魔王] 灭世深渊领主',
    sprite: 'boss_demon',
    bossSprite: 'beast_mammoth',
    scale: 1.35,
    themeColor: '#ef4444',
    accentColor: '#fef08a',
    overlay: 'abyss_crown',
    buff: {
      mechanic: 'colossus',
      tag: '巨躯',
      name: '灭世魔王威压',
      desc: '终极巨躯：生命 +40% & 移速 -12%，决战时刻！',
      color: '#fef08a',
    },
  },
];

export function getWaveDefinition(wave: number): WaveDefinition {
  const safeWave = Math.max(1, Math.floor(wave));
  if (safeWave <= WAVE_CATALOG.length) {
    return WAVE_CATALOG[safeWave - 1];
  }
  const base = WAVE_CATALOG[(safeWave - 1) % WAVE_CATALOG.length];
  const cycle = Math.floor((safeWave - 1) / WAVE_CATALOG.length) + 1;
  return {
    ...base,
    wave: safeWave,
    name: `无尽${cycle}·${base.name}`,
    bossName: base.bossName ? `无尽${cycle}·${base.bossName}` : `[无尽首领] ${base.name}`,
  };
}
