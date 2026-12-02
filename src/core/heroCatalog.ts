import { THIEF_MAX_EVO } from './constants';
import { EVO_FORM_NAMES } from './evoAppearance';
import type { HeroId, SpriteKey } from './types';

export interface HeroVisualSpec {
  key: SpriteKey;
  hueDeg: number;
  satPct: number;
  brightPct: number;
  isWinged: boolean;
}

export interface HeroDef {
  id: HeroId;
  shortClass: string;
  name: string;
  enSubtitle: string;
  emoji: string;
  roleBadge: string;
  primaryStatLabel: string;
  accentColor: string;
  glowColor: string;
  borderColor: string;
  cardBg: string;
  innateSummary: string;
  basicName: string;
  basicDesc: string;
  passiveName: string;
  passiveDesc: string;
  ultName: string;
  ultIcon: string;
  ultCd: number;
  ultShortLabel: string;
  ultDesc: string;
  // Innate stat modifiers (balanced across all 4 heroes for W1-W40 & Infinite Abyss!)
  innateMultishot: number;
  innateAspdMult: number;
  innateStrMult: number;
  innateIntMult: number;
  innateCritBonus: number;
  innateMagicDmgBonus: number;
  // 52 class-flavored stage titles (Lv.0 .. Lv.51)
  stageNames: ReadonlyArray<string>;
}

const ROGUE_STAGE_NAMES: ReadonlyArray<string> = [
  '灰布诡盗',
  ...EVO_FORM_NAMES.slice(1, 51),
  '万界暗金诡神尊',
];

const GAMBLER_STAGE_NAMES: ReadonlyArray<string> = [
  '黑帽流浪牌客',         // 0
  '银面塔罗术士',         // 1
  '幽紫魔典赌徒',         // 2
  '绯绒鎏金欺诈师',       // 3
  '黄铜命轮幻术师',       // 4
  '红桃秘奥千手',         // 5
  '星冠秘奥大导师',       // 6
  '苍穹星轨占卜师',       // 7
  '绯焰红心牌王',         // 8
  '寒霜方片魔导',         // 9
  '黑桃雷霆主宰',         // 10
  '翡翠梅花大祭司',       // 11
  '牌翼星界命运大君',     // 12
  '黄金星盘秘法师',       // 13
  '紫微幻牌统御者',       // 14
  '烈阳天秤裁决主',       // 15
  '暗月千面大赌神',       // 16
  '极光星辰魔术师',       // 17
  '猩红同花顺宗师',       // 18
  '青莲灵牌贤者',         // 19
  '鎏金天命博弈皇',       // 20
  '冰晶星云大术士',       // 21
  '雷鸣皇权执牌者',       // 22
  '炽焰神谕秘奥君',       // 23
  '沧澜幻海塔罗皇',       // 24
  '六翼星河牌尊',         // 25
  '十二星宫轮盘主',       // 26
  '虚空黑桃大帝',         // 27
  '赤霄天机牌圣',         // 28
  '玄冰星宿魔导师',       // 29
  '苍翠命运织梦者',       // 30
  '碎星黄铜占星王',       // 31
  '煌金牌翼天使长',       // 32
  '冥河逆命牌君',         // 33
  '绯红皇冠裁决尊',       // 34
  '凌霄雷电命运皇',       // 35
  '琉璃星海秘奥将',       // 36
  '狱火七七七赌魔',       // 37
  '极光圣杯牌圣',         // 38
  '紫宸星穹幻魔帝',       // 39
  '黄金圣殿命运尊',       // 40
  '幽翠毒牌神谕者',       // 41
  '血月皇家同花皇',       // 42
  '银河十二宫神使',       // 43
  '炽金日轮牌神主',       // 44
  '黯渊吞星大赌尊',       // 45
  '翠羽星凰牌圣',         // 46
  '霜雷星界双绝帝',       // 47
  '赤炎混沌命轮王',       // 48
  '穹顶太虚执牌尊',       // 49
  '鸿蒙无极天命皇',       // 50
  '六翼星河命运牌神',     // 51
];

