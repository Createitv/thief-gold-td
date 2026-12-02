import {
  ATTACK_TECH_CONFIGS,
  COMBAT_AURAS,
  GAMBLE_COSTS,
  GATE_AEGIS_UPGRADE_COSTS,
  GOLD_MINE_LEVELS,
  MAX_ASPD_LV,
  MAX_AURA_LV,
  MAX_GATE_AEGIS_LV,
  MAX_MULTISHOT_LV,
  MAX_RANGE_LV,
  MAX_TOWER_LV,
  OMNI_AURA_UNLOCK_COST,
  RES_TECH_CONFIGS,
  ROW1_CHALLENGES,
  THIEF_MAX_EVO,
  TOWER_FROST_AURA_COST,
  TOWER_STORM_BOLT_COST,
  TOWER_UPGRADE_COSTS,
} from './constants';
import type { GameEngine } from './engine';
import {
  getAttackSpeedCost,
  getAttackTechCost,
  getAuraUpgradeCost,
  getEvoCost,
  getGodhoodCost,
  getGrowthTechCost,
  getHighShopKillCost,
  getHighShopWoodCost,
  getMultishotTechCost,
  getRangeTechCost,
  getResTechCost,
} from './formulas';
import { metaStore } from './metaStore';
import {
  AMP_TECH_CONFIGS,
  EQUIP_SAINT_COST,
  TIANSHU_COMPREHEND_COST,
  getAmpTechCost,
  getTianShuUpgradeCost,
} from './stage2Data';
import type { BottomTab } from './types';

export interface DockBadgeCounts {
  tabs: Record<BottomTab, number>;
  techAttr: number;
  techRes: number;
  techAmp: number;
  f4Count: number;
  hasBagMerge: boolean;
}

export function canMergeAnyInBag(engine: GameEngine): boolean {
  const eq = engine.state.equipment;
  // 1. Check Smart Cross-Merge (Equipped + Bag same kind & same tierIndex 0..8)
  const kindTierCounts = new Map<string, { eq: number; total: number }>();
  for (let i = 0; i < eq.equipped.length; i++) {
    const it = eq.equipped[i];
    if (it && it.tierIndex <= 8) {
      const k = `${it.kind}_${it.tierIndex}`;
      const entry = kindTierCounts.get(k) ?? { eq: 0, total: 0 };
      entry.eq++;
      entry.total++;
      kindTierCounts.set(k, entry);
      if (entry.eq >= 1 && entry.total >= 3) return true;
    }
  }
  const bagCounts = new Int32Array(9);
  for (let i = 0; i < eq.bag.length; i++) {
    const it = eq.bag[i];
    if (it && it.tierIndex <= 8) {
      const k = `${it.kind}_${it.tierIndex}`;
      const entry = kindTierCounts.get(k);
      if (entry) {
        entry.total++;
        if (entry.eq >= 1 && entry.total >= 3) return true;
      }
      bagCounts[it.tierIndex]++;
      if (bagCounts[it.tierIndex] >= 3) return true;
    }
  }
  return false;
}

export function getCheapestResTechCost(engine: GameEngine): number {
  let cheapest = Infinity;
  for (const cfg of RES_TECH_CONFIGS) {
    const lv = engine.state.resTech[cfg.key];
    if (cfg.maxLevel !== null && lv >= cfg.maxLevel) continue;
    const c = getResTechCost(cfg.key, lv + 1);
    if (c < cheapest) cheapest = c;
  }
  return cheapest;
}

