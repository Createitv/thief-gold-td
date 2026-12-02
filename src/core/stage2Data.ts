import type {
  AmpTechKey,
  BossPerkId,
  EquipKind,
  EquipTier,
  EquipmentInstance,
  GachaRarity,
  LuckyStatKey,
  PhantomBeastId,
  SacredAffix,
  TalentId,
  TianShuSkillId,
  TreasureId,
  TrialId,
} from './types';

// ============================================================
// Module 7: Amp Tech (增幅科技) & TianShu (天书修士)
// ============================================================
export interface AmpTechConfig {
  key: AmpTechKey;
  branch: 'phys' | 'magic' | 'common';
  name: string;
  perLvPct: number; // e.g. 0.15 = +15%
  baseCost: number;
  stepCost: number;
  iconKey: string;
  desc: string;
}

export const AMP_TECH_CONFIGS: ReadonlyArray<AmpTechConfig> = [
  {
    key: 'physDmg',
    branch: 'phys',
    name: '物理伤害增幅',
    perLvPct: 0.15,
    baseCost: 800_000,
    stepCost: 1_200_000,
    iconKey: 'judgement_cannon',
    desc: '物理伤害 +15%/级',
  },
  {
    key: 'physCritDmg',
    branch: 'phys',
    name: '物理暴击伤害',
    perLvPct: 0.25,
    baseCost: 800_000,
    stepCost: 1_200_000,
    iconKey: 'gale_blade',
    desc: '物理暴伤 +25%/级',
  },
  {
    key: 'agiWaveDmg',
    branch: 'phys',
    name: '敏捷波专项加成',
    perLvPct: 0.1,
    baseCost: 1_200_000,
    stepCost: 1_800_000,
    iconKey: 'ring_agi',
    desc: '敏捷能量波 +10%/级',
  },
  {
    key: 'magicDmg',
    branch: 'magic',
    name: '法术伤害增幅',
    perLvPct: 0.15,
    baseCost: 800_000,
    stepCost: 1_200_000,
    iconKey: 'arcane_wand',
    desc: '法术伤害 +15%/级',
  },
  {
    key: 'magicCritDmg',
    branch: 'magic',
    name: '法术暴击伤害',
    perLvPct: 0.25,
    baseCost: 800_000,
    stepCost: 1_200_000,
    iconKey: 'magic_blade',
    desc: '法术暴伤 +25%/级',
  },
  {
    key: 'intWaveDmg',
    branch: 'magic',
    name: '智力波专项加成',
    perLvPct: 0.1,
    baseCost: 1_200_000,
    stepCost: 1_800_000,
    iconKey: 'ring_int',
    desc: '智力能量波 +10%/级',
  },
  {
    key: 'basicAtkDmg',
    branch: 'common',
    name: '普攻伤害增幅',
    perLvPct: 0.2,
    baseCost: 800_000,
    stepCost: 1_200_000,
    iconKey: 'orb_temper',
    desc: '仅提白字打怪伤+20%/级，不增偷金',
  },
];

export function getAmpTechCost(key: AmpTechKey, nextLv: number): number {
  const cfg = AMP_TECH_CONFIGS.find((c) => c.key === key)!;
  const linear = cfg.baseCost + (nextLv - 1) * cfg.stepCost;
  if (nextLv <= 6) return linear;
  return Math.round(linear * Math.pow(1.22, nextLv - 6));
}

export interface TianShuSkillConfig {
  id: TianShuSkillId;
  name: string;
  damageType: 'phys' | 'magic';
  statSource: 'agi' | 'int';
  coeff: number;
  color: string;
  desc: string;
  iconKey: string;
}

export const TIANSHU_COMPREHEND_COST = 100; // 100 水晶
export function getTianShuUpgradeCost(currentLv: number): number {
  // 700 + (lv - 1) * 300 水晶
  return 700 + Math.max(0, currentLv - 1) * 300;
}

