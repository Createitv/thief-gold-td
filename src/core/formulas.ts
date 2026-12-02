import {
  ATTACK_SPEED_COSTS,
  ATTACK_TECH_CONFIGS,
  AURA_UPGRADE_COSTS,
  BASELINE_PASSIVE_WOOD_PER_SEC,
  BASIC_ATK_EARLY_COSTS,
  BLOOD_PACT_STEP,
  GODHOOD_DMG_STEP,
  GODHOOD_STEAL_STEP,
  GOLD_MINE_LEVELS,
  GOLD_MINE_POS,
  GOLDEN_SPOT,
  GROWTH_TECH_EARLY_COSTS,
  MAX_ASPD_LV,
  MAX_AURA_LV,
  MAX_MULTISHOT_LV,
  MAX_RANGE_LV,
  MULTISHOT_TECH_COSTS,
  PERFECT_DODGE_ASPD_BONUS,
  RANGE_TECH_EARLY_COSTS,
  RES_TECH_CONFIGS,
  THIEF_ATK_STEAL_RATIO,
  THIEF_BASE_ASPD,
  THIEF_BASE_ATK,
  THIEF_BASE_RANGE,
  THIEF_BASE_STEAL,
  THIEF_INNATE_MULTISHOT,
  THIEF_MAX_EVO,
  THIEF_RANGE_PER_LV,
} from './constants';
import { getGoldenPigEvolution } from './challengeEpochs';
import { getHeroDef } from './heroCatalog';
import { getEquipStats } from './stage2Data';
import type {
  AttackTechTier,
  CombatAuraId,
  DerivedStats,
  EquipmentInstance,
  GameState,
  ResTechKey,
} from './types';

// ============================================================
// Combat Aura Upgrade Cost (Lv.1..10)
// ============================================================
export function getAuraUpgradeCost(nextLevel: number): { gold: number; wood: number } {
  if (nextLevel < 1 || nextLevel > MAX_AURA_LV) return { gold: Infinity, wood: Infinity };
  return AURA_UPGRADE_COSTS[nextLevel - 1];
}

// ============================================================
// Module 3: Thief Evolution Formula (Calibrated 0 -> 51 Curve!)
// Target milestones for an active player: W5 ~4-6阶, W10 ~10-13阶,
// W20 ~22-26阶, W30 ~35-40阶, W37-40 -> 48-51阶 满阶【出神入化】!
// ============================================================
export function getEvoCost(nextLevel: number): { wood: number; gold: number } {
  const n = Math.max(1, Math.min(THIEF_MAX_EVO, nextLevel));
  if (n === 1) {
    return { wood: 180, gold: 18_000 };
  }
  const wood = Math.round(625 * Math.pow(n, 1.86) * Math.pow(1.018, n - 1));
  const gold = Math.round(28_000 * Math.pow(n, 1.58) * Math.pow(1.098, n - 1));
  return { wood, gold };
}

export function getEvoStealMult(evoLevel: number): number {
  if (evoLevel <= 0) return 1.0;
  return 1.0 + evoLevel * 0.9 + 0.1 * evoLevel * evoLevel;
}

// ============================================================
// Wave 41+ Limit-Break Sink 1: ✨ 神格破界 (godhoodLevel: 0 -> ∞)
// Lv.1 = 60万木 + 5000万金, scaling ×1.32 per tier unbounded!
// ============================================================
export function getGodhoodCost(nextLevel: number): { wood: number; gold: number } {
  const n = Math.max(1, Math.floor(nextLevel));
  const scale = Math.pow(1.32, n - 1);
  return {
    wood: Math.round(600_000 * scale),
    gold: Math.round(50_000_000 * scale),
  };
}

export function getDifficultyScoreMult(difficulty: number): number {
  const n = Math.max(1, Math.min(41, Math.floor(difficulty)));
  return 1 + (n - 1) * 0.125; // N1=1.0x .. N21=3.5x .. N41=6.0x
}

