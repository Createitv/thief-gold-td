import type { MonsterSpecies, SpriteKey } from './types';

export type WaveBuffMechanic =
  | 'split'       // slime: death split into 2 nimble mini-slimes
  | 'treasure'    // goblin: bonus stolen gold + bonus kill gold
  | 'heal_pulse'  // treant: heals nearby creeps 5% MaxHP every 2.5s
  | 'front_shield'// golem: blocks 65% of white basic-attack damage
  | 'venom_sprint'// spider: below 50% HP gains +45% move speed
  | 'undying'     // skeleton: first fatal blow locks at 1 HP invulnerable for 1.0s
  | 'airborne'    // gargoyle: flying, 50% slow resist & 18% basic dodge
  | 'shadow_blink'// assassin: below 65% HP teleports +0.08 forward along track
  | 'ember'       // magma: explodes on death giving nearby creeps +30% speed for 2.5s
  | 'glacial'     // mammoth: spawns with 30% MaxHP blue ice shield bar
  | 'arcane_ward' // necromancer: every 3.5s grants nearby creeps 20% MaxHP absorb shield
  | 'overdrive';  // mech: past 50% track activates red siren & +35% speed/armor

export interface WaveBuffDef {
  mechanic: WaveBuffMechanic;
  tag: string;       // Short 2-4 char tag for HUD pill
  name: string;      // Unique thematic buff name per wave
  desc: string;      // Full combat tooltip
  color: string;     // Tag text/glow color
}

export interface WaveDefinition {
  wave: number;
  name: string;        // Unique creep name for this wave
  bossName?: string;   // Dedicated Boss name on waves 5, 10, ..., 40
  species: MonsterSpecies;
  bossSpecies?: MonsterSpecies;
  sprite: SpriteKey;
  bossSprite?: SpriteKey;
  scale: number;       // 0.88 .. 1.32
  themeColor: string;  // Primary species body/aura tint
  accentColor: string; // Highlight/trim color
  buff: WaveBuffDef;
}

const SPECIES_BUFFS: Record<MonsterSpecies, WaveBuffDef> = {
  slime: {
    mechanic: 'split',
    tag: '死亡分裂',
    name: '魔晶分裂',
    desc: '阵亡时在原地分裂为 2 只敏捷迷你史莱姆（推荐⚡雷电塔清场！）',
    color: '#38bdf8',
  },
  goblin: {
    mechanic: 'treasure',
    tag: '盗金狂飙',
    name: '满袋金砖',
    desc: '移速较快但偷金 +40% 且击杀额外爆金',
    color: '#fde047',
  },
  treant: {
    mechanic: 'heal_pulse',
    tag: '森愈脉冲',
    name: '古树愈合环',
    desc: '每 2.5s 释放绿色森林脉冲，为周围友军回复 5% 最大生命',
    color: '#4ade80',
  },
  golem: {
    mechanic: 'front_shield',
    tag: '巨盾格挡',
    name: '花岗岩塔盾',
    desc: '格挡 65% 白字普攻伤害！快切【破甲裁决/敏捷波/💥碎甲重炮塔】',
    color: '#cbd5e1',
  },
  spider: {
    mechanic: 'venom_sprint',
    tag: '毒血狂奔',
    name: '剧毒疾走',
    desc: '生命低于 50% 时爆发毒液冲刺，移速 +45%！',
    color: '#a3e635',
  },
  skeleton: {
    mechanic: 'undying',
    tag: '不屈骸骨',
    name: '魂火锁血',
    desc: '首次致命伤锁定 1 HP 并无敌 1.0s（青色魂火护体）',
    color: '#22d3ee',
  },
  gargoyle: {
    mechanic: 'airborne',
    tag: '浮空石翼',
    name: '制空掠影',
    desc: '飞行单位：减速抗性 50% 且 18% 概率闪避白字攻击',
    color: '#c084fc',
  },
  assassin: {
    mechanic: 'shadow_blink',
    tag: '暗影突进',
    name: '虚空影步',
    desc: '生命低于 65% 时化作紫烟向前瞬移 4.5% 跑道（落地短暂停顿）！',
    color: '#e879f9',
  },
  magma: {
    mechanic: 'ember',
    tag: '亡语爆燃',
    name: '熔核殉爆',
    desc: '阵亡引爆火焰光环，令周围怪物 2.5s 内移速 +30%',
    color: '#fb923c',
  },
  mammoth: {
    mechanic: 'glacial',
    tag: '寒霜冰盾',
    name: '重甲冰壁',
    desc: '出生自带 30% 最大生命的蓝色冰晶护盾（💥重炮塔3倍破盾！）',
    color: '#7dd3fc',
  },
  necromancer: {
    mechanic: 'arcane_ward',
    tag: '暗金结界',
    name: '祭司护盾阵',
    desc: '每 3.5s 为周围怪物施加 20% 最大生命的吸收护盾',
    color: '#facc15',
  },
  mech: {
    mechanic: 'overdrive',
    tag: '过载冲门',
    name: '蒸汽红警',
    desc: '行进过半(50%)后亮起红灯警报：移速与护甲双双 +35%！',
    color: '#f87171',
  },
};