export const TIANSHU_SKILLS: ReadonlyArray<TianShuSkillConfig> = [
  {
    id: 'purple_chain',
    name: '紫电连锁',
    damageType: 'phys',
    statSource: 'agi',
    coeff: 25,
    color: '#c084fc',
    desc: '15%触发：连锁5目标，造成 敏捷×25×等级 物理伤害(可暴击)',
    iconKey: 'storm',
  },
  {
    id: 'sword_slash',
    name: '剑气裂空',
    damageType: 'phys',
    statSource: 'agi',
    coeff: 40,
    color: '#22d3ee',
    desc: '15%触发：穿透青金剑气波，造成 敏捷×40×等级 物理伤害(可暴击)',
    iconKey: 'gale_blade',
  },
  {
    id: 'arcane_meteor',
    name: '奥术星落',
    damageType: 'magic',
    statSource: 'int',
    coeff: 35,
    color: '#a855f7',
    desc: '15%触发：奥术陨星范围轰炸，造成 智力×35×等级 法术伤害(可暴击)',
    iconKey: 'arcane_wand',
  },
  {
    id: 'frost_nova',
    name: '玄冰新星',
    damageType: 'magic',
    statSource: 'int',
    coeff: 25,
    color: '#38bdf8',
    desc: '15%触发：冰霜新星范围爆发，造成 智力×25×等级 法术伤害+1.5s减速',
    iconKey: 'frost',
  },
];

// ============================================================
// Module 9: 11 Quality Tiers + All 11 Authentic Equipments
// ============================================================
export interface EquipTierMeta {
  index: number; // 0..10
  code: EquipTier;
  label: string;
  color: string;
  border: string;
  bg: string;
  glow: string;
  /** Anchored to GDD: N=1 .. 圣级=2048 so 敏捷手镯 N(800/0.4) -> 圣级(1,638,400 / 819.2)! */
  flatMult: number;
  /** Balanced exponential multiplier for % stats so N..圣级 scales smoothly without overflow */
  pctMult: number;
}

export const EQUIP_TIERS: ReadonlyArray<EquipTierMeta> = [
  { index: 0, code: 'N', label: 'N', color: '#cbd5e1', border: '#64748b', bg: '#1e293b', glow: 'none', flatMult: 1, pctMult: 1 },
  { index: 1, code: 'R', label: 'R', color: '#86efac', border: '#22c55e', bg: '#10281b', glow: '0 0 6px rgba(34,197,94,0.35)', flatMult: 2, pctMult: 1.5 },
  { index: 2, code: 'SR', label: 'SR', color: '#7dd3fc', border: '#38bdf8', bg: '#0c2438', glow: '0 0 8px rgba(56,189,248,0.45)', flatMult: 4, pctMult: 2.2 },
  { index: 3, code: 'SSR', label: 'SSR', color: '#d8b4fe', border: '#a855f7', bg: '#26123a', glow: '0 0 9px rgba(168,85,247,0.55)', flatMult: 8, pctMult: 3.2 },
  { index: 4, code: 'SS', label: 'SS', color: '#f9a8d4', border: '#ec4899', bg: '#381026', glow: '0 0 10px rgba(236,72,153,0.55)', flatMult: 32, pctMult: 4.5 },
  { index: 5, code: 'UR', label: 'UR', color: '#fca5a5', border: '#ef4444', bg: '#3b1114', glow: '0 0 11px rgba(239,68,68,0.65)', flatMult: 64, pctMult: 6.5 },
  { index: 6, code: 'X', label: 'X', color: '#fdba74', border: '#f97316', bg: '#3b1d0b', glow: '0 0 12px rgba(249,115,22,0.7)', flatMult: 128, pctMult: 9.0 },
  { index: 7, code: 'Y', label: 'Y', color: '#fde047', border: '#eab308', bg: '#362a09', glow: '0 0 12px rgba(234,179,8,0.75)', flatMult: 256, pctMult: 12.5 },
  { index: 8, code: 'Z', label: 'Z', color: '#5eead4', border: '#14b8a6', bg: '#0b2d2b', glow: '0 0 13px rgba(20,184,166,0.8)', flatMult: 512, pctMult: 17.5 },
  { index: 9, code: 'Z+', label: 'Z+', color: '#f0abfc', border: '#e879f9', bg: '#340e3d', glow: '0 0 14px rgba(232,121,249,0.85)', flatMult: 1024, pctMult: 24.0 },
  { index: 10, code: '圣级', label: '圣级', color: '#fef08a', border: '#facc15', bg: '#422006', glow: '0 0 18px rgba(250,204,21,0.95)', flatMult: 2048, pctMult: 36.0 },
];

export const EQUIP_BUY_N_COST = 25_000; // 2.5万 (smooth early Minute 1-2 draws & 3-in-1 merges!)
export const EQUIP_BUY_R_COST = 150_000; // 15万
export const EQUIP_BUY_Y_COST = 50_000_000_000; // 500亿
export const EQUIP_REFORGE_COST = 100_000; // 10万
export const EQUIP_SAINT_COST = 1_000_000_000_000_000; // 1,000兆金币 = 1e15
export const EQUIP_DEVOUR_MAX = 9;
export const EQUIP_AUTO_SORT_INTERVAL = 10; // 10s