export function computeRawPerformanceScore(state: GameState, totalEquipStars: number): number {
  const wavesReached = Math.max(0, state.wave);
  let wavePts = 0;
  const campaignWaves = Math.min(40, wavesReached);
  wavePts += (campaignWaves * (campaignWaves + 1)) * 90; // W40 = 147,600 base
  if (wavesReached > 40) {
    for (let w = 41; w <= wavesReached; w++) {
      wavePts += Math.round(6_500 * Math.pow(1.12, Math.min(w - 41, 65)) + (w - 40) * 4_200);
    }
  }
  const bossPts =
    state.abyss.bossKills * 14_000 + state.abyss.abyssBossKills * 28_000;
  const godhoodPts = state.thief.godhoodLevel * 8_000;
  const starPts = totalEquipStars * 3_500;
  const dodgePts = state.thief.perfectDodges * 1_500;
  const goldLogPts = Math.round(Math.log10(Math.max(10, state.thief.totalGoldStolen)) * 4_500);
  const bloodMoonPts = state.abyss.bloodMoonBonusScore;
  const diffMult = getDifficultyScoreMult(state.difficulty);
  return Math.round(
    (wavePts + bossPts + godhoodPts + starPts + dodgePts + goldLogPts + bloodMoonPts) * diffMult
  );
}

export function computeLiveInfiniteScore(state: GameState, totalEquipStars: number): number {
  const rawTotal = computeRawPerformanceScore(state, totalEquipStars);
  const banked = state.abyss.bankedFloorScore;
  const bloodPactMult = Math.pow(BLOOD_PACT_STEP, state.abyss.bloodPactStacks);
  if (banked <= 0 && state.abyss.bloodPactStacks === 0) {
    return rawTotal;
  }
  const unbankedRaw = Math.max(0, rawTotal - state.abyss.unbankedRawScore);
  return Math.round(banked + unbankedRaw * bloodPactMult);
}

// ============================================================
// Module 5: Attribute Tech Formulas & Two Exact Price Cliffs
// ============================================================
export function getAttackTechCost(tier: AttackTechTier, nextLevel: number): number {
  const cfg = ATTACK_TECH_CONFIGS.find((c) => c.tier === tier)!;
  if (tier === 'basic') {
    if (nextLevel <= BASIC_ATK_EARLY_COSTS.length) {
      return BASIC_ATK_EARLY_COSTS[nextLevel - 1];
    }
    const linear = 48_000 + (nextLevel - 10) * cfg.stepCost;
    if (nextLevel < cfg.cliffLevel) return linear;
    return Math.round(linear * 4 * Math.pow(1.14, nextLevel - cfg.cliffLevel));
  }
  const linear = cfg.baseCost + (nextLevel - 1) * cfg.stepCost;
  if (nextLevel >= cfg.cliffLevel) {
    return Math.round(linear * 4 * Math.pow(1.14, nextLevel - cfg.cliffLevel));
  }
  return linear;
}

export function getAttackTechCostPerAtk(tier: AttackTechTier, nextLevel: number): number {
  const cfg = ATTACK_TECH_CONFIGS.find((c) => c.tier === tier)!;
  return getAttackTechCost(tier, nextLevel) / cfg.gain;
}

export function getAttackSpeedCost(nextLevel: number): number {
  if (nextLevel < 1 || nextLevel > MAX_ASPD_LV) return Infinity;
  return ATTACK_SPEED_COSTS[nextLevel - 1];
}

export function getRangeTechCost(nextLevel: number): number {
  if (nextLevel < 1 || nextLevel > MAX_RANGE_LV) return Infinity;
  if (nextLevel <= RANGE_TECH_EARLY_COSTS.length) {
    return RANGE_TECH_EARLY_COSTS[nextLevel - 1];
  }
  return 2_200_000 + (nextLevel - 10) * 600_000;
}

export function getMultishotTechCost(nextLevel: number): number {
  if (nextLevel < 1 || nextLevel > MAX_MULTISHOT_LV) return Infinity;
  return MULTISHOT_TECH_COSTS[nextLevel - 1];
}

export function getGrowthTechCost(nextLevel: number): number {
  const lv = Math.max(1, nextLevel);
  if (lv <= GROWTH_TECH_EARLY_COSTS.length) {
    return GROWTH_TECH_EARLY_COSTS[lv - 1];
  }
  const linear = 4_200_000 + (lv - (GROWTH_TECH_EARLY_COSTS.length + 1)) * 3_300_000;
  return Math.round(linear * Math.pow(1.2, lv - (GROWTH_TECH_EARLY_COSTS.length + 1)));
}

// ============================================================
// Module 6: Resource Tech (Kill-count) & High Shop (Gold + Pop)
// ============================================================
export function getResTechCost(key: ResTechKey, nextLevel: number): number {
  const cfg = RES_TECH_CONFIGS.find((c) => c.key === key)!;
  if (cfg.maxLevel !== null && nextLevel > cfg.maxLevel) return Infinity;
  return cfg.baseCost + (nextLevel - 1) * cfg.stepCost;
}

