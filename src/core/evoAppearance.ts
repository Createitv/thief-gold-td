import { THIEF_MAX_EVO } from './constants';

export type HeadgearType =
  | 'shadow_hood'
  | 'emerald_goggles'
  | 'oni_mask'
  | 'frost_crown'
  | 'thunder_helm'
  | 'solar_diadem'
  | 'reaper_crown'
  | 'dragon_horns'
  | 'star_halo_crown'
  | 'demon_lord_horns'
  | 'celestial_tiara'
  | 'supreme_god_crown';

export type BackType =
  | 'none'
  | 'flowing_cape'
  | 'twin_scarf_cape'
  | 'frost_mantle'
  | 'energy_wings'
  | 'seraph_wings'
  | 'demon_wings'
  | 'dragon_wings'
  | 'quad_wings'
  | 'six_wings_dharma';

export type WingProfile = 'feathered' | 'crystal' | 'demon' | 'dragon' | 'blade' | 'seraph';

export type WeaponType =
  | 'iron_daggers'
  | 'crescent_blades'
  | 'chakram_cleavers'
  | 'crystal_swords'
  | 'thunder_halberds'
  | 'dragon_greatswords'
  | 'reaper_scythes'
  | 'starlight_sabers'
  | 'inferno_blades'
  | 'divine_greatswords';

export type ShoulderType =
  | 'none'
  | 'leather_pads'
  | 'spiked_pauldrons'
  | 'crystal_pauldrons'
  | 'winged_pauldrons'
  | 'dragon_pauldrons'
  | 'celestial_pauldrons';

export type AuraParticleType =
  | 'none'
  | 'sparks'
  | 'petals'
  | 'shards'
  | 'lightning'
  | 'flames'
  | 'stars'
  | 'runes';

export interface EvoPalette {
  id: string;
  hueDeg: number;
  armorPrimary: string;
  armorSecondary: string;
  armorDark: string;
  capePrimary: string;
  capeSecondary: string;
  trimColor: string;
  eyeColor: string;
  glowColor: string;
  nameColor: string;
  weaponCore: string;
}

export interface EvoAppearance {
  evoLevel: number;
  formName: string;
  featureHint: string;
  palette: EvoPalette;
  headgearType: HeadgearType;
  backType: BackType;
  wingProfile: WingProfile;
  weaponType: WeaponType;
  shoulderType: ShoulderType;
  auraParticleType: AuraParticleType;
  orbitBlades: number;
  hasDharmaWheel: boolean;
  dharmaSpokes: number;
  hasHeadHalo: boolean;
  scale: number;
  useEvolvedSpriteBase: boolean;
}

export const EVO_FORM_NAMES: ReadonlyArray<string> = [
  '灰布窃贼',               // 0
  '翠影夜行者',             // 1
  '猩红鬼面刺',             // 2
  '寒霜猎金客',             // 3
  '紫电幻影卫',             // 4
  '烈阳黄金盗',             // 5
  '幽冥死神使',             // 6
  '翡翠龙鳞侠',             // 7
  '星穹秘术影',             // 8
  '炼狱血魔刃',             // 9
  '苍穹雷帝尊',             // 10
  '碧玉毒凰刺',             // 11
  '绯樱剑舞豪',             // 12
  '极地冰魄王',             // 13
  '炽焰金乌使',             // 14
  '暗夜冥龙尊',             // 15
  '圣光裁决者',             // 16
  '紫微星宿将',             // 17
  '血月修罗皇',             // 18
  '青莲剑仙客',             // 19
  '鎏金天罡盗',             // 20
  '霜华雪狱尊',             // 21
  '雷霆万钧圣',             // 22
  '焚天炎魔君',             // 23
  '碧海沧澜皇',             // 24
  '幽影噬魂帝',             // 25
  '曜阳神冕卫',             // 26
  '幻紫虚空行',             // 27
  '丹凤赤霄圣',             // 28
  '玄冰玉龙尊',             // 29
  '苍翠灵脉主',             // 30
  '碎星陨铁王',             // 31
  '煌金圣翼使',             // 32
  '冥河渡魂君',             // 33
  '绯红天罚尊',             // 34
  '凌霄电母皇',             // 35
  '琉璃仙玉将',             // 36
  '狱火炼金魔',             // 37
  '极光冰晶圣',             // 38
  '紫宸御风帝',             // 39
  '黄金圣殿尊',             // 40
  '幽绿瘟疫神',             // 41
  '血海阿修罗',             // 42
  '银河星轨皇',             // 43
  '炽金日轮主',             // 44
  '黯渊吞星魔',             // 45
  '翠羽天凰圣',             // 46
  '霜雷双绝帝',             // 47
  '赤炎混沌王',             // 48
  '穹顶太虚尊',             // 49
  '鸿蒙神财皇',             // 50
  '出神入化·万界财神魔尊',   // 51
];