export interface EquipDef {
  kind: EquipKind;
  name: string;
  faction: '发育通用' | '黑色·打钱' | '黑色·清兵' | '红色·敏捷' | '蓝色·智力';
  factionColor: string;
  iconKey: string;
  desc: string;
}

export const EQUIP_DEFS: ReadonlyArray<EquipDef> = [
  { kind: 'orb_verdant', name: '绿荫宝珠', faction: '发育通用', factionColor: '#4ade80', iconKey: 'orb_verdant', desc: '每秒木材 + 普攻得木' },
  { kind: 'ring_str', name: '力量之戒', faction: '黑色·打钱', factionColor: '#fbbf24', iconKey: 'ring_str', desc: '高额固定力量(直涨偷金)' },
  { kind: 'orb_omni', name: '万象宝珠', faction: '黑色·打钱', factionColor: '#fde047', iconKey: 'orb_omni', desc: '力量百分比加成%' },
  { kind: 'orb_temper', name: '淬炼宝珠', faction: '黑色·清兵', factionColor: '#fb923c', iconKey: 'orb_temper', desc: '普攻伤害增幅%(不增偷金)' },
  { kind: 'ring_agi', name: '敏捷之戒', faction: '红色·敏捷', factionColor: '#fb7185', iconKey: 'ring_agi', desc: '高额固定敏捷' },
  { kind: 'bracelet_agi', name: '敏捷手镯', faction: '红色·敏捷', factionColor: '#f43f5e', iconKey: 'gloves', desc: '高额攻击力 + 每秒敏捷' },
  { kind: 'crimson_gem', name: '红粹宝石', faction: '红色·敏捷', factionColor: '#ef4444', iconKey: 'crimson_gem', desc: '高额敏捷百分比%(X阶起飞)' },
  { kind: 'judgement_cannon', name: '裁决火炮', faction: '红色·敏捷', factionColor: '#f97316', iconKey: 'judgement_cannon', desc: '高额物理伤害增幅%' },
  { kind: 'gale_blade', name: '狂风之刃', faction: '红色·敏捷', factionColor: '#fda4af', iconKey: 'gale_blade', desc: '高额物理暴击伤害%' },
  { kind: 'arcane_wand', name: '魔杖', faction: '蓝色·智力', factionColor: '#38bdf8', iconKey: 'arcane_wand', desc: '高额法术增伤% + 智力' },
  { kind: 'magic_blade', name: '魔刃', faction: '蓝色·智力', factionColor: '#818cf8', iconKey: 'magic_blade', desc: '高额法术暴伤%(Z+附秒木)' },
];

export interface EquipStatBonuses {
  flatAtk: number;
  flatStr: number;
  flatAgi: number;
  flatInt: number;
  strPct: number;
  agiPct: number;
  intPct: number;
  secWood: number;
  woodPerHit: number;
  secAgi: number;
  basicAtkDmgPct: number;
  physDmgPct: number;
  physCritDmgPct: number;
  magicDmgPct: number;
  magicCritDmgPct: number;
}

export function getEquipStats(kind: EquipKind, tierIndex: number, starLevel = 0): EquipStatBonuses {
  const tier = EQUIP_TIERS[Math.max(0, Math.min(10, tierIndex))];
  const starMult = 1 + Math.max(0, starLevel) * 0.3;
  const fm = tier.flatMult * starMult;
  const pm = tier.pctMult * starMult;

  const out: EquipStatBonuses = {
    flatAtk: 0,
    flatStr: 0,
    flatAgi: 0,
    flatInt: 0,
    strPct: 0,
    agiPct: 0,
    intPct: 0,
    secWood: 0,
    woodPerHit: 0,
    secAgi: 0,
    basicAtkDmgPct: 0,
    physDmgPct: 0,
    physCritDmgPct: 0,
    magicDmgPct: 0,
    magicCritDmgPct: 0,
  };

  switch (kind) {
    case 'orb_verdant':
      // Verdant Orb: scaling wood/sec + wood-on-hit bonus from N all the way to Saint!
      out.secWood = 2 * fm;
      out.woodPerHit = Math.max(1, Math.round(1.2 * Math.pow(1.65, tierIndex)));
      break;
    case 'ring_str':
      out.flatStr = 320 * fm;
      break;
    case 'orb_omni':
      out.strPct = 0.08 * pm;
      break;
    case 'orb_temper':
      out.basicAtkDmgPct = 0.25 * pm;
      break;
    case 'ring_agi':
      out.flatAgi = 320 * fm;
      break;
    case 'bracelet_agi':
      // Exact GDD: [圣级]敏捷手镯 = +1,638,400 攻 / +819.2 秒敏
      out.flatAtk = 800 * fm;
      out.secAgi = 0.4 * fm;
      break;
    case 'crimson_gem':
      // Shines heavily at X+ (tier >= 6)
      out.agiPct = (tierIndex >= 6 ? 0.14 : 0.08) * pm;
      break;
    case 'judgement_cannon':
      out.physDmgPct = 0.12 * pm;
      break;
    case 'gale_blade':
      out.physCritDmgPct = 0.22 * pm;
      break;
    case 'arcane_wand':
      out.magicDmgPct = 0.12 * pm;
      out.flatInt = 220 * fm;
      break;
    case 'magic_blade':
      out.magicCritDmgPct = 0.22 * pm;
      if (tierIndex >= 9) {
        out.secWood = 0.6 * fm;
      }
      break;
  }
  return out;
}