const BERSERKER_STAGE_NAMES: ReadonlyArray<string> = [
  '狼皮黑铁狂猎',         // 0
  '碎颅铁面链斧卫',       // 1
  '赤链狂暴赏金猎',       // 2
  '黑曜尖刺角盔督军',     // 3
  '血旗熔火劈裂者',       // 4
  '焦铁重锤刽子手',       // 5
  '熔岩裂纹炎魔战将',     // 6
  '地核火山重铠君',       // 7
  '雷火双斧狂战皇',       // 8
  '寒铁裂冰巨斧王',       // 9
  '紫电暴怒战神将',       // 10
  '碧焰剧毒屠戮者',       // 11
  '焚天魔翼断头魔皇',     // 12
  '烈阳熔金屠神者',       // 13
  '暗红血月狂战帝',       // 14
  '黑曜陨铁破城王',       // 15
  '圣焰裁决重斧主',       // 16
  '星陨赤铜霸主',         // 17
  '血海阿修罗战狂',       // 18
  '青铜古龙裂斧圣',       // 19
  '鎏金天罡巨锤皇',       // 20
  '霜火双狱狂猎尊',       // 21
  '雷霆万钧战斧圣',       // 22
  '焚天灭地炎魔君',       // 23
  '沧澜怒涛霸王',         // 24
  '六翼赤焰战魔尊',       // 25
  '耀阳神冕泰坦卫',       // 26
  '幻紫虚空破盾皇',       // 27
  '丹凤赤霄狂战圣',       // 28
  '玄冰巨龙斧尊',         // 29
  '苍翠蛮荒神猎主',       // 30
  '碎星陨铁断头王',       // 31
  '煌金烈翼战神使',       // 32
  '冥火炼狱狂斧君',       // 33
  '绯红天罚重锤尊',       // 34
  '凌霄雷斧暴君皇',       // 35
  '琉璃战魂神将',         // 36
  '狱火炼金巨魔皇',       // 37
  '极光冰火双斧圣',       // 38
  '紫宸御雷狂战帝',       // 39
  '黄金圣殿断头尊',       // 40
  '幽火焚城战神',         // 41
  '血煞无双修罗皇',       // 42
  '银河崩星巨斧王',       // 43
  '炽金日轮战神主',       // 44
  '黯渊噬天狂魔尊',       // 45
  '翠焰天凰神猎圣',       // 46
  '霜雷双斧绝世帝',       // 47
  '赤炎混沌泰坦王',       // 48
  '穹顶太虚战魂尊',       // 49
  '鸿蒙开天战斧皇',       // 50
  '六翼赤金泰坦战神',     // 51
];

const NECRO_STAGE_NAMES: ReadonlyArray<string> = [
  '鸦羽死灵学徒',         // 0
  '白骨长镰冥火女巫',     // 1
  '幽翠提灯唤魂师',       // 2
  '黑金礼服渊魂秘主',     // 3
  '翡翠骸骨招魂使',       // 4
  '暗金亡灵贵族',         // 5
  '黑曜骨盾巫妖女王',     // 6
  '冥翠三颅摄魂后',       // 7
  '星影骸骨大祭司',       // 8
  '绯血魂镰死灵王',       // 9
  '寒霜亡者统御者',       // 10
  '紫雷幽魂女伯爵',       // 11
  '幽冥骨翼夺魂女帝',     // 12
  '黄金骸骨军团长',       // 13
  '烈阳骨焰死神使',       // 14
  '暗夜冥龙唤灵尊',       // 15
  '苍白裁决死灵后',       // 16
  '紫微星骨大巫妖',       // 17
  '血月幽冥招魂皇',       // 18
  '青莲魂灯圣女',         // 19
  '鎏金冥府税官皇',       // 20
  '霜华死寂冰骨尊',       // 21
  '雷霆魂火女帝',         // 22
  '焚魂炼狱冥主',         // 23
  '沧澜沉渊亡魂后',       // 24
  '六翼冥凰死灵尊',       // 25
  '耀阳白骨神冕后',       // 26
  '幻紫虚空骸骨帝',       // 27
  '丹凤冥火死神圣',       // 28
  '玄冰骨龙女皇',         // 29
  '苍翠灵魂税脉主',       // 30
  '碎星黑曜冥王后',       // 31
  '煌金魂翼女帝',         // 32
  '冥河摆渡神使',         // 33
  '绯红天罚骨镰尊',       // 34
  '凌霄雷魂女皇',         // 35
  '琉璃幽火死灵将',       // 36
  '狱火炼魂冥魔后',       // 37
  '极光冰魂死神圣',       // 38
  '紫宸御魂女大帝',       // 39
  '黄金圣殿冥界尊',       // 40
  '幽翠瘟疫神后',         // 41
  '血海百鬼夜行皇',       // 42
  '银河骨龙星轨后',       // 43
  '炽金轮回生死主',       // 44
  '黯渊吞魂冥神尊',       // 45
  '翠羽冥凰女圣',         // 46
  '霜雷幽冥双绝帝',       // 47
  '赤炎混沌骸骨王',       // 48
  '穹顶太虚生死尊',       // 49
  '鸿蒙冥府神财后',       // 50
  '六翼冥凰生死神后',     // 51
];