export function computeDockBadges(engine: GameEngine): DockBadgeCounts {
  const { state } = engine;
  const { thief, attrTech, resTech, highShop, challenges, equipment, roguelike, ampTech, tianshuSlots } =
    state;

  // 1. Thief tab: Evolution / Godhood ready + Omni Aura unlock + affordable aura unlock/upgrade + affordable gamble
  let thiefCount = 0;
  if (thief.evoLevel < THIEF_MAX_EVO) {
    const nextEvo = getEvoCost(thief.evoLevel + 1);
    if (state.wood >= nextEvo.wood && state.gold >= nextEvo.gold) thiefCount++;
  } else {
    const nextGod = getGodhoodCost(thief.godhoodLevel + 1);
    if (state.wood >= nextGod.wood && state.gold >= nextGod.gold) thiefCount++;
  }
  if (engine.canUnlockOmniAura() && state.gold >= OMNI_AURA_UNLOCK_COST) {
    thiefCount++;
  }
  for (const a of COMBAT_AURAS) {
    const lv = thief.auras.levels[a.id];
    if (lv < MAX_AURA_LV) {
      const cost = getAuraUpgradeCost(lv + 1);
      if (state.gold >= cost.gold && state.wood >= cost.wood) thiefCount++;
    }
  }
  const agiCost = thief.agiGambleLevel === 0 ? GAMBLE_COSTS[0] : thief.agiGambleLevel === 1 ? GAMBLE_COSTS[1] : Infinity;
  const intCost = thief.intGambleLevel === 0 ? GAMBLE_COSTS[0] : thief.intGambleLevel === 1 ? GAMBLE_COSTS[1] : Infinity;
  if (state.gold >= agiCost) thiefCount++;
  if (state.gold >= intCost) thiefCount++;

  // 2. Equip tab: N/R box affordable when <6 equipped, or merge ready, or better gear in bag, or Z+ breakthrough ready
  let equipCount = 0;
  const equippedCount = equipment.equipped.filter(Boolean).length;
  const hasEmptySlot =
    equipment.equipped.some((s) => s === null) || equipment.bag.some((s) => s === null);
  const hasBagMerge = canMergeAnyInBag(engine);
  const nCost = engine.getEquipBoxCost('N');
  const rCost = engine.getEquipBoxCost('R');
  if (equippedCount < 6 && hasEmptySlot) {
    if (state.gold >= nCost) equipCount++;
    if (state.gold >= rCost) equipCount++;
  }
  if (hasBagMerge) equipCount++;
  if (engine.hasBetterEquipInBag()) equipCount++;
  const hasZPlus =
    equipment.equipped.some((x) => x?.tierIndex === 9) ||
    equipment.bag.some((x) => x?.tierIndex === 9);
  if (hasZPlus && state.gold >= EQUIP_SAINT_COST) equipCount++;

  // 3. Challenge tab: Ready non-cooling Row 1 challenges + Golden Pig charges
  let challengeCount = 0;
  for (const k of ROW1_CHALLENGES) {
    if (k === 'pop' && state.popTotalEarned >= state.maxPop) continue;
    if (challenges.cooldowns[k] <= 0) challengeCount++;
  }
  if (challenges.pigCharges > 0) challengeCount += challenges.pigCharges;

  // 4. Tech tab: Attribute tech + Kill-Resource tech / High Shop
  let techAttr = 0;
  for (const cfg of ATTACK_TECH_CONFIGS) {
    const cost = getAttackTechCost(cfg.tier, attrTech[cfg.stateKey] + 1);
    if (state.gold >= cost) techAttr++;
  }
  if (attrTech.attackSpeed < MAX_ASPD_LV && state.gold >= getAttackSpeedCost(attrTech.attackSpeed + 1)) {
    techAttr++;
  }
  if (attrTech.attackRange < MAX_RANGE_LV && state.gold >= getRangeTechCost(attrTech.attackRange + 1)) {
    techAttr++;
  }
  if (attrTech.multishot < MAX_MULTISHOT_LV && state.gold >= getMultishotTechCost(attrTech.multishot + 1)) {
    techAttr++;
  }
  if (
    (attrTech.secAgi === 0 || attrTech.secInt === 0 || attrTech.secStr === 0) &&
    state.gold >= getGrowthTechCost(1)
  ) {
    techAttr++;
  }

  let techRes = 0;
  for (const cfg of RES_TECH_CONFIGS) {
    const lv = resTech[cfg.key];
    if (cfg.maxLevel !== null && lv >= cfg.maxLevel) continue;
    if (state.kills >= getResTechCost(cfg.key, lv + 1)) techRes++;
  }
  const wShop = getHighShopWoodCost(highShop.woodPerSecLv + 1);
  if (state.gold >= wShop.gold && state.pop >= wShop.pop) techRes++;
  const kShop = getHighShopKillCost(highShop.killPerSecLv + 1);
  if (state.gold >= kShop.gold && state.pop >= kShop.pop) techRes++;

  // 4c. Tech tab — Amp specialization (7 independent damage multipliers)
  let techAmp = 0;
  const ampLvMap = {
    physDmg: ampTech.physDmgLv,
    physCritDmg: ampTech.physCritDmgLv,
    agiWaveDmg: ampTech.agiWaveDmgLv,
    magicDmg: ampTech.magicDmgLv,
    magicCritDmg: ampTech.magicCritDmgLv,
    intWaveDmg: ampTech.intWaveDmgLv,
    basicAtkDmg: ampTech.basicAtkDmgLv,
  };
  for (const cfg of AMP_TECH_CONFIGS) {
    if (state.gold >= getAmpTechCost(cfg.key, ampLvMap[cfg.key] + 1)) techAmp++;
  }

  // 5. TianShu tab: crystal comprehend/upgrade (4 Monk Arcane slots)
  let tianshuCount = 0;
  for (const slot of tianshuSlots) {
    const cost = slot.skillId ? getTianShuUpgradeCost(slot.level) : TIANSHU_COMPREHEND_COST;
    if (state.crystals >= cost) tianshuCount++;
  }

  // 6. Gamble / Roguelike tab: pending boss synergy draft, unpicked talent, lucky points, treasure/reroll, or ready 3:00 investment
  let gambleCount = 0;
  if (roguelike.bossDraftQueue.length > 0) gambleCount += roguelike.bossDraftQueue.length;
  if (!roguelike.talentId) gambleCount++;
  if (roguelike.luckyPoints > 0) gambleCount += roguelike.luckyPoints;
  if (roguelike.treasureModalOpen || roguelike.treasureRerolls > 0) gambleCount++;
  if (roguelike.investCooldown <= 0 && !roguelike.activeInvestment && state.gold >= 20_000) gambleCount++;

  // 7. Defense tab: Gold Mine upgrade + Tower Level/Frost/Storm + Gate Aegis upgrade
  let defenseCount = 0;
  if (state.mine.level < GOLD_MINE_LEVELS.length && state.gold >= GOLD_MINE_LEVELS[state.mine.level].cost) {
    defenseCount++;
  }
  for (const t of state.towers) {
    if (t.level < MAX_TOWER_LV && state.gold >= (TOWER_UPGRADE_COSTS[t.level] ?? Infinity)) {
      defenseCount++;
    }
    if (!t.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST) defenseCount++;
    if (!t.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST) defenseCount++;
  }
  if (
    state.gateAegis.level < MAX_GATE_AEGIS_LV &&
    state.gold >= (GATE_AEGIS_UPGRADE_COSTS[state.gateAegis.level] ?? Infinity)
  ) {
    defenseCount++;
  }

  // 8. Quests & F4 Archive counts
  metaStore.ensurePeriodicResets();
  const meta = metaStore.data;
  const bg = meta.beginner;
  const d = meta.daily;
  const w = meta.weekly;
  let questsCount = 0;
  if (bg.step1Done && !bg.step1Claimed) questsCount++;
  if (bg.step2Done && !bg.step2Claimed) questsCount++;
  if (bg.step3Done && !bg.step3Claimed) questsCount++;
  if (bg.step4Done && !bg.step4Claimed) questsCount++;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (meta.signInDay < 6 && meta.lastSignInDate !== todayKey) questsCount++;
  if (!d.loginClaimed) questsCount++;
  if (!d.game1Claimed && d.gamesCompleted >= 1) questsCount++;
  if (!d.game3Claimed && d.gamesCompleted >= 3) questsCount++;
  if (!d.pigsClaimed && d.pigsSummoned >= 5) questsCount++;
  if (!d.beastsClaimed && d.beastsDefeated >= 3) questsCount++;
  if (!w.clear10Claimed && w.clears >= 10) questsCount++;
  if (!w.trial3Claimed && w.trialClears >= 3) questsCount++;

  let bpClaimable = 0;
  const bpLv = metaStore.getBpLevel();
  for (let lv = 1; lv <= bpLv; lv++) {
    if (!meta.bpClaimedLevels.includes(lv)) bpClaimable++;
  }
  questsCount += bpClaimable;

  let f4Count = bpClaimable;
  if (meta.normalTickets >= 10) f4Count += Math.floor(meta.normalTickets / 10);
  if (meta.redTickets >= 1) f4Count += meta.redTickets;
  if (meta.signInDay < 6 && meta.lastSignInDate !== todayKey) f4Count++;
  if (!d.loginClaimed) f4Count++;

  return {
    tabs: {
      thief: thiefCount,
      equip: equipCount,
      challenge: challengeCount,
      tech: techAttr + techRes + techAmp,
      tianshu: tianshuCount,
      gamble: gambleCount,
      defense: defenseCount,
      quests: questsCount,
    },
    techAttr,
    techRes,
    techAmp,
    f4Count,
    hasBagMerge,
  };
}