export const SACRED_AFFIX_POOL: ReadonlyArray<SacredAffix> = [
  { type: 'gold_pct', label: '圣·偷金倍率 +60%', value: 0.6 },
  { type: 'all_stat_pct', label: '圣·全三维 +25%', value: 0.25 },
  { type: 'crit_dmg', label: '圣·双系暴伤 +180%', value: 1.8 },
  { type: 'wood_per_hit', label: '圣·普攻得木 +8', value: 8 },
  { type: 'tianshu_proc', label: '圣·天书触发 +6%', value: 0.06 },
];

const EQUIP_KIND_PRIORITY: Record<EquipKind, number> = {
  bracelet_agi: 110,
  ring_str: 105,
  ring_agi: 95,
  arcane_wand: 92,
  orb_omni: 88,
  judgement_cannon: 84,
  gale_blade: 82,
  magic_blade: 80,
  orb_temper: 76,
  crimson_gem: 74,
  orb_verdant: 70,
};

/** Composite power score used by Smart Auto-Equip & One-Tap ✨ 一键穿最强 (higher tier always wins!) */
export function getEquipPowerScore(item: EquipmentInstance): number {
  const kindBonus = EQUIP_KIND_PRIORITY[item.kind] ?? 50;
  const sacredBonus = item.sacredAffix ? 500 : 0;
  const starBonus = (item.starLevel ?? 0) * 1_800;
  return item.tierIndex * 10_000 + starBonus + kindBonus + sacredBonus;
}

export function getEquipStarForgeCost(item: EquipmentInstance): number {
  const currentStar = Math.max(0, item.starLevel ?? 0);
  const base = 8_000_000 + item.tierIndex * 4_000_000;
  return Math.round(base * Math.pow(1.35, currentStar));
}

// ============================================================
// Boss-Kill Epic Synergy Perks (12 Build-Defining Perks · W5/10/15/20/25/30/35)
// ============================================================
export interface BossPerkDef {
  id: BossPerkId;
  emoji: string;
  name: string;
  tag: string;
  color: string;
  borderColor: string;
  desc: string;
  mythic?: boolean;
}