// Curated high-contrast palettes ordered so every adjacent index shifts hue by 75°-165°
const PALETTE_BANK: ReadonlyArray<EvoPalette> = [
  {
    id: 'slate_rogue',
    hueDeg: 220,
    armorPrimary: '#64748b',
    armorSecondary: '#475569',
    armorDark: '#1e293b',
    capePrimary: '#334155',
    capeSecondary: '#1e293b',
    trimColor: '#cbd5e1',
    eyeColor: '#fde047',
    glowColor: '#94a3b8',
    nameColor: '#e2e8f0',
    weaponCore: '#e2e8f0',
  },
  {
    id: 'emerald_night',
    hueDeg: 145,
    armorPrimary: '#10b981',
    armorSecondary: '#059669',
    armorDark: '#064e3b',
    capePrimary: '#047857',
    capeSecondary: '#34d399',
    trimColor: '#a7f3d0',
    eyeColor: '#6ee7b7',
    glowColor: '#34d399',
    nameColor: '#6ee7b7',
    weaponCore: '#6ee7b7',
  },
  {
    id: 'crimson_oni',
    hueDeg: 355,
    armorPrimary: '#ef4444',
    armorSecondary: '#b91c1c',
    armorDark: '#450a0a',
    capePrimary: '#991b1b',
    capeSecondary: '#f97316',
    trimColor: '#fde047',
    eyeColor: '#fef08a',
    glowColor: '#f43f5e',
    nameColor: '#fda4af',
    weaponCore: '#fb7185',
  },
  {
    id: 'frost_glacier',
    hueDeg: 195,
    armorPrimary: '#0ea5e9',
    armorSecondary: '#0284c7',
    armorDark: '#0c4a6e',
    capePrimary: '#0369a1',
    capeSecondary: '#7dd3fc',
    trimColor: '#e0f2fe',
    eyeColor: '#e0f2fe',
    glowColor: '#38bdf8',
    nameColor: '#7dd3fc',
    weaponCore: '#bae6fd',
  },
  {
    id: 'violet_storm',
    hueDeg: 282,
    armorPrimary: '#a855f7',
    armorSecondary: '#7e22ce',
    armorDark: '#3b0764',
    capePrimary: '#6b21a8',
    capeSecondary: '#e879f9',
    trimColor: '#38bdf8',
    eyeColor: '#f0abfc',
    glowColor: '#c084fc',
    nameColor: '#e9d5ff',
    weaponCore: '#f0abfc',
  },
  {
    id: 'solar_gold',
    hueDeg: 44,
    armorPrimary: '#f59e0b',
    armorSecondary: '#d97706',
    armorDark: '#78350f',
    capePrimary: '#b45309',
    capeSecondary: '#fde047',
    trimColor: '#fef9c3',
    eyeColor: '#ffffff',
    glowColor: '#fbbf24',
    nameColor: '#fef08a',
    weaponCore: '#fef08a',
  },
  {
    id: 'abyssal_reaper',
    hueDeg: 172,
    armorPrimary: '#14b8a6',
    armorSecondary: '#0f766e',
    armorDark: '#042f2e',
    capePrimary: '#115e59',
    capeSecondary: '#2dd4bf',
    trimColor: '#99f6e4',
    eyeColor: '#5eead4',
    glowColor: '#2dd4bf',
    nameColor: '#5eead4',
    weaponCore: '#99f6e4',
  },
  {
    id: 'jade_dragon',
    hueDeg: 92,
    armorPrimary: '#84cc16',
    armorSecondary: '#4d7c0f',
    armorDark: '#1a2e05',
    capePrimary: '#3f6212',
    capeSecondary: '#bef264',
    trimColor: '#fde047',
    eyeColor: '#fef08a',
    glowColor: '#a3e635',
    nameColor: '#d9f99d',
    weaponCore: '#bef264',
  },
  {
    id: 'celestial_star',
    hueDeg: 232,
    armorPrimary: '#3b82f6',
    armorSecondary: '#1d4ed8',
    armorDark: '#172554',
    capePrimary: '#1e3a8a',
    capeSecondary: '#93c5fd',
    trimColor: '#fde047',
    eyeColor: '#fef08a',
    glowColor: '#60a5fa',
    nameColor: '#bfdbfe',
    weaponCore: '#93c5fd',
  },
  {
    id: 'infernal_blood',
    hueDeg: 12,
    armorPrimary: '#f97316',
    armorSecondary: '#c2410c',
    armorDark: '#431407',
    capePrimary: '#9a3412',
    capeSecondary: '#fb7185',
    trimColor: '#fed7aa',
    eyeColor: '#fef08a',
    glowColor: '#fb923c',
    nameColor: '#fdba74',
    weaponCore: '#fb923c',
  },
  {
    id: 'sky_thunder',
    hueDeg: 198,
    armorPrimary: '#06b6d4',
    armorSecondary: '#0e7490',
    armorDark: '#164e63',
    capePrimary: '#155e75',
    capeSecondary: '#67e8f9',
    trimColor: '#fef08a',
    eyeColor: '#ffffff',
    glowColor: '#22d3ee',
    nameColor: '#a5f3fc',
    weaponCore: '#67e8f9',
  },
  {
    id: 'sakura_magenta',
    hueDeg: 328,
    armorPrimary: '#ec4899',
    armorSecondary: '#be185d',
    armorDark: '#500724',
    capePrimary: '#9d174d',
    capeSecondary: '#f9a8d4',
    trimColor: '#fef08a',
    eyeColor: '#fbcfe8',
    glowColor: '#f472b6',
    nameColor: '#fbcfe8',
    weaponCore: '#f9a8d4',
  },
];