export const HERO_CATALOG: ReadonlyArray<HeroDef> = [
  {
    id: 'rogue',
    shortClass: '暗影诡盗',
    name: '暗影诡盗 · 维恩',
    enSubtitle: 'Shadow Rogue',
    emoji: '🗡️',
    roleBadge: '敏捷 / 高频连击流',
    primaryStatLabel: '敏捷 · 攻速 · 多重',
    accentColor: '#c084fc',
    glowColor: '#a855f7',
    borderColor: '#a855f7',
    cardBg: 'linear-gradient(155deg, rgba(88, 28, 135, 0.45), rgba(16, 12, 28, 0.96))',
    innateSummary: '天生 +1 多重目标 · 基础攻速 +18%',
    basicName: '旋转暗金方孔币',
    basicDesc: '极速投掷方孔金币，全英雄最高连击与多重打金频率',
    passiveName: '【诡盗母钱轮】',
    passiveDesc: '每第 5 击甩出 44px 锯齿紫金母钱，雷链弹射 6 敌，每次 150% 偷金窃木并挂破甲流血',
    ultName: '影狱千刃阵',
    ultIcon: '⚔️',
    ultCd: 35,
    ultShortLabel: '影狱千刃',
    ultDesc: '35s CD · 地面刻印 220px 紫金六芒锁链阵，6 道残影乱斩 1.8s（定身 4.5s）后爆剑柱与 15 袋喷泉金币！',
    innateMultishot: 1,
    innateAspdMult: 1.18,
    innateStrMult: 1.0,
    innateIntMult: 1.0,
    innateCritBonus: 0,
    innateMagicDmgBonus: 0,
    stageNames: ROGUE_STAGE_NAMES,
  },
  {
    id: 'gambler',
    shortClass: '秘奥赌徒',
    name: '秘奥赌徒 · 卡斯特',
    enSubtitle: 'Arcane Gambler',
    emoji: '🃏',
    roleBadge: '智力 / 欧皇暴击流',
    primaryStatLabel: '智力 · 暴击 · 轮盘',
    accentColor: '#38bdf8',
    glowColor: '#facc15',
    borderColor: '#eab308',
    cardBg: 'linear-gradient(155deg, rgba(133, 77, 14, 0.44), rgba(18, 16, 36, 0.96))',
    innateSummary: '天生智力 +25% · 物理/法术暴击率 +10%',
    basicName: '三色秘奥塔罗牌',
    basicDesc: '金卡(50%)200%偷金 · 蓝卡(30%)穿透法伤+冰缓25% · 红A(20%)300%必暴爆炸+2水晶',
    passiveName: '【皇家同花顺 · 命运轮盘】',
    passiveDesc: '头顶积满 5 张牌面触发哥特黄铜转盘（×2顺彩 / ×4同花 / 25% 777 JACKPOT 全屏塔罗流星雨暴富！）',
    ultName: '黑桃皇权结界',
    ultIcon: '♠️',
    ultCd: 40,
    ultShortLabel: '黑桃结界',
    ultDesc: '40s CD · 展开 240px 暗金魔术扑克阵 5s（减速 55% + 易伤 +60%），终结降下黑桃裁决巨剑清场！',
    innateMultishot: 0,
    innateAspdMult: 1.0,
    innateStrMult: 1.0,
    innateIntMult: 1.25,
    innateCritBonus: 0.1,
    innateMagicDmgBonus: 0.12,
    stageNames: GAMBLER_STAGE_NAMES,
  },
  {
    id: 'berserker',
    shortClass: '血锤狂猎',
    name: '血锤狂猎 · 格罗姆',
    enSubtitle: 'Blood-Iron Berserker',
    emoji: '🪓',
    roleBadge: '纯力量 / 重斧破盾流',
    primaryStatLabel: '力量 · 溅射 · 破盾',
    accentColor: '#fb923c',
    glowColor: '#ef4444',
    borderColor: '#ea580c',
    cardBg: 'linear-gradient(155deg, rgba(154, 52, 18, 0.46), rgba(22, 11, 18, 0.96))',
    innateSummary: '天生力量/攻击 +35% · 115px 熔火溅射',
    basicName: '熔火锁链战斧',
    basicDesc: '0.82×重斧攻速但单发 250% 偷金窃木 · 115px 烈焰溅射 + 20% 碎甲 3s',
    passiveName: '【裂地悬赏令】',
    passiveDesc: '场上有精英/BOSS燃火再增 +35% 力量与溅射范围；每 10 斧劈出熔岩裂地波（对护盾 400% 伤害 + 眩晕）',
    ultName: '黄金断头台',
    ultIcon: '🔥',
    ultCd: 42,
    ultShortLabel: '黄金断头',
    ultDesc: '42s CD · 燃焰腾空重砸 210px 熔岩火山口：群体眩晕 5s、瞬碎 50% 护盾，坑内击杀爆 3 倍木金悬赏！',
    innateMultishot: 0,
    innateAspdMult: 0.82,
    innateStrMult: 1.35,
    innateIntMult: 1.0,
    innateCritBonus: 0.04,
    innateMagicDmgBonus: 0,
    stageNames: BERSERKER_STAGE_NAMES,
  },
  {
    id: 'necromancer',
    shortClass: '冥渊死灵',
    name: '冥渊死灵 · 莫甘娜',
    enSubtitle: 'Abyssal Necromancer',
    emoji: '💀',
    roleBadge: '智力 / 亡魂军团流',
    primaryStatLabel: '智力 · 魂咒 · 召唤',
    accentColor: '#34d399',
    glowColor: '#10b981',
    borderColor: '#10b981',
    cardBg: 'linear-gradient(155deg, rgba(6, 78, 59, 0.48), rgba(13, 18, 24, 0.96))',
    innateSummary: '天生智力 +20% · 贪婪魂咒自动征税',
    basicName: '噬魂绿金鬼火',
    basicDesc: '发射冥火骷髅弹挂 3 层【贪婪魂咒】6s：持续真伤并在射程外每秒自动跳偷金窃木！',
    passiveName: '【亡者征税 · 黄金骸骨死骑】',
    passiveDesc: '每 5 杀（或打BOSS/金矿每 7s）召唤黄金骸骨死骑（上限 6 尊）逆向拦路减速 65%，挥剑继承 45% 偷金窃木！',
    ultName: '冥河百鬼夜行',
    ultIcon: '🐉',
    ultCd: 45,
    ultShortLabel: '百鬼夜行',
    ultDesc: '45s CD · 从圣殿大门召唤幽冥骨龙与怨灵潮全程逆向冲刷整条跑道！全员减速 60%、满咒并爆收巨款！',
    innateMultishot: 0,
    innateAspdMult: 1.0,
    innateStrMult: 1.0,
    innateIntMult: 1.2,
    innateCritBonus: 0.03,
    innateMagicDmgBonus: 0.15,
    stageNames: NECRO_STAGE_NAMES,
  },
];