export const BOSS_PERK_POOL: ReadonlyArray<BossPerkDef> = [
  {
    id: 'coin_ricochet',
    emoji: '🪙',
    name: '弹射金镖',
    tag: '弹幕打金',
    color: '#fef08a',
    borderColor: '#facc15',
    desc: '金币普攻命中后 35% 概率弹射周围额外 2 个敌人，全额触发偷金与伤害！',
  },
  {
    id: 'blade_storm',
    emoji: '🗡️',
    name: '万剑归宗',
    tag: '全屏飞剑',
    color: '#7dd3fc',
    borderColor: '#0ea5e9',
    desc: '每第 6 次普攻自动召唤 8 把浮游飞剑齐射全场敌人，造成 (攻击+敏捷×8) 无视护甲伤害！',
  },
  {
    id: 'thunder_judgement',
    emoji: '⚡',
    name: '九霄神雷',
    tag: '天雷破盾',
    color: '#d8b4fe',
    borderColor: '#a855f7',
    desc: '每 3.5 秒自动降下紫金神雷轰击场上血量最高目标，造成巨额无视护甲伤害并麻痹 0.8s（对护盾 3 倍伤害）！',
  },
  {
    id: 'shatter_nova',
    emoji: '❄️',
    name: '极寒碎裂',
    tag: '冰爆控场',
    color: '#67e8f9',
    borderColor: '#06b6d4',
    desc: '对处于减速状态的敌人全伤害 +45%，且被减速敌人阵亡时炸开冰霜新星减速周围敌军！',
  },
  {
    id: 'lucky_chest',
    emoji: '🎲',
    name: '欧皇暴击箱',
    tag: '抽装跳阶',
    color: '#fde047',
    borderColor: '#eab308',
    desc: '购买 N/R 装备箱有 28% 概率触发【幸运暴击跳阶】（直接跳升 1~2 个大品阶！）且抽箱价格降低 15%！',
  },
  {
    id: 'tower_plunder',
    emoji: '🏰',
    name: '副塔掠金盟约',
    tag: '城防偷金',
    color: '#fdba74',
    borderColor: '#f97316',
    desc: '北翼与南翼防御塔攻速 +40%，且防御塔每次命中也会帮小偷额外偷取 20% 金币！',
  },
  {
    id: 'combo_overdrive',
    emoji: '🔥',
    name: '连击狂热',
    tag: '暴走偷金',
    color: '#fb7185',
    borderColor: '#f43f5e',
    desc: '连击偷金加成上限从 +30% 突破至 +80%，且每次命中叠 2 层连击！',
  },
  {
    id: 'soul_harvest',
    emoji: '🩸',
    name: '噬魂成长',
    tag: '无限三维',
    color: '#f472b6',
    borderColor: '#ec4899',
    desc: '每击杀 1 只怪物永久额外 +3 全三维，击杀精英/BOSS 额外 +80 全三维！',
  },
  {
    id: 'golden_ranch',
    emoji: '🐷',
    name: '黄金牧场',
    tag: '金猪产木',
    color: '#86efac',
    borderColor: '#22c55e',
    desc: '金猪充能速度加快 35%，且攻击金猪额外窃取 +50% 木材（至少+6木/击）！',
  },
  {
    id: 'aegis_wrath',
    emoji: '🛡️',
    name: '神圣反击',
    tag: '全屏圣轰',
    color: '#fde68a',
    borderColor: '#f59e0b',
    desc: '守门圣盾冷却缩短 35%，每次释放额外对全场敌人造成 15% 当前生命神圣轰击！',
  },
  {
    id: 'twin_wave',
    emoji: '🌀',
    name: '双波共鸣',
    tag: '七道神波',
    color: '#38bdf8',
    borderColor: '#0284c7',
    desc: '敏捷物理波与智力法术波触发概率从 10% 提升至 18%，且波道数量 +2（7道齐发）！',
  },
  {
    id: 'crystal_fission',
    emoji: '💎',
    name: '晶核裂变',
    tag: '天书爆发',
    color: '#e879f9',
    borderColor: '#c026d3',
    desc: '水晶获取量 +60%，且天书修士技能冷却缩短 25%（触发频率大幅提升）！',
  },
  // 3 Mythic Infinite Perks (W45+ Abyssal Boss Draft Pool!)
  {
    id: 'shadow_clone',
    emoji: '👥',
    name: '暗金影分身',
    tag: '神话·W45+',
    color: '#fef08a',
    borderColor: '#f59e0b',
    desc: '【神话】在小偷身旁召唤暗金虚影分身，与本体同步齐射金币与能量波（65% 伤害与全额 65% 偷金！）',
    mythic: true,
  },
  {
    id: 'void_blackhole',
    emoji: '🌀',
    name: '虚空引力黑洞',
    tag: '神话·W45+',
    color: '#e879f9',
    borderColor: '#9333ea',
    desc: '【神话】每 8 秒在中路走廊生成暗紫引力黑洞，持续牵引聚怪并造成高额奥术百分比真伤！',
    mythic: true,
  },
  {
    id: 'sanctuary_laser',
    emoji: '☄️',
    name: '圣殿歼星主炮',
    tag: '神话·W45+',
    color: '#fda4af',
    borderColor: '#f43f5e',
    desc: '【神话】每 10 秒由圣殿大门沿下路发射金红歼星光束，4 倍粉碎 BOSS 护盾并贯穿造成海量真实伤害！',
    mythic: true,
  },
];

// ============================================================
// Module 10: Talents, Lucky Stats, 12:00 Treasures
// ============================================================
export interface TalentDef {
  id: TalentId;
  tier: 'T0' | 'T1';
  name: string;
  desc: string;
  color: string;
}