// Supreme Lv.51 exclusive radiant god-emperor palette
const SUPREME_LV51_PALETTE: EvoPalette = {
  id: 'supreme_财神魔尊',
  hueDeg: 48,
  armorPrimary: '#facc15',
  armorSecondary: '#f43f5e',
  armorDark: '#451a03',
  capePrimary: '#7e22ce',
  capeSecondary: '#fef08a',
  trimColor: '#ffffff',
  eyeColor: '#ffffff',
  glowColor: '#fde047',
  nameColor: '#fef9c3',
  weaponCore: '#fef08a',
};

// Palette order for levels 11..50 ensuring circular hue jump >= 103° between EVERY adjacent pair (including wrap!)
const VIVID_PALETTE_CYCLE: ReadonlyArray<number> = [
  7,  // 92° Imperial Jade
  8,  // 232° Celestial Cobalt (Δ140°)
  2,  // 355° Crimson Ruby (Δ123°)
  6,  // 172° Abyssal Teal (Δ177°)
  9,  // 12° Infernal Orange (Δ160°)
  10, // 198° Sky Azure (Δ174°)
  11, // 328° Sakura-Magenta (Δ130°)
  1,  // 145° Emerald (Δ177°)
  4,  // 282° Electric Violet (Δ137°)
  5,  // 44° Solar Gold (Δ122°)
  3,  // 195° Glacier Cyan (Δ151° -> wraps to 92° Δ103°)
];

const HEADGEAR_CYCLE_HIGH: ReadonlyArray<HeadgearType> = [
  'star_halo_crown',
  'demon_lord_horns',
  'celestial_tiara',
  'dragon_horns',
  'supreme_god_crown',
  'frost_crown',
  'oni_mask',
  'solar_diadem',
  'thunder_helm',
  'reaper_crown',
];

const WEAPON_CYCLE: ReadonlyArray<WeaponType> = [
  'iron_daggers',
  'crescent_blades',
  'chakram_cleavers',
  'crystal_swords',
  'thunder_halberds',
  'dragon_greatswords',
  'reaper_scythes',
  'starlight_sabers',
  'inferno_blades',
  'divine_greatswords',
];

const SHOULDER_CYCLE: ReadonlyArray<ShoulderType> = [
  'leather_pads',
  'spiked_pauldrons',
  'crystal_pauldrons',
  'winged_pauldrons',
  'dragon_pauldrons',
  'celestial_pauldrons',
];