export const HERO_MAP: Record<HeroId, HeroDef> = {
  rogue: HERO_CATALOG[0],
  gambler: HERO_CATALOG[1],
  berserker: HERO_CATALOG[2],
  necromancer: HERO_CATALOG[3],
};

export function getHeroDef(heroId: HeroId): HeroDef {
  return HERO_MAP[heroId] ?? HERO_CATALOG[0];
}

export function getHeroFormName(heroId: HeroId, evoLevel: number): string {
  const lv = Math.max(0, Math.min(THIEF_MAX_EVO, Math.floor(evoLevel)));
  const def = getHeroDef(heroId);
  return def.stageNames[lv] ?? `${def.shortClass}${lv}阶`;
}

const ROGUE_DIRECT: ReadonlyArray<SpriteKey> = [
  'thief_tier_0',
  'thief_tier_1',
  'thief_tier_2',
  'thief_tier_3',
  'thief_tier_4',
  'thief_tier_5',
  'thief_tier_6',
  'thief_tier_7',
];

const ROGUE_HIGH_CYCLE: ReadonlyArray<SpriteKey> = [
  'thief_tier_4',
  'thief_tier_5',
  'thief_tier_6',
  'thief_tier_7',
  'thief_tier_3',
  'thief_evolved',
];

const HIGH_HUE_SHIFTS: ReadonlyArray<number> = [
  0, 55, 130, 205, 275, 325, 35, 110, 185, 250, 305, 80, 155, 225, 290, 20,
];