export const TALENT_POOL: ReadonlyArray<TalentDef> = [
  {
    id: 'qiefeng',
    tier: 'T0',
    name: '窃锋渐长',
    desc: '每累计偷金命中1,000次，永久偷金+2% & 全伤害+2%（无上限！）',
    color: '#fde047',
  },
  {
    id: 'midas',
    tier: 'T1',
    name: '点石成金',
    desc: '开局立得15万启动金，且偷金收益永久+35%',
    color: '#fbbf24',
  },
  {
    id: 'diligent',
    tier: 'T1',
    name: '天道酬勤',
    desc: '每次潜能进化返还25%木材，并每阶额外提供+4%全三维',
    color: '#4ade80',
  },
  {
    id: 'berserk',
    tier: 'T1',
    name: '狂战之血',
    desc: '基础攻速+30%，物理/法术暴击率直接+8%（可突破30%上限）',
    color: '#fb7185',
  },
];

export interface LuckyStatDef {
  key: LuckyStatKey;
  name: string;
  desc: string;
  priority: string;
  color: string;
}

export const LUCKY_STAT_DEFS: ReadonlyArray<LuckyStatDef> = [
  { key: 'secKills', name: '每秒杀敌数', desc: '+0.25 杀敌/秒', priority: '推荐①', color: '#f87171' },
  { key: 'allResPct', name: '全资源收益%', desc: '金/木/杀敌效率 +15%', priority: '推荐②', color: '#fde047' },
  { key: 'killAllStats', name: '杀敌全属性', desc: '每杀敌全三维 +8', priority: '推荐③', color: '#c084fc' },
  { key: 'secAllStats', name: '每秒全属性', desc: '每秒全三维 +14', priority: '推荐④', color: '#38bdf8' },
];

export interface TreasureDef {
  id: TreasureId;
  tier: 'T0' | 'T1';
  name: string;
  desc: string;
  color: string;
}

export const TREASURE_POOL: ReadonlyArray<TreasureDef> = [
  { id: 'pig_instant', tier: 'T0', name: '额外金猪降临', desc: '立即额外召唤 1 只无敌金猪（不消耗次数！）', color: '#fde047' },
  { id: 'gold_3x_1m', tier: 'T0', name: '黄金狂潮 (1分钟×3)', desc: '1 分钟内所有金币偷金收益 ×300%！配三猪起飞', color: '#facc15' },
  { id: 'gold_2x_2m', tier: 'T0', name: '财源滚滚 (2分钟×2)', desc: '2 分钟内所有金币偷金收益 ×200%', color: '#fbbf24' },
  { id: 'all_crit_10', tier: 'T1', name: '致命直觉', desc: '本局物理/法术暴击率永久 +10%', color: '#fb7185' },
  { id: 'total_atk_30', tier: 'T1', name: '战神之力', desc: '本局总攻击力永久 +30%（直接放大偷金与输出）', color: '#38bdf8' },
];

export const INVEST_COOLDOWN = 180; // 3:00
export const LEAP_DRAW_COOLDOWN = 180; // 3:00
export const FIRST_TREASURE_TIME = 720; // 12:00
export const TREASURE_INTERVAL = 240; // every 4 min after 12:00

// ============================================================
// Module 12: Gacha Collection, Glory Points, Beasts, Trials & Relics
// ============================================================
export interface GachaItemDef {
  id: string;
  name: string;
  rarity: GachaRarity;
  bonusText: string;
  iconKey: string;
  // Permanent meta bonus values
  baseAtk?: number;
  goldPerSec?: number;
  woodPerSec?: number;
  woodPerHit?: number;
  goldPct?: number;
  allStatPct?: number;
  critChance?: number;
  crystalBonus?: number; // Crystal Wand UR!
}

export const GLORY_VALUES: Record<GachaRarity, { first: number; dup: number; color: string; bg: string }> = {
  N: { first: 10, dup: 5, color: '#cbd5e1', bg: '#1e293b' },
  R: { first: 50, dup: 25, color: '#86efac', bg: '#10281b' },
  SR: { first: 200, dup: 100, color: '#7dd3fc', bg: '#0c2438' },
  SSR: { first: 1000, dup: 400, color: '#fde047', bg: '#3b2406' },
  UR: { first: 5000, dup: 2000, color: '#fca5a5', bg: '#450a0a' },
};