interface WaveSpecSeed {
  name: string;
  species: MonsterSpecies;
  themeColor: string;
  accentColor: string;
  scale: number;
  bossName?: string;
  bossSpecies?: MonsterSpecies;
}

// 40 distinct waves: Waves 1-12 introduce ALL 12 species one by one; Waves 13-40 pair varied
// sub-palettes/scales with zero adjacent duplicate species!
const WAVE_SEEDS: ReadonlyArray<WaveSpecSeed> = [
  // W1 - W12: All 12 Species Showcase!
  { name: '弹跳魔晶史莱姆', species: 'slime', themeColor: '#06b6d4', accentColor: '#a5f3fc', scale: 0.94 },
  { name: '背袋盗金哥布林', species: 'goblin', themeColor: '#eab308', accentColor: '#fef08a', scale: 0.92 },
  { name: '腐木古树妖', species: 'treant', themeColor: '#16a34a', accentColor: '#86efac', scale: 1.04 },
  { name: '花岗岩巨盾傀儡', species: 'golem', themeColor: '#64748b', accentColor: '#38bdf8', scale: 1.08 },
  {
    name: '幽暗八足毒蛛',
    species: 'spider',
    themeColor: '#84cc16',
    accentColor: '#d9f99d',
    scale: 0.98,
    bossName: '[首领] 剧毒熔岩巨盾领主',
    bossSpecies: 'golem',
  },
  { name: '不屈骷髅死士', species: 'skeleton', themeColor: '#22d3ee', accentColor: '#f8fafc', scale: 0.98 },
  { name: '深渊双翼石像鬼', species: 'gargoyle', themeColor: '#a855f7', accentColor: '#e9d5ff', scale: 1.02 },
  { name: '虚空暗影刺客', species: 'assassin', themeColor: '#c026d3', accentColor: '#f5d0fe', scale: 0.95 },
  { name: '熔火狂暴元素', species: 'magma', themeColor: '#f97316', accentColor: '#fef08a', scale: 1.05 },
  {
    name: '寒霜重甲巨兽',
    species: 'mammoth',
    themeColor: '#0ea5e9',
    accentColor: '#bae6fd',
    scale: 1.16,
    bossName: '[首领] 极寒巨牙暴君',
    bossSpecies: 'mammoth',
  },
  { name: '暗金护盾祭司', species: 'necromancer', themeColor: '#d97706', accentColor: '#fde68a', scale: 1.04 },
  { name: '蒸汽齿轮战车', species: 'mech', themeColor: '#ca8a04', accentColor: '#fef08a', scale: 1.12 },

  // W13 - W24: Evolved Sub-Palettes & Combinations (zero adjacent repeats!)
  { name: '翡翠毒晶史莱姆', species: 'slime', themeColor: '#10b981', accentColor: '#a7f3d0', scale: 0.98 },
  { name: '血棘远古树人', species: 'treant', themeColor: '#dc2626', accentColor: '#fca5a5', scale: 1.08 },
  {
    name: '绯红影刃刺客',
    species: 'assassin',
    themeColor: '#e11d48',
    accentColor: '#fecdd3',
    scale: 1.0,
    bossName: '[首领] 绯红熔核大魔王',
    bossSpecies: 'magma',
  },
  { name: '黄金宝库哥布林', species: 'goblin', themeColor: '#f59e0b', accentColor: '#fef9c3', scale: 0.96 },
  { name: '黑曜石盾泰坦', species: 'golem', themeColor: '#475569', accentColor: '#facc15', scale: 1.14 },
  { name: '冥火白骨魔将', species: 'skeleton', themeColor: '#6366f1', accentColor: '#e0e7ff', scale: 1.04 },
  { name: '猩红夜翼石像鬼', species: 'gargoyle', themeColor: '#be123c', accentColor: '#fda4af', scale: 1.06 },
  {
    name: '剧毒寡妇蛛皇',
    species: 'spider',
    themeColor: '#65a30d',
    accentColor: '#fef08a',
    scale: 1.08,
    bossName: '[首领] 深渊蛛后·阿克夏',
    bossSpecies: 'spider',
  },
  { name: '炼狱黑曜火灵', species: 'magma', themeColor: '#ea580c', accentColor: '#fed7aa', scale: 1.09 },
  { name: '星界暗金大祭司', species: 'necromancer', themeColor: '#7c3aed', accentColor: '#fde047', scale: 1.08 },
  { name: '玄冰长牙战象', species: 'mammoth', themeColor: '#0284c7', accentColor: '#e0f2fe', scale: 1.2 },
  { name: '秘银重装蒸汽机', species: 'mech', themeColor: '#94a3b8', accentColor: '#38bdf8', scale: 1.16 },

  // W25 - W40: Abyssal / Imperial High-Tier Variants
  {
    name: '紫晶虚空史莱姆',
    species: 'slime',
    themeColor: '#9333ea',
    accentColor: '#f3e8ff',
    scale: 1.04,
    bossName: '[首领] 虚空裂隙石像王',
    bossSpecies: 'gargoyle',
  },
  { name: '幽魂斩首死士', species: 'skeleton', themeColor: '#0d9488', accentColor: '#99f6e4', scale: 1.07 },
  { name: '腐化深渊古树', species: 'treant', themeColor: '#059669', accentColor: '#6ee7b7', scale: 1.15 },
  { name: '暗影裂魂刺客', species: 'assassin', themeColor: '#7e22ce', accentColor: '#f0abfc', scale: 1.03 },
  { name: '赤铜攻城战车', species: 'mech', themeColor: '#b45309', accentColor: '#fde047', scale: 1.19 },
  {
    name: '皇家劫掠哥布林',
    species: 'goblin',
    themeColor: '#facc15',
    accentColor: '#ffffff',
    scale: 1.02,
    bossName: '[首领] 黄金圣殿巨神兵',
    bossSpecies: 'mech',
  },
  { name: '白金盾壁魔傀', species: 'golem', themeColor: '#94a3b8', accentColor: '#fef08a', scale: 1.18 },
  { name: '深渊毒腺魔蛛', species: 'spider', themeColor: '#4d7c0f', accentColor: '#bef264', scale: 1.08 },
  { name: '星陨诅咒祭司', species: 'necromancer', themeColor: '#4f46e5', accentColor: '#fef08a', scale: 1.1 },
  { name: '陨星焚天元素', species: 'magma', themeColor: '#dc2626', accentColor: '#fef08a', scale: 1.14 },
  {
    name: '堕落翼魔统领',
    species: 'gargoyle',
    themeColor: '#9f1239',
    accentColor: '#fecdd3',
    scale: 1.16,
    bossName: '[首领] 堕落暗金死灵皇',
    bossSpecies: 'necromancer',
  },
  { name: '极光冰晶战象', species: 'mammoth', themeColor: '#06b6d4', accentColor: '#cffafe', scale: 1.24 },
  { name: '熔晶分裂母体', species: 'slime', themeColor: '#f43f5e', accentColor: '#fecdd3', scale: 1.1 },
  { name: '黑曜泰坦战车', species: 'mech', themeColor: '#475569', accentColor: '#facc15', scale: 1.24 },
  { name: '混沌不朽骨王卫', species: 'skeleton', themeColor: '#db2777', accentColor: '#fbcfe8', scale: 1.15 },
  {
    name: '灭世深渊近卫',
    species: 'magma',
    themeColor: '#ef4444',
    accentColor: '#fef08a',
    scale: 1.22,
    bossName: '[终极魔王] 灭世深渊泰坦皇',
    bossSpecies: 'golem',
  },
];