// Subtle curated per-level shifts so every single level 0..51 visibly evolves while staying faithful to each class's iconic palette
const CLASS_SUB_HUE_SHIFTS: ReadonlyArray<number> = [
  0, 24, -22, 46, -42, 72, -68, 108, -96, 145, -135, 180, 32, -32, 64, -56,
];

const HERO_SIX_TIER_KEYS: Record<Exclude<HeroId, 'rogue'>, ReadonlyArray<SpriteKey>> = {
  gambler: [
    'gambler_tier_0',
    'gambler_tier_1',
    'gambler_tier_2',
    'gambler_tier_3',
    'gambler_tier_4',
    'gambler_tier_5',
  ],
  berserker: [
    'berserker_tier_0',
    'berserker_tier_1',
    'berserker_tier_2',
    'berserker_tier_3',
    'berserker_tier_4',
    'berserker_tier_5',
  ],
  necromancer: [
    'necro_tier_0',
    'necro_tier_1',
    'necro_tier_2',
    'necro_tier_3',
    'necro_tier_4',
    'necro_tier_5',
  ],
};

export function getHeroVisualSpec(heroId: HeroId, evoLevel: number): HeroVisualSpec {
  const lv = Math.max(0, Math.min(THIEF_MAX_EVO, Math.floor(evoLevel)));

  if (heroId === 'rogue') {
    if (lv < ROGUE_DIRECT.length) {
      const key = ROGUE_DIRECT[lv];
      return { key, hueDeg: 0, satPct: 100, brightPct: 100, isWinged: lv >= 4 };
    }
    if (lv === 51) {
      return { key: 'thief_tier_7', hueDeg: 0, satPct: 114, brightPct: 108, isWinged: true };
    }
    const key = ROGUE_HIGH_CYCLE[(lv - 8) % ROGUE_HIGH_CYCLE.length];
    const hueDeg = HIGH_HUE_SHIFTS[(lv - 8) % HIGH_HUE_SHIFTS.length];
    const satPct = 106 + (lv % 3) * 4;
    const brightPct = 102 + (lv >= 25 ? 4 : 0);
    return {
      key,
      hueDeg,
      satPct,
      brightPct,
      isWinged: key !== 'thief_tier_3',
    };
  }

  // 6-Tier Hand-Painted Evolution Ladder for Gambler, Berserker & Necromancer:
  // 0: tier0 | 1..2: tier1 | 3..5: tier2 | 6..11: tier3 | 12..24: tier4 | 25..51: tier5
  const keys = HERO_SIX_TIER_KEYS[heroId];
  let tierIdx = 0;
  let subOffset = 0;
  if (lv === 0) {
    tierIdx = 0;
    subOffset = 0;
  } else if (lv <= 2) {
    tierIdx = 1;
    subOffset = lv - 1;
  } else if (lv <= 5) {
    tierIdx = 2;
    subOffset = lv - 3;
  } else if (lv <= 11) {
    tierIdx = 3;
    subOffset = lv - 6;
  } else if (lv <= 24) {
    tierIdx = 4;
    subOffset = lv - 12;
  } else {
    tierIdx = 5;
    subOffset = lv === 51 ? 0 : lv - 25;
  }

  const key = keys[tierIdx];
  const isWinged = tierIdx >= 4;

  // At each new milestone tier entry (0, 1, 3, 6, 12, 25) and supreme Lv.51, show pure iconic hand-painted palette!
  if (subOffset === 0) {
    return {
      key,
      hueDeg: 0,
      satPct: lv === 51 ? 114 : 100,
      brightPct: lv === 51 ? 108 : 100,
      isWinged,
    };
  }

  // Every intermediate level gets a distinct cached HSL arcane tint shift so all 52 levels visibly transform!
  const hueDeg = CLASS_SUB_HUE_SHIFTS[subOffset % CLASS_SUB_HUE_SHIFTS.length];
  const satPct = 105 + (subOffset % 3) * 5;
  const brightPct = 102 + (lv >= 25 ? 4 : 0);
  return { key, hueDeg, satPct, brightPct, isWinged };
}