export const GACHA_ITEMS: ReadonlyArray<GachaItemDef> = [
  // N Tier (7 authentic items)
  { id: 'n_evil_power', name: '邪恶之力', rarity: 'N', bonusText: '开局每秒金币 +15', iconKey: 'orb_temper', goldPerSec: 15 },
  { id: 'n_agi_ring', name: '敏捷指环', rarity: 'N', bonusText: '开局基础攻击 +25', iconKey: 'ring_agi', baseAtk: 25 },
  { id: 'n_violet_ring', name: '紫罗兰之戒', rarity: 'N', bonusText: '开局每秒木材 +0.3', iconKey: 'ring_int', woodPerSec: 0.3 },
  { id: 'n_spyglass', name: '望远镜', rarity: 'N', bonusText: '全三维 +1%', iconKey: 'bow', allStatPct: 0.01 },
  { id: 'n_rusty_pick', name: '锈蚀矿镐', rarity: 'N', bonusText: '偷金收益 +3%', iconKey: 'gold_mine', goldPct: 0.03 },
  { id: 'n_arcane_codex', name: '秘术法典', rarity: 'N', bonusText: '双系暴击 +0.5%', iconKey: 'arcane_wand', critChance: 0.005 },
  { id: 'n_tome_energy', name: '能量之书', rarity: 'N', bonusText: '开局基础攻击 +30', iconKey: 'sword_basic', baseAtk: 30 },

  // R Tier (2 authentic items)
  { id: 'r_searing_blade', name: '灼热之刃', rarity: 'R', bonusText: '基础攻击 +120 · 偷金 +5%', iconKey: 'sword_adv', baseAtk: 120, goldPct: 0.05 },
  { id: 'r_feral_power', name: '野性力量', rarity: 'R', bonusText: '全三维 +3% · 每秒木材 +0.8', iconKey: 'claws', allStatPct: 0.03, woodPerSec: 0.8 },

  // SR Tier (2 authentic intermediate relics)
  { id: 'sr_shadow_amulet', name: '暗影护符', rarity: 'SR', bonusText: '全三维 +5% · 偷金 +8%', iconKey: 'orb_omni', allStatPct: 0.05, goldPct: 0.08 },
  { id: 'sr_runic_blade', name: '符文战刃', rarity: 'SR', bonusText: '基础攻击 +350 · 双暴 +1.5%', iconKey: 'sword_super', baseAtk: 350, critChance: 0.015 },

  // SSR Tier (5 authentic items)
  { id: 'ssr_soul_gem', name: '灵魂宝石', rarity: 'SSR', bonusText: '全三维 +10% · 每秒金币 +200', iconKey: 'crimson_gem', allStatPct: 0.1, goldPerSec: 200 },
  { id: 'ssr_moon_armor', name: '月之铠甲', rarity: 'SSR', bonusText: '基础攻击 +800 · 偷金 +15%', iconKey: 'shield', baseAtk: 800, goldPct: 0.15 },
  { id: 'ssr_buckler', name: '圆盾', rarity: 'SSR', bonusText: '每秒木材 +2.5 · 基础攻击 +500', iconKey: 'orb_verdant', woodPerSec: 2.5, baseAtk: 500 },
  { id: 'ssr_energy_axe', name: '能量战斧', rarity: 'SSR', bonusText: '基础攻击 +1,200 · 双暴 +3%', iconKey: 'sword_divine', baseAtk: 1200, critChance: 0.03 },
  { id: 'ssr_lizard_horn', name: '巨蜥硬角', rarity: 'SSR', bonusText: '全三维 +12% · 偷金 +18%', iconKey: 'judgement_cannon', allStatPct: 0.12, goldPct: 0.18 },

  // UR Tier (2 authentic core game-changers!)
  { id: 'ur_crimson_cloak', name: '赤羽披风', rarity: 'UR', bonusText: '全三维 +25% · 偷金 +40% · 普攻得木 +1', iconKey: 'gale_blade', allStatPct: 0.25, goldPct: 0.4, woodPerHit: 1 },
  { id: 'ur_crystal_wand', name: '水晶法杖', rarity: 'UR', bonusText: '全三维 +20% · 精英/BOSS额外掉+35水晶 & 每10秒+5水晶', iconKey: 'crystal', allStatPct: 0.2, crystalBonus: 35 },
];

export interface PhantomBeastDef {
  id: PhantomBeastId;
  name: string;
  unlockN: number;
  sprite: 'boss_demon' | 'beast_mammoth';
  hpScale: number;
  armor: number;
  dailyCap: number; // 8
  bonusDesc: string;
}