export function getHighShopWoodCost(nextLevel: number): { gold: number; pop: number } {
  return {
    gold: 50_000 + (nextLevel - 1) * 10_000,
    pop: 1,
  };
}

export function getHighShopKillCost(nextLevel: number): { gold: number; pop: number } {
  return {
    gold: 50_000 + (nextLevel - 1) * 15_000,
    pop: 5,
  };
}

// ============================================================
// Module 8: Gold Mine Multiplier
// ============================================================
export function getGoldMineConfig(level: number) {
  const idx = Math.max(0, Math.min(GOLD_MINE_LEVELS.length - 1, level - 1));
  return GOLD_MINE_LEVELS[idx];
}

// ============================================================
// Module 1: WC3 Armor Reduction (ONLY reduces Basic White ATK!)
// ============================================================
export function getArmorReduction(armor: number): number {
  if (armor <= 0) return 0;
  return (0.06 * armor) / (1 + 0.06 * armor);
}

// ============================================================
// Abyssal Magic/Wave Toughness (深渊魔抗/韧性) from Wave 10 onward
// Smoothly mitigates armor-ignoring AGI/INT Waves, TianShu, Blade Storm & Thunder
// so late-game creeps aren't trivially 1-shot!
// ============================================================
export function getWaveDamageMitigation(wave: number): number {
  if (wave < 10) return 0;
  const t = Math.min(1, (wave - 10) / 30);
  // Smooth Abyssal Toughness ramp against armor-ignoring Waves/TianShu/Perks:
  // W10: 36% -> W15: 53% -> W20: 66% -> W30: 78% -> W40: 84% (100% preserved for W1..W40!)
  const base = 0.36 + (1 - Math.pow(1 - t, 1.7)) * 0.48;
  if (wave <= 40) return base;
  // W41+ Brutal Infinite Mitigation: rapidly hardens against waves/skills/perks toward 99.4%
  const d = wave - 40;
  const passThrough = 0.16 / (1 + 0.065 * d + 0.0085 * d * d);
  return Math.min(0.994, 1 - passThrough);
}

/** W41+ Progressive Unstoppable Tenacity: +3% CC/Slow/Stun/Knockback resist per wave, 100% at W74! */
export function getAbyssTenacity(wave: number): number {
  if (wave <= 40) return 0;
  return Math.min(1, (wave - 40) * 0.03);
}

/** W41+ Super-Exponential Monster HP Multiplier: compounding (1.36 + 0.01 * depth) per wave! */
export function getAbyssHpMultiplier(wave: number): number {
  if (wave <= 40) return 1;
  const depth = Math.floor(wave - 40);
  let mult = 1;
  for (let k = 1; k <= depth; k++) {
    mult *= 1.36 + 0.01 * k;
  }
  return mult;
}

