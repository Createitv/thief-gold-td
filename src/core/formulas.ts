import {
  ATTACK_SPEED_COSTS,
  ATTACK_TECH_CONFIGS,
  GOLD_MINE_LEVELS,
  GOLD_MINE_POS,
  GOLD_PIG_STEAL_MULT,
  GOLDEN_SPOT,
  MAX_ASPD_LV,
  MAX_MULTISHOT_LV,
  MAX_RANGE_LV,
  RES_TECH_CONFIGS,
  THIEF_ATK_STEAL_RATIO,
  THIEF_BASE_ASPD,
  THIEF_BASE_ATK,
  THIEF_BASE_RANGE,
  THIEF_BASE_STEAL,
  THIEF_INNATE_MULTISHOT,
  THIEF_MAX_EVO,
} from './constants';
import type { AttackTechTier, DerivedStats, GameState, ResTechKey } from './types';

// ============================================================
// Module 3: Thief Evolution Formula (Exact: 200*n^2 wood, 40000*n^2 gold)
// ============================================================
export function getEvoCost(nextLevel: number): { wood: number; gold: number } {
  const n = Math.max(1, Math.min(THIEF_MAX_EVO, nextLevel));
  return {
    wood: 200 * n * n,
    gold: 40_000 * n * n,
  };
}

/**
 * Evolution Multiplier:
 * Lv.0 = 1.0x
 * Lv.1 = 2.0x ("起步偷金翻倍")
 * Lv.2 = 3.2x, Lv.3 = 4.6x, Lv.4 = 6.2x, Lv.5 = 8.0x ... scales smoothly up to Lv.51
 */
export function getEvoStealMult(evoLevel: number): number {
  if (evoLevel <= 0) return 1.0;
  return 1.0 + evoLevel * 0.9 + 0.1 * evoLevel * evoLevel;
}

// ============================================================
// Module 5: Attribute Tech Formulas & Two Exact Price Cliffs
// ============================================================

/**
 * 4-Tier White Attack Tech:
 * Lv.1..30: baseCost + (nextLevel - 1) * stepCost
 * Lv.31+:   EXACT 4x PRICE CLIFF!
 */
export function getAttackTechCost(tier: AttackTechTier, nextLevel: number): number {
  const cfg = ATTACK_TECH_CONFIGS.find((c) => c.tier === tier)!;
  const linear = cfg.baseCost + (nextLevel - 1) * cfg.stepCost;
  if (nextLevel >= cfg.cliffLevel) {
    return linear * 4;
  }
  return linear;
}

export function getAttackTechCostPerAtk(tier: AttackTechTier, nextLevel: number): number {
  const cfg = ATTACK_TECH_CONFIGS.find((c) => c.tier === tier)!;
  return getAttackTechCost(tier, nextLevel) / cfg.gain;
}

/**
 * Attack Speed Tech (max 30):
 * Lv.1=4w, Lv.2=12w, Lv.3=20w ... Lv.20=200w -> Lv.21 CLIFF jumps to 800w/lv!
 */
export function getAttackSpeedCost(nextLevel: number): number {
  if (nextLevel < 1 || nextLevel > MAX_ASPD_LV) return Infinity;
  return ATTACK_SPEED_COSTS[nextLevel - 1];
}

/** Attack Range Tech (max 40): starts 100w, +50w/lv */
export function getRangeTechCost(nextLevel: number): number {
  if (nextLevel < 1 || nextLevel > MAX_RANGE_LV) return Infinity;
  return 1_000_000 + (nextLevel - 1) * 500_000;
}

/** Multishot Tech (max 10): starts 500w, +500w/lv */
export function getMultishotTechCost(nextLevel: number): number {
  if (nextLevel < 1 || nextLevel > MAX_MULTISHOT_LV) return Infinity;
  return 5_000_000 + (nextLevel - 1) * 5_000_000;
}

/**
 * Per-Second & Per-Kill STR/AGI/INT Tech (no cap):
 * Starts 400w, rises linearly so Lv.30 ≈ 1亿 gold (GDD exact anchor)
 */