export const PHANTOM_BEASTS: ReadonlyArray<PhantomBeastDef> = [
  {
    id: 'boar_king',
    name: '荒原野猪王',
    unlockN: 1,
    sprite: 'boss_demon',
    hpScale: 1.0,
    armor: 25,
    dailyCap: 8,
    bonusDesc: '每次击败永久：基础攻击 +15',
  },
  {
    id: 'earth_ogre',
    name: '裂地食人魔',
    unlockN: 3,
    sprite: 'boss_demon',
    hpScale: 2.2,
    armor: 45,
    dailyCap: 8,
    bonusDesc: '每次击败永久：每秒木材 +0.2',
  },
  {
    id: 'shadow_hydra',
    name: '暗影双头龙',
    unlockN: 6,
    sprite: 'boss_demon',
    hpScale: 4.8,
    armor: 70,
    dailyCap: 8,
    bonusDesc: '每次击败永久：每秒杀敌 +0.05 & 偷金 +0.2%',
  },
  {
    id: 'ice_overlord',
    name: '冰魔首领',
    unlockN: 12,
    sprite: 'beast_mammoth',
    hpScale: 9.5,
    armor: 105,
    dailyCap: 8,
    bonusDesc: '每次击败永久：每秒攻击 +0.1 & 普攻偷金 +1',
  },
  {
    id: 'frost_mammoth',
    name: '冰牙猛犸',
    unlockN: 15,
    sprite: 'beast_mammoth',
    hpScale: 16.0,
    armor: 140,
    dailyCap: 8,
    bonusDesc: '每次击败永久：偷金收益 +0.3% & 普攻偷金 +1',
  },
];

export interface TrialMutatorDef {
  id: TrialId;
  num: number;
  name: string;
  effect: string;
  relicName: string;
  relicBonus: string;
}

export const TRIAL_MUTATORS: ReadonlyArray<TrialMutatorDef> = [
  { id: 'trial1', num: 1, name: '试炼1·狂暴疾行', effect: '怪物移速 +25%', relicName: '疾风圣徽', relicBonus: '永久攻速 +10%' },
  { id: 'trial2', num: 2, name: '试炼2·铁甲堡垒', effect: '怪物护甲 +30', relicName: '破甲圣枪', relicBonus: '永久物理/法术增伤 +15%' },
  { id: 'trial3', num: 3, name: '试炼3·巨兽血脉', effect: '怪物血量 ×1.5', relicName: '嗜血圣杯', relicBonus: '永久杀敌全属性 +5' },
  { id: 'trial4', num: 4, name: '试炼4·双倍首领', effect: '阶段BOSS双倍登场', relicName: '双子王冠', relicBonus: '永久金猪偷金倍率 +5x' },
  { id: 'trial5', num: 5, name: '试炼5·孤注一掷', effect: '基地生命降至 16 点', relicName: '黄金天平', relicBonus: '永久偷金收益 +20%' },
  { id: 'trial6', num: 6, name: '试炼6·无敌护盾', effect: '怪与BOSS每8秒生成2秒金色无敌罩', relicName: '永恒圣盾', relicBonus: '永久全三维 +15% & 天书触发 +5%' },
];

export const SIGN_IN_REWARDS: ReadonlyArray<{ day: number; normalTickets: number; redTickets: number; label: string }> = [
  { day: 1, normalTickets: 5, redTickets: 0, label: '普通券×5' },
  { day: 2, normalTickets: 5, redTickets: 1, label: '普通券×5 + 红券×1' },
  { day: 3, normalTickets: 6, redTickets: 1, label: '普通券×6 + 红券×1' },
  { day: 4, normalTickets: 7, redTickets: 1, label: '普通券×7 + 红券×1' },
  { day: 5, normalTickets: 8, redTickets: 1, label: '普通券×8 + 红券×1' },
  { day: 6, normalTickets: 9, redTickets: 1, label: '普通券×9 + 红券×1' },
]; // Total = 40 Normal + 5 Red Tickets!

export const GIFT_CODES: Record<
  string,
  { title: string; normalTickets: number; redTickets: number; startGold: number; startWood: number; unlockIceAura?: boolean }
> = {
  xttj666: {
    title: '首发尊享礼包',
    normalTickets: 10,
    redTickets: 1,
    startGold: 50_000,
    startWood: 200,
  },
  xttj888: {
    title: '冰蓝星阵限定礼包',
    normalTickets: 10,
    redTickets: 2,
    startGold: 80_000,
    startWood: 300,
    unlockIceAura: true,
  },
  xttjtd: {
    title: '老玩家回归礼包',
    normalTickets: 15,
    redTickets: 2,
    startGold: 100_000,
    startWood: 400,
  },
};