const AURA_PARTICLE_CYCLE: ReadonlyArray<AuraParticleType> = [
  'sparks',
  'petals',
  'shards',
  'lightning',
  'flames',
  'stars',
  'runes',
];

const WING_PROFILE_CYCLE: ReadonlyArray<WingProfile> = [
  'feathered',
  'crystal',
  'demon',
  'dragon',
  'blade',
  'seraph',
];

const BACK_LABEL: Record<BackType, string> = {
  none: '轻装潜行',
  flowing_cape: '飘扬披风',
  twin_scarf_cape: '燕尾双飘带',
  frost_mantle: '冰刺大氅',
  energy_wings: '光羽双翼',
  seraph_wings: '炽天使双翼',
  demon_wings: '恶魔蝠翼',
  dragon_wings: '龙骨巨翼',
  quad_wings: '四翼+浮游刃',
  six_wings_dharma: '六翼+神环剑阵',
};

const HEADGEAR_LABEL: Record<HeadgearType, string> = {
  shadow_hood: '暗影兜帽',
  emerald_goggles: '护目镜面罩',
  oni_mask: '双角鬼面',
  frost_crown: '三叉冰冠',
  thunder_helm: '雷鹰飞翼盔',
  solar_diadem: '黄金神冕',
  reaper_crown: '冥王骷髅冠',
  dragon_horns: '巨龙双角盔',
  star_halo_crown: '星穹光环冠',
  demon_lord_horns: '炼狱魔尊角',
  celestial_tiara: '雷帝神冠',
  supreme_god_crown: '万界神尊冕',
};

const WEAPON_LABEL: Record<WeaponType, string> = {
  iron_daggers: '短铁匕首',
  crescent_blades: '弯月毒刃',
  chakram_cleavers: '双头战轮',
  crystal_swords: '水晶巨剑',
  thunder_halberds: '雷霆双戟',
  dragon_greatswords: '龙牙重剑',
  reaper_scythes: '死神双镰',
  starlight_sabers: '星辰光剑',
  inferno_blades: '炼狱魔剑',
  divine_greatswords: '裁决巨刃',
};