export function getGrowthTechCost(nextLevel: number): number {
  return 4_000_000 + (nextLevel - 1) * 3_300_000;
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
// Complete Derived Stats Calculator (includes Stage 2 hooks)
// ============================================================
export function computeDerivedStats(state: GameState): DerivedStats {
  const { thief, attrTech, resTech, highShop, mine, ampTech, roguelikeHook, archiveHook } = state;

  // Aggregate gamble affixes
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

  // White Attack from 4-Tier Attack Techs + base + small evo base growth
  const rawWhiteAtk =
    THIEF_BASE_ATK +
    archiveHook.bonusBaseAtk +
    thief.evoLevel * 15 +
    attrTech.basicAtk * 120 +
    attrTech.advancedAtk * 1_200 +
    attrTech.superAtk * 8_000 +
    attrTech.divineAtk * 16_000;

  const whiteAtk = Math.floor(rawWhiteAtk * (1 + archiveHook.bonusAtkPct));

  // Stats with Stage 2 archive % hook
  const statMult = 1 + archiveHook.bonusAllStatPct;
  const totalStr = Math.floor(thief.baseStr * statMult);
  const totalAgi = Math.floor(thief.baseAgi * statMult);
  const totalInt = Math.floor(thief.baseInt * statMult);

  // 1 STR = +1 Base ATK (directly boosts gold steal!)
  const totalAtk = whiteAtk + totalStr;

  const attacksPerSec = THIEF_BASE_ASPD * (1 + attrTech.attackSpeed * 0.1);
  const attackRange = THIEF_BASE_RANGE + attrTech.attackRange * 50;
  const multishotTargets = 1 + THIEF_INNATE_MULTISHOT + attrTech.multishot;

  const baseFixedSteal = THIEF_BASE_STEAL + resTech.fixedGoldSteal * 50;
  const evoStealMult = getEvoStealMult(thief.evoLevel);
  const goldBonusPct = resTech.goldBonus * 0.25 + affixGoldPct;
  const woodBonusPct = affixWoodPct;
  const killEfficiencyPct = resTech.killEfficiency * 0.08 + affixKillPct;

  const physCritChance = Math.min(0.3, resTech.physCrit * 0.02);
  const magicCritChance = Math.min(0.3, resTech.magicCrit * 0.02);
  const physCritMult = 2.0 + ampTech.physCritDmgPct;
  const magicCritMult = 2.0 + ampTech.magicCritDmgPct;

  // AGI & INT 5-wave damage (ignores armor completely!)
  const agiWaveDamage =
    totalAgi * 10 * (1 + ampTech.physDmgPct) * (1 + ampTech.agiWaveDmgPct + affixAgiWavePct);
  const intWaveDamage =
    totalInt * 10 * (1 + ampTech.magicDmgPct) * (1 + ampTech.intWaveDmgPct + affixIntWavePct);

  // Passive rates
  const passiveGoldPerSec = 5 + thief.evoLevel * 12 + affixGoldPerSec;
  const rawWoodPerSec = resTech.woodPerSec * 5 + highShop.woodPerSecLv * 0.2;
  const passiveWoodPerSec = rawWoodPerSec * (1 + woodBonusPct);
  const passiveKillsPerSec = highShop.killPerSecLv * 0.1;

  // Stat growth rates (Lv.30 kill stat = 76.5/kill -> 2.55 per lv)
  const secStrRate = attrTech.secStr * 2.5;
  const secAgiRate = attrTech.secAgi * 2.5 + affixAgiPerSec;
  const secIntRate = attrTech.secInt * 2.5 + affixIntPerSec;
  const killStrGain = attrTech.killStr * 2.55;
  const killAgiGain = attrTech.killAgi * 2.55 + affixAgiPerKill;
  const killIntGain = attrTech.killInt * 2.55 + affixIntPerKill;

  // Wood on hit (base small tick at evo 1+ or archive hook; ensures multishot procs wood-on-hit visibly!)
  const woodPerHit = (thief.evoLevel >= 1 ? 0.25 : 0) + archiveHook.bonusWoodPerHit;

  // Gold Steal Formula (Exact GDD):
  // (baseSteal + atkStealRatio * (whiteAtk + STR)) * evoMult * (1 + goldBonusPct) * targetMult * roguelikeBuff
  const buffMult = roguelikeHook.goldBuffTimer > 0 ? roguelikeHook.goldBuffMult : 1;
  const baseStealCore =
    (baseFixedSteal + THIEF_ATK_STEAL_RATIO * totalAtk) * evoStealMult * (1 + goldBonusPct) * buffMult;

  const mineMult = getGoldMineConfig(mine.level).stealRate;
  const goldStealCreep = Math.max(1, Math.round(baseStealCore * 1.0));
  const goldStealMine = Math.max(1, Math.round(baseStealCore * mineMult));
  const goldStealPig = Math.max(1, Math.round(baseStealCore * GOLD_PIG_STEAL_MULT));

  // Check if thief is at/covering the Golden Standing Spot (can reach BOTH road corridor & Gold Mine)
  const distToMine = Math.hypot(thief.x - GOLD_MINE_POS.x, thief.y - GOLD_MINE_POS.y);
  const distToGoldenSpot = Math.hypot(thief.x - GOLDEN_SPOT.x, thief.y - GOLDEN_SPOT.y);
  const worldRangePx = getVisualRangeRadius(attackRange);
  // Middle road y = 274, bottom road y = 586
  const distToRoad = Math.min(Math.abs(thief.y - 274), Math.abs(thief.y - 586));
  const inGoldenSpot =
    (distToMine <= worldRangePx + GOLD_MINE_POS.radius && distToRoad <= worldRangePx + 20) ||
    distToGoldenSpot <= GOLDEN_SPOT.radius + 12;

  // Combat power metric
  const avgAgiDps = totalAgi > 0 ? attacksPerSec * 0.1 * 5 * agiWaveDamage * (1 + physCritChance * (physCritMult - 1)) : 0;
  const avgIntDps = totalInt > 0 ? attacksPerSec * 0.1 * 5 * intWaveDamage * (1 + magicCritChance * (magicCritMult - 1)) : 0;
  const whiteDps = totalAtk * attacksPerSec * multishotTargets * (1 + ampTech.basicAtkDmgPct);
  const combatPower = Math.floor(whiteDps * 0.6 + (avgAgiDps + avgIntDps) * 1.2 + thief.evoLevel * 500);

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
    agiWaveDamage,
    intWaveDamage,
    passiveGoldPerSec,
    passiveWoodPerSec,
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
    mineMult,
    combatPower,
    inGoldenSpot,
  };
}

/**
 * Converts logical GDD range (400..2400) into Canvas world pixel radius so:
 * - Range 400 = 138px (tight local reach)
 * - Range 1000 (Golden Standing Spot milestone!) = 265px (simultaneously covers Gold Mine + middle & bottom corridor!)
 * - Range 2400 (max Lv.40) = 560px (covers entire map core!)
 */
export function getVisualRangeRadius(logicalRange: number): number {
  return 54 + logicalRange * 0.211;
}