export const WAVE_CATALOG: ReadonlyArray<WaveDefinition> = WAVE_SEEDS.map((seed, idx) => ({
  wave: idx + 1,
  name: seed.name,
  bossName: seed.bossName,
  species: seed.species,
  bossSpecies: seed.bossSpecies ?? seed.species,
  sprite: 'creep_gnoll',
  bossSprite: 'boss_demon',
  scale: seed.scale,
  themeColor: seed.themeColor,
  accentColor: seed.accentColor,
  buff: SPECIES_BUFFS[seed.species],
}));

export interface AbyssRankInfo {
  tier: 0 | 1 | 2 | 3 | 4;
  prefix: string;
  label: string;
  color: string;
}

export function getAbyssRankInfo(wave: number): AbyssRankInfo {
  if (wave <= 40) return { tier: 0, prefix: '', label: '', color: '#94a3b8' };
  if (wave <= 49) return { tier: 1, prefix: '深渊I阶·', label: '深渊I阶', color: '#c084fc' };
  if (wave <= 59) return { tier: 2, prefix: '魔化II阶·', label: '魔化II阶', color: '#f43f5e' };
  if (wave <= 69) return { tier: 3, prefix: '混沌III阶·', label: '混沌III阶', color: '#fb923c' };
  return { tier: 4, prefix: '终焉不朽·', label: '终焉不朽', color: '#ef4444' };
}

export function getWaveDefinition(wave: number): WaveDefinition {
  const safeWave = Math.max(1, Math.floor(wave));
  if (safeWave <= WAVE_CATALOG.length) {
    return WAVE_CATALOG[safeWave - 1];
  }
  const base = WAVE_CATALOG[(safeWave - 1) % WAVE_CATALOG.length];
  const rank = getAbyssRankInfo(safeWave);
  return {
    ...base,
    wave: safeWave,
    scale: Number((base.scale * (1 + rank.tier * 0.05)).toFixed(2)),
    name: `${rank.prefix}${base.name}`,
    bossName: base.bossName ? `${rank.prefix}${base.bossName}` : `${rank.prefix}[深渊首领] ${base.name}`,
  };
}