// ============================================================
// Complete Derived Stats Calculator (All 12 GDD Modules Integrated)
// ============================================================
export function computeDerivedStats(state: GameState): DerivedStats {
  const {
    thief,
    attrTech,
    resTech,
    highShop,
    mine,
    ampTech,
    equipment,
    roguelike,
    archiveHook,
  } = state;

  // 1. Aggregate Thief Gamble Affixes
  let affixGoldPct = 0;
  let affixWoodPct = 0;
  let affixKillPct = 0;
  let affixGoldPerSec = 0;
  let affixAgiPerSec = 0;
  let affixIntPerSec = 0;
  let affixAgiPerKill = 0;
  let affixIntPerKill = 0;
  let affixAgiWavePct = 0;
  let affixIntWavePct = 0;

  for (const af of thief.affixes) {
    switch (af.type) {
      case 'gold_pct':
        affixGoldPct += af.value;
        break;
      case 'wood_pct':
        affixWoodPct += af.value;
        break;
      case 'kill_pct':
        affixKillPct += af.value;
        break;
      case 'gold_per_sec':
        affixGoldPerSec += af.value;
        break;
      case 'stat_per_sec':
        if (af.statTarget === 'int') affixIntPerSec += af.value;
        else affixAgiPerSec += af.value;
        break;
      case 'stat_per_kill':
        if (af.statTarget === 'int') affixIntPerKill += af.value;
        else affixAgiPerKill += af.value;
        break;
      case 'wave_dmg_pct':
        if (af.source === 'int') affixIntWavePct += af.value;
        else affixAgiWavePct += af.value;
        break;
    }
  }

  // 2. Aggregate Module 9 Equipment (6 Equipped + up to 9 Devoured; reserve NEVER counts while unequipped)
  let eqFlatAtk = 0;
  let eqFlatStr = 0;
  let eqFlatAgi = 0;
  let eqFlatInt = 0;
  let eqStrPct = 0;
  let eqAgiPct = 0;
  let eqIntPct = 0;
  let eqSecWood = 0;
  let eqWoodPerHit = 0;
  let eqSecAgi = 0;
  let eqBasicAtkDmgPct = 0;
  let eqPhysDmgPct = 0;
  let eqPhysCritDmgPct = 0;
  let eqMagicDmgPct = 0;
  let eqMagicCritDmgPct = 0;
  let sacredGoldPct = 0;
  let sacredAllStatPct = 0;
  let sacredCritDmg = 0;
  let sacredWoodPerHit = 0;
  let sacredTianShuProc = 0;

  const activeItems: EquipmentInstance[] = [];
  for (let i = 0; i < equipment.equipped.length; i++) {
    const it = equipment.equipped[i];
    if (it) activeItems.push(it);
  }
  for (let i = 0; i < equipment.devoured.length; i++) {
    activeItems.push(equipment.devoured[i]);
  }

  let totalEquipStars = 0;
  for (let i = 0; i < activeItems.length; i++) {
    const item = activeItems[i];
    const stars = Math.max(0, item.starLevel ?? 0);
    totalEquipStars += stars;
    const st = getEquipStats(item.kind, item.tierIndex, stars);
    eqFlatAtk += st.flatAtk;
    eqFlatStr += st.flatStr;
    eqFlatAgi += st.flatAgi;
    eqFlatInt += st.flatInt;
    eqStrPct += st.strPct;
    eqAgiPct += st.agiPct;
    eqIntPct += st.intPct;
    eqSecWood += st.secWood;
    eqWoodPerHit += st.woodPerHit;
    eqSecAgi += st.secAgi;
    eqBasicAtkDmgPct += st.basicAtkDmgPct;
    eqPhysDmgPct += st.physDmgPct;
    eqPhysCritDmgPct += st.physCritDmgPct;
    eqMagicDmgPct += st.magicDmgPct;
    eqMagicCritDmgPct += st.magicCritDmgPct;

    if (item.sacredAffix) {
      switch (item.sacredAffix.type) {
        case 'gold_pct':
          sacredGoldPct += item.sacredAffix.value;
          break;
        case 'all_stat_pct':
          sacredAllStatPct += item.sacredAffix.value;
          break;
        case 'crit_dmg':
          sacredCritDmg += item.sacredAffix.value;
          break;
        case 'wood_per_hit':
          sacredWoodPerHit += item.sacredAffix.value;
          break;
        case 'tianshu_proc':
          sacredTianShuProc += item.sacredAffix.value;
          break;
      }
    }
  }

  // 3. Module 10 Talents & Lucky Stats
  const qiefengStacks = roguelike.talentId === 'qiefeng' ? Math.floor(thief.totalHits / 1000) : 0;
  const qiefengBonusPct = qiefengStacks * 0.02; // +2% steal & +2% all dmg per 1,000 hits uncapped!
  const midasGoldPct = roguelike.talentId === 'midas' ? 0.35 : 0;
  const diligentAllStatPct = roguelike.talentId === 'diligent' ? thief.evoLevel * 0.04 : 0;
  const berserkAspdBonus = roguelike.talentId === 'berserk' ? 0.3 : 0;
  const berserkCritBonus = roguelike.talentId === 'berserk' ? 0.08 : 0;

  const luckySecKills = roguelike.luckyStats.secKills * 0.25;
  const luckyAllResPct = roguelike.luckyStats.allResPct * 0.15;
  const luckyKillStats = roguelike.luckyStats.killAllStats * 8;
  const luckySecStats = roguelike.luckyStats.secAllStats * 14;

  // 4. White Attack from 4-Tier Attack Techs + base + equipment + archive (+ Hero Innate STR/Atk scaling)
  const heroDef = getHeroDef(state.heroId);
  const rawWhiteAtk =
    THIEF_BASE_ATK +
    archiveHook.bonusBaseAtk +
    thief.bonusPerSecAtkAccum +
    thief.evoLevel * 15 +
    eqFlatAtk +
    attrTech.basicAtk * 120 +
    attrTech.advancedAtk * 1_200 +
    attrTech.superAtk * 8_000 +
    attrTech.divineAtk * 16_000;

  const heroAtkMult = state.heroId === 'berserker' ? heroDef.innateStrMult : 1.0;
  const atkPctMult = (1 + archiveHook.bonusAtkPct + roguelike.treasureAtkPctBonus) * heroAtkMult;
  const whiteAtk = Math.floor(rawWhiteAtk * atkPctMult);

  // 5. Three Primary Stats (STR / AGI / INT) with Glory/Archive + Equipment % + Talent + Sacred + Hero Class Innates
  const allStatMultBase = 1 + archiveHook.bonusAllStatPct + diligentAllStatPct + sacredAllStatPct;
  const berserkerFrenzyStrMult =
    state.heroId === 'berserker' && thief.berserkerFrenzyActive ? 1.35 : 1.0;
  const totalStr = Math.floor(
    (thief.baseStr + eqFlatStr) * (allStatMultBase + eqStrPct) * heroDef.innateStrMult * berserkerFrenzyStrMult
  );
  const totalAgi = Math.floor((thief.baseAgi + eqFlatAgi) * (allStatMultBase + eqAgiPct));
  const totalInt = Math.floor(
    (thief.baseInt + eqFlatInt) * (allStatMultBase + eqIntPct) * heroDef.innateIntMult
  );

  // 6. Active Combat Aura Effects (Single / Twin Aura via F4 Astrolabe / ☯ 四象光环合一 100% All 4!)
  const activeAura: CombatAuraId = thief.auras.active;
  const activeAuraLevel = Math.max(1, thief.auras.levels[activeAura] || 1);
  const omniAuraActive = Boolean(thief.auras.omniAuraActive);
  const secondaryAura: CombatAuraId | null =
    !omniAuraActive &&
    archiveHook.twinAuraEff > 0 &&
    thief.auras.secondary &&
    thief.auras.secondary !== activeAura &&
    (thief.auras.levels[thief.auras.secondary] ?? 0) >= 1
      ? thief.auras.secondary
      : null;

  const getAuraWeight = (id: CombatAuraId): { active: boolean; lv: number; mult: number } => {
    const lv = thief.auras.levels[id] ?? 0;
    if (omniAuraActive) {
      return { active: true, lv: Math.max(1, lv), mult: 1.0 };
    }
    if (activeAura === id) {
      return { active: true, lv: Math.max(1, lv), mult: 1.0 };
    }
    if (secondaryAura === id && lv >= 1) {
      return { active: true, lv, mult: archiveHook.twinAuraEff };
    }
    return { active: false, lv: 0, mult: 0 };
  };

  const wGold = getAuraWeight('gold');
  const wFrost = getAuraWeight('frost');
  const wHaste = getAuraWeight('haste');
  const wCrit = getAuraWeight('crit');

  const auraGoldBonusPct = wGold.active ? (0.25 + 0.12 * (wGold.lv - 1)) * wGold.mult : 0;
  const auraMinePigBurstPct = wGold.active ? (0.15 + 0.05 * (wGold.lv - 1)) * wGold.mult : 0;
  const auraFrostSlow = wFrost.active ? Math.min(0.45, (0.18 + 0.02 * wFrost.lv) * wFrost.mult) : 0;
  const auraHasteBonusPct = wHaste.active ? (0.2 + 0.06 * wHaste.lv) * wHaste.mult : 0;
  const auraArmorShredPct = wCrit.active ? 0.25 * wCrit.mult : 0;
  const auraCritChanceBonus = wCrit.active ? (0.06 + 0.015 * wCrit.lv) * wCrit.mult : 0;
  const auraAllDmgBonusPct = wCrit.active ? (0.2 + 0.1 * wCrit.lv) * wCrit.mult : 0;

  // Wave 41+ Limit-Break Sink 1: ✨ 神格破界 (+ F4 深渊先驱印 permanent resonance)
  const effectiveGodhood = thief.godhoodLevel + archiveHook.pioneerGodhoodLv;
  const godhoodDmgMult = Math.pow(GODHOOD_DMG_STEP, effectiveGodhood);
  const godhoodStealMult = 1 + GODHOOD_STEAL_STEP * effectiveGodhood;
  const difficultyScoreMult = getDifficultyScoreMult(state.difficulty);
  const bloodPactMult = Math.pow(BLOOD_PACT_STEP, state.abyss.bloodPactStacks);

  // 1 STR = +1 Base ATK (directly boosts gold steal!)
  const totalAtk = whiteAtk + totalStr;

  // Boss-Kill Synergy Perk Derived Modifiers
  const perks = roguelike.bossPerks;
  const hasPerk = (id: string) => perks.includes(id as never);
  const comboCapPct = hasPerk('combo_overdrive') ? 0.8 : 0.3;
  const waveProcChance = hasPerk('twin_wave') ? 0.18 : 0.1;
  const waveFanCount = hasPerk('twin_wave') ? 7 : 5;
  const equipBoxDiscountMult = hasPerk('lucky_chest') ? 0.85 : 1.0;
  const luckyBoxCritChance = hasPerk('lucky_chest') ? 0.28 : 0.12;
  const crystalGainMult = hasPerk('crystal_fission') ? 1.6 : 1.0;
  const pigRechargeSpeedMult = hasPerk('golden_ranch') ? 1.35 : 1.0;
  const towerAspdBonusPct = hasPerk('tower_plunder') ? 0.4 : 0;
  const aegisCdMult = hasPerk('aegis_wrath') ? 0.65 : 1.0;

  // Perfect Dodge Buff (+60% ASPD for 4s) & Live Steal/Hit Combo Bonus (up to +30% / +80% with Combo Overdrive!)
  const dodgeHasteBonusPct = thief.dodgeBuffTimer > 0 ? PERFECT_DODGE_ASPD_BONUS : 0;
  const comboGoldBonusPct = Math.min(comboCapPct, Math.floor(thief.comboCount / 10) * 0.015);

  const attacksPerSec =
    THIEF_BASE_ASPD *
    heroDef.innateAspdMult *
    (1 +
      attrTech.attackSpeed * 0.1 +
      berserkAspdBonus +
      archiveHook.bonusAspdPct +
      auraHasteBonusPct +
      dodgeHasteBonusPct);
  const attackRange = THIEF_BASE_RANGE + attrTech.attackRange * THIEF_RANGE_PER_LV;
  const multishotTargets = 1 + THIEF_INNATE_MULTISHOT + heroDef.innateMultishot + attrTech.multishot;

  const baseFixedSteal =
    THIEF_BASE_STEAL + resTech.fixedGoldSteal * 50 + archiveHook.bonusFixedGoldSteal;
  const evoStealMult = getEvoStealMult(thief.evoLevel);
  const goldBonusPct =
    resTech.goldBonus * 0.25 +
    affixGoldPct +
    luckyAllResPct +
    qiefengBonusPct +
    midasGoldPct +
    sacredGoldPct +
    archiveHook.bonusGoldPct +
    auraGoldBonusPct +
    comboGoldBonusPct;

  const woodBonusPct = affixWoodPct + luckyAllResPct;
  const killEfficiencyPct = resTech.killEfficiency * 0.08 + affixKillPct + luckyAllResPct;

  // Crit rates: ResTech caps at 30%, Treasures/Talents/Archive/Aura/Hero can add cleanly above 30% up to 95%
  const physCritChance = Math.min(
    0.95,
    Math.min(0.3, resTech.physCrit * 0.02) +
      roguelike.treasureCritBonus +
      berserkCritBonus +
      archiveHook.bonusCritChance +
      auraCritChanceBonus +
      heroDef.innateCritBonus
  );
  const magicCritChance = Math.min(
    0.95,
    Math.min(0.3, resTech.magicCrit * 0.02) +
      roguelike.treasureCritBonus +
      berserkCritBonus +
      archiveHook.bonusCritChance +
      auraCritChanceBonus +
      heroDef.innateCritBonus
  );

  // Module 7 Amp Tech + Equipment + Relics + Qiefeng + Crit Aura All-Dmg + ✨ Godhood Final Dmg Multiplier!
  const allDmgAuraMult = (1 + auraAllDmgBonusPct) * godhoodDmgMult;
  const physDmgMult =
    (1 + ampTech.physDmgPct + eqPhysDmgPct + archiveHook.bonusElemDmgPct) *
    (1 + qiefengBonusPct) *
    allDmgAuraMult;
  const magicDmgMult =
    (1 + ampTech.magicDmgPct + eqMagicDmgPct + archiveHook.bonusElemDmgPct + heroDef.innateMagicDmgBonus) *
    (1 + qiefengBonusPct) *
    allDmgAuraMult;
  const physCritMult = 2.0 + ampTech.physCritDmgPct + eqPhysCritDmgPct + sacredCritDmg;
  const magicCritMult = 2.0 + ampTech.magicCritDmgPct + eqMagicCritDmgPct + sacredCritDmg;

  // CRITICAL GDD RULE: basicAtkDmgPct (Amp Tech + 淬炼宝珠) ONLY boosts white hit damage, NEVER gold steal!
  const basicAtkDmgMult =
    (1 + ampTech.basicAtkDmgPct + eqBasicAtkDmgPct) * (1 + qiefengBonusPct) * allDmgAuraMult;

  // AGI & INT 5-wave damage (ignores armor completely!)
  const agiWaveDamage =
    totalAgi * 10 * physDmgMult * (1 + ampTech.agiWaveDmgPct + affixAgiWavePct);
  const intWaveDamage =
    totalInt * 10 * magicDmgMult * (1 + ampTech.intWaveDmgPct + affixIntWavePct);

  // TianShu proc chance (15% base + Relic 6 + Sacred; crystal_fission reduces effective CD by 25% -> x1.333 proc!)
  const rawTianShuProc = 0.15 + archiveHook.bonusTianShuProc + sacredTianShuProc;
  const tianshuProcChance = Math.min(
    0.65,
    hasPerk('crystal_fission') ? rawTianShuProc / 0.75 : rawTianShuProc
  );

  // Passive rates (Baseline +3/s + Gold-Wood Dual Mine + Meaningful Wood Techs + High Shop +5/pop!)
  const passiveGoldPerSec = 5 + thief.evoLevel * 12 + affixGoldPerSec + archiveHook.bonusGoldPerSec;
  const mineCfg = getGoldMineConfig(mine.level);
  const woodMultTotal = (1 + woodBonusPct) * godhoodStealMult;
  const basePassiveWoodRaw = BASELINE_PASSIVE_WOOD_PER_SEC;
  const mineWoodRaw = mineCfg.woodPerSec * (1 + state.wave * 0.08);
  const resWoodRaw =
    resTech.woodPerSec * (12 + thief.evoLevel * 2.0 + state.wave * 2.2);
  const highShopWoodRaw =
    highShop.woodPerSecLv * (5 + state.wave * 1.6);
  const equipArchiveWoodRaw = eqSecWood + archiveHook.bonusWoodPerSec;

  const basePassiveWoodPerSec = basePassiveWoodRaw * woodMultTotal;
  const mineWoodPerSec = mineWoodRaw * woodMultTotal;
  const resTechWoodPerSec = resWoodRaw * woodMultTotal;
  const highShopWoodPerSec = highShopWoodRaw * woodMultTotal;
  const equipArchiveWoodPerSec = equipArchiveWoodRaw * woodMultTotal;

  const passiveWoodPerSec =
    (basePassiveWoodRaw + mineWoodRaw + resWoodRaw + highShopWoodRaw + equipArchiveWoodRaw) *
    woodMultTotal;
  const passiveKillsPerSec =
    highShop.killPerSecLv * 0.1 + luckySecKills + archiveHook.bonusKillsPerSec;

  // Stat growth rates
  const secStrRate = attrTech.secStr * 2.5 + luckySecStats;
  const secAgiRate = attrTech.secAgi * 2.5 + affixAgiPerSec + eqSecAgi + luckySecStats;
  const secIntRate = attrTech.secInt * 2.5 + affixIntPerSec + luckySecStats;
  const killStrGain = attrTech.killStr * 2.55 + luckyKillStats + archiveHook.bonusKillAllStats;
  const killAgiGain =
    attrTech.killAgi * 2.55 + affixAgiPerKill + luckyKillStats + archiveHook.bonusKillAllStats;
  const killIntGain =
    attrTech.killInt * 2.55 + affixIntPerKill + luckyKillStats + archiveHook.bonusKillAllStats;

  // Wood-on-Hit (普攻窃木): Lv.0 starts with baseline +2 wood/hit; W1-W22 boosted +70% so early tiers feel snappy!
  const verdOrbBonus = eqWoodPerHit + sacredWoodPerHit;
  const earlyWoodBoost = state.wave <= 22 ? 1.7 : state.wave <= 30 ? 1.3 : 1.0;
  const baseEvoWoodPerHit = Math.floor(
    (thief.evoLevel >= 1 ? 2 + thief.evoLevel * 1.55 : 2) * earlyWoodBoost + verdOrbBonus
  );
  const woodPerHit = Math.round((baseEvoWoodPerHit + archiveHook.bonusWoodPerHit) * godhoodStealMult);

  // Gold Steal Formula (Exact GDD — completely unaffected by basicAtkDmgMult!):
  const buffMult = roguelike.goldBuffTimer > 0 ? roguelike.goldBuffMult : 1;
  const bloodMoonGoldMult = state.abyss.calamityId === 'blood_moon' ? 1.5 : 1.0;
  const baseStealCore =
    (baseFixedSteal + THIEF_ATK_STEAL_RATIO * totalAtk) *
    evoStealMult *
    (1 + goldBonusPct) *
    buffMult *
    godhoodStealMult *
    bloodMoonGoldMult;

  const mineMult = getGoldMineConfig(mine.level).stealRate;
  const pigEvo = getGoldenPigEvolution(state.wave);
  const pigStealMult = pigEvo.baseStealMult + archiveHook.bonusPigStealMult;
  const minePigBurstMult = 1 + auraMinePigBurstPct;
  const goldStealCreep = Math.max(1, Math.round(baseStealCore * 1.0));
  const goldStealMine = Math.max(1, Math.round(baseStealCore * mineMult * minePigBurstMult));
  const goldStealPig = Math.max(1, Math.round(baseStealCore * pigStealMult * minePigBurstMult));

  // Golden Standing Spot check
  const distToMine = Math.hypot(thief.x - GOLD_MINE_POS.x, thief.y - GOLD_MINE_POS.y);
  const distToGoldenSpot = Math.hypot(thief.x - GOLDEN_SPOT.x, thief.y - GOLDEN_SPOT.y);
  const worldRangePx = getVisualRangeRadius(attackRange);
  const distToRoad = Math.min(Math.abs(thief.y - 274), Math.abs(thief.y - 586));
  const inGoldenSpot =
    (distToMine <= worldRangePx + GOLD_MINE_POS.radius && distToRoad <= worldRangePx + 20) ||
    distToGoldenSpot <= GOLDEN_SPOT.radius + 12;

  // Combat power metric
  const avgAgiDps =
    totalAgi > 0
      ? attacksPerSec * waveProcChance * waveFanCount * agiWaveDamage * (1 + physCritChance * (physCritMult - 1))
      : 0;
  const avgIntDps =
    totalInt > 0
      ? attacksPerSec * waveProcChance * waveFanCount * intWaveDamage * (1 + magicCritChance * (magicCritMult - 1))
      : 0;
  const whiteDps = totalAtk * attacksPerSec * multishotTargets * basicAtkDmgMult;
  const combatPower = Math.floor(
    whiteDps * 0.6 + (avgAgiDps + avgIntDps) * 1.2 + thief.evoLevel * 500 + perks.length * 1500
  );

  return {
    whiteAtk,
    totalStr,
    totalAgi,
    totalInt,
    totalAtk,
    attacksPerSec,
    attackRange,
    multishotTargets,
    baseFixedSteal,
    evoStealMult,
    goldBonusPct,
    woodBonusPct,
    killEfficiencyPct,
    physCritChance,
    magicCritChance,
    physCritMult,
    magicCritMult,
    physDmgMult,
    magicDmgMult,
    basicAtkDmgMult,
    agiWaveDamage,
    intWaveDamage,
    tianshuProcChance,
    passiveGoldPerSec,
    passiveWoodPerSec,
    basePassiveWoodPerSec,
    mineWoodPerSec,
    resTechWoodPerSec,
    highShopWoodPerSec,
    equipArchiveWoodPerSec,
    passiveKillsPerSec,
    secStrRate,
    secAgiRate,
    secIntRate,
    killStrGain,
    killAgiGain,
    killIntGain,
    woodPerHit,
    goldStealCreep,
    goldStealMine,
    goldStealPig,
    pigStealMult,
    mineMult,
    combatPower,
    inGoldenSpot,
    qiefengStacks,
    equipFlatAtk: eqFlatAtk,
    equipStrPct: eqStrPct,
    equipAgiPct: eqAgiPct,
    activeAura,
    activeAuraLevel,
    auraGoldBonusPct,
    auraMinePigBurstPct,
    auraFrostSlow,
    auraHasteBonusPct,
    auraArmorShredPct,
    auraCritChanceBonus,
    auraAllDmgBonusPct,
    comboGoldBonusPct,
    comboCapPct,
    dodgeHasteBonusPct,
    waveProcChance,
    waveFanCount,
    equipBoxDiscountMult,
    luckyBoxCritChance,
    crystalGainMult,
    pigRechargeSpeedMult,
    towerAspdBonusPct,
    aegisCdMult,
    godhoodDmgMult,
    godhoodStealMult,
    totalEquipStars,
    omniAuraActive,
    secondaryAura,
    difficultyScoreMult,
    bloodPactMult,
  };
}

export function getVisualRangeRadius(logicalRange: number): number {
  return 104 + logicalRange * 0.25;
}