function buildAppearance(rawLevel: number): EvoAppearance {
  const lv = Math.max(0, Math.min(THIEF_MAX_EVO, Math.floor(rawLevel)));
  const formName = EVO_FORM_NAMES[lv] ?? `神魔${lv}阶`;

  // 1. Palette (guaranteed >= 75° hue jump on every adjacent level 0..51)
  let palette: EvoPalette;
  if (lv <= 10) {
    palette = PALETTE_BANK[lv];
  } else if (lv === THIEF_MAX_EVO) {
    palette = SUPREME_LV51_PALETTE;
  } else {
    // lv=10 (198°) -> lv=11 (92° Jade, Δ106°), lv=50 (328° Sakura) -> lv=51 (48° Gold, Δ80°)
    const bankIdx = VIVID_PALETTE_CYCLE[(lv - 11) % VIVID_PALETTE_CYCLE.length];
    palette = PALETTE_BANK[bankIdx];
  }

  // 2. Headgear (0..10 hand-picked, 11..50 cycling with zero adjacent repeat, 51 supreme)
  let headgearType: HeadgearType;
  if (lv === 0) headgearType = 'shadow_hood';
  else if (lv === 1) headgearType = 'emerald_goggles';
  else if (lv === 2) headgearType = 'oni_mask';
  else if (lv === 3) headgearType = 'frost_crown';
  else if (lv === 4) headgearType = 'thunder_helm';
  else if (lv === 5) headgearType = 'solar_diadem';
  else if (lv === 6) headgearType = 'reaper_crown';
  else if (lv === 7) headgearType = 'dragon_horns';
  else if (lv === 8) headgearType = 'star_halo_crown';
  else if (lv === 9) headgearType = 'demon_lord_horns';
  else if (lv === 10) headgearType = 'celestial_tiara';
  else if (lv === THIEF_MAX_EVO) headgearType = 'supreme_god_crown';
  else {
    // Ensure lv=11 doesn't repeat lv=10 ('celestial_tiara') and lv=50 doesn't repeat lv=51 ('supreme_god_crown')
    const idx = (lv - 11 + 3) % HEADGEAR_CYCLE_HIGH.length;
    headgearType = HEADGEAR_CYCLE_HIGH[idx];
  }

  // 3. Back Attachment & Wing Profile & Orbit Blades & Dharma Wheel
  let backType: BackType;
  let wingProfile: WingProfile = 'feathered';
  let orbitBlades = 0;
  let hasDharmaWheel = false;
  let dharmaSpokes = 8;

  if (lv === 0) {
    backType = 'none';
  } else if (lv === 1) {
    backType = 'flowing_cape';
  } else if (lv === 2) {
    backType = 'twin_scarf_cape';
  } else if (lv === 3) {
    backType = 'frost_mantle';
  } else if (lv === 4) {
    backType = 'energy_wings';
    wingProfile = 'blade';
  } else if (lv === 5) {
    backType = 'seraph_wings';
    wingProfile = 'seraph';
  } else if (lv === 6) {
    backType = 'demon_wings';
    wingProfile = 'demon';
  } else if (lv === 7) {
    backType = 'dragon_wings';
    wingProfile = 'dragon';
  } else if (lv <= 14) {
    backType = 'quad_wings';
    wingProfile = WING_PROFILE_CYCLE[(lv - 8) % WING_PROFILE_CYCLE.length];
    orbitBlades = 2 + (lv - 7); // Lv.8 -> 3 blades ... Lv.14 -> 9 blades
  } else {
    backType = 'six_wings_dharma';
    wingProfile = WING_PROFILE_CYCLE[(lv - 15) % WING_PROFILE_CYCLE.length];
    orbitBlades = lv === THIEF_MAX_EVO ? 12 : 6 + ((lv - 15) % 6); // 6..11 orbiting divine swords, 12 at Lv.51
    hasDharmaWheel = true;
    dharmaSpokes = 6 + ((lv - 15) % 4) * 2; // 6, 8, 10, 12 spokes cycling
  }

  // 4. Dual Weapons (exact Lv.0..9 progression, cycling cleanly with zero adjacent repeats for Lv.10..51)
  let weaponType: WeaponType;
  if (lv < WEAPON_CYCLE.length) {
    weaponType = WEAPON_CYCLE[lv];
  } else if (lv === THIEF_MAX_EVO) {
    weaponType = 'divine_greatswords';
  } else {
    // Skip iron_daggers at high levels (use indices 1..9, length 9)
    const highWeapons = WEAPON_CYCLE.slice(1);
    // lv=10 -> highWeapons[0] ('crescent_blades', diff from lv=9 'divine_greatswords')
    // lv=50 -> (50-10) % 9 = 4 -> 'dragon_greatswords' (diff from lv=51 'divine_greatswords')
    weaponType = highWeapons[(lv - 10) % highWeapons.length];
  }

  // 5. Shoulder Pauldrons & Body Aura Particles
  const shoulderType: ShoulderType =
    lv === 0 ? 'none' : SHOULDER_CYCLE[(lv - 1) % SHOULDER_CYCLE.length];
  const auraParticleType: AuraParticleType =
    lv === 0 ? 'none' : AURA_PARTICLE_CYCLE[(lv - 1) % AURA_PARTICLE_CYCLE.length];

  // 6. Heroic Scale: 1.00 at Lv.0 -> smooth visible early growth -> 1.36 at Lv.51
  const t = lv / THIEF_MAX_EVO;
  const scale = Number((1.0 + 0.36 * Math.pow(t, 0.72)).toFixed(3));

  const featureHint = `${BACK_LABEL[backType]} · ${HEADGEAR_LABEL[headgearType]} · ${WEAPON_LABEL[weaponType]}`;

  return {
    evoLevel: lv,
    formName,
    featureHint,
    palette,
    headgearType,
    backType,
    wingProfile,
    weaponType,
    shoulderType,
    auraParticleType,
    orbitBlades,
    hasDharmaWheel,
    dharmaSpokes,
    hasHeadHalo: lv >= 8,
    scale,
    useEvolvedSpriteBase: lv >= 5,
  };
}

const APPEARANCE_CACHE: EvoAppearance[] = Array.from(
  { length: THIEF_MAX_EVO + 1 },
  (_, lv) => buildAppearance(lv)
);

export function getEvoAppearance(evoLevel: number): EvoAppearance {
  const idx = Math.max(0, Math.min(THIEF_MAX_EVO, Math.floor(evoLevel)));
  return APPEARANCE_CACHE[idx];
}
