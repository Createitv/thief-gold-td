import { ABYSS_ASTROLABE_UPGRADES } from './constants';
import {
  GACHA_ITEMS,
  GIFT_CODES,
  GLORY_VALUES,
  PHANTOM_BEASTS,
  SIGN_IN_REWARDS,
  type GachaItemDef,
} from './stage2Data';
import type {
  GachaRarity,
  PhantomBeastId,
  TrialId,
} from './types';

export const META_STORAGE_KEY = 'thief_gold_td_meta_v1';

export interface DailyQuestState {
  dateKey: string;
  loginClaimed: boolean;
  gamesCompleted: number;
  game1Claimed: boolean;
  game3Claimed: boolean;
  pigsSummoned: number;
  pigsClaimed: boolean;
  beastsDefeated: number;
  beastsClaimed: boolean;
}

export interface WeeklyQuestState {
  weekKey: string;
  clears: number;
  clear10Claimed: boolean;
  trialClears: number;
  trial3Claimed: boolean;
}

export interface BeginnerGuideState {
  step1Done: boolean; // Blink to Golden Spot -> 4万金
  step1Claimed: boolean;
  step2Done: boolean; // Auto-Challenge 1 + ASPD Lv.1 -> 200木
  step2Claimed: boolean;
  step3Done: boolean; // Evo Lv.1 -> 普通券×2
  step3Claimed: boolean;
  step4Done: boolean; // Summon Pig & reach Wave 5 -> 普通券×8
  step4Claimed: boolean;
}

export interface BeastArchiveRecord {
  totalKills: number;
  todayKills: number;
  todayDate: string;
}

export interface AbyssUpgradesState {
  twinAuraLv: number; // 0..5 双生光环权
  forgeHammerLv: number; // 0..5 神匠连跳锤
  pioneerMarkLv: number; // 0..5 深渊先驱印
}

export interface MetaSaveState {
  version: 1;
  normalTickets: number;
  redTickets: number;
  redShards: number;
  normalPityCounter: number; // 0..9, 10th guaranteed SSR
  redFirstTenUrDone: boolean;
  gloryPoints: number;
  collection: Record<string, number>; // itemId -> count owned
  firstClears: number[]; // N difficulties first-cleared (e.g. [1,2,3,4,5])
  beasts: Record<PhantomBeastId, BeastArchiveRecord>;
  relics: Record<TrialId, boolean>;
  endlessBestFloor: number;
  abyssCrystals: number;
  abyssBestScore: number;
  abyssUpgrades: AbyssUpgradesState;
  signInDay: number; // 0..6 claimed
  lastSignInDate: string;
  bpXp: number; // 100 xp per level, max Lv.30
  bpClaimedLevels: number[];
  daily: DailyQuestState;
  weekly: WeeklyQuestState;
  beginner: BeginnerGuideState;
  redeemedCodes: string[];
  unlockedIceAura: boolean;
  equipIceAura: boolean;
  equipMaskSkin: boolean; // Unlocked at BP Lv.15 (or toggleable once unlocked)
  equipBpAura: boolean; // Unlocked at BP Lv.30
}

export interface ComputedMetaBonuses {
  gloryPoints: number;
  bonusAllStatPct: number;
  bonusAtkPct: number;
  bonusBaseAtk: number;
  bonusWoodPerHit: number;
  bonusGoldPerSec: number;
  bonusWoodPerSec: number;
  bonusKillsPerSec: number;
  bonusAtkPerSec: number;
  bonusFixedGoldSteal: number;
  bonusGoldPct: number;
  bonusCritChance: number;
  bonusAspdPct: number;
  bonusElemDmgPct: number;
  bonusKillAllStats: number;
  bonusPigStealMult: number;
  bonusTianShuProc: number;
  hasCrystalWand: boolean;
  crystalBonus: number;
  activeIceAura: boolean;
  activeMaskSkin: boolean;
  activeBpAura: boolean;
  twinAuraEff: number;
  forgeDoubleJumpBonus: number;
  pioneerGodhoodLv: number;
}

export interface GachaPullResult {
  item: GachaItemDef;
  isNew: boolean;
  gloryAdded: number;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey(): string {
  const d = new Date();
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - oneJan.getTime()) / 86_400_000);
  const week = Math.ceil((days + oneJan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function createDefaultMeta(): MetaSaveState {
  const today = getTodayKey();
  const week = getWeekKey();
  return {
    version: 1,
    normalTickets: 2, // Small welcome starter; 4-step guide gives +10 more for instant 10-pull!
    redTickets: 0,
    redShards: 0,
    normalPityCounter: 0,
    redFirstTenUrDone: false,
    gloryPoints: 0,
    collection: {},
    firstClears: [],
    beasts: {
      boar_king: { totalKills: 0, todayKills: 0, todayDate: today },
      earth_ogre: { totalKills: 0, todayKills: 0, todayDate: today },
      shadow_hydra: { totalKills: 0, todayKills: 0, todayDate: today },
      ice_overlord: { totalKills: 0, todayKills: 0, todayDate: today },
      frost_mammoth: { totalKills: 0, todayKills: 0, todayDate: today },
    },
    relics: {
      trial1: false,
      trial2: false,
      trial3: false,
      trial4: false,
      trial5: false,
      trial6: false,
    },
    endlessBestFloor: 0,
    abyssCrystals: 0,
    abyssBestScore: 0,
    abyssUpgrades: {
      twinAuraLv: 0,
      forgeHammerLv: 0,
      pioneerMarkLv: 0,
    },
    signInDay: 0,
    lastSignInDate: '',
    bpXp: 0,
    bpClaimedLevels: [],
    daily: {
      dateKey: today,
      loginClaimed: false,
      gamesCompleted: 0,
      game1Claimed: false,
      game3Claimed: false,
      pigsSummoned: 0,
      pigsClaimed: false,
      beastsDefeated: 0,
      beastsClaimed: false,
    },
    weekly: {
      weekKey: week,
      clears: 0,
      clear10Claimed: false,
      trialClears: 0,
      trial3Claimed: false,
    },
    beginner: {
      step1Done: false,
      step1Claimed: false,
      step2Done: false,
      step2Claimed: false,
      step3Done: false,
      step3Claimed: false,
      step4Done: false,
      step4Claimed: false,
    },
    redeemedCodes: [],
    unlockedIceAura: false,
    equipIceAura: false,
    equipMaskSkin: false,
    equipBpAura: false,
  };
}

class MetaStore {
  public data: MetaSaveState;
  private listeners = new Set<() => void>();

  constructor() {
    this.data = this.load();
    this.ensurePeriodicResets();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.save();
    for (const fn of this.listeners) fn();
  }

  private load(): MetaSaveState {
    const def = createDefaultMeta();
    try {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw) as Partial<MetaSaveState>;
      return {
        ...def,
        ...parsed,
        beasts: { ...def.beasts, ...(parsed.beasts ?? {}) },
        relics: { ...def.relics, ...(parsed.relics ?? {}) },
        abyssUpgrades: { ...def.abyssUpgrades, ...(parsed.abyssUpgrades ?? {}) },
        daily: { ...def.daily, ...(parsed.daily ?? {}) },
        weekly: { ...def.weekly, ...(parsed.weekly ?? {}) },
        beginner: { ...def.beginner, ...(parsed.beginner ?? {}) },
      };
    } catch {
      return def;
    }
  }

  private save() {
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore quota errors
    }
  }

  public ensurePeriodicResets() {
    const today = getTodayKey();
    const week = getWeekKey();
    let changed = false;

    if (this.data.daily.dateKey !== today) {
      this.data.daily = {
        dateKey: today,
        loginClaimed: false,
        gamesCompleted: 0,
        game1Claimed: false,
        game3Claimed: false,
        pigsSummoned: 0,
        pigsClaimed: false,
        beastsDefeated: 0,
        beastsClaimed: false,
      };
      changed = true;
    }

    if (this.data.weekly.weekKey !== week) {
      this.data.weekly = {
        weekKey: week,
        clears: 0,
        clear10Claimed: false,
        trialClears: 0,
        trial3Claimed: false,
      };
      changed = true;
    }

    for (const b of PHANTOM_BEASTS) {
      const rec = this.data.beasts[b.id];
      if (rec && rec.todayDate !== today) {
        rec.todayDate = today;
        rec.todayKills = 0;
        changed = true;
      }
    }

    if (changed) this.save();
  }

  public getBpLevel(): number {
    return Math.min(30, 1 + Math.floor(this.data.bpXp / 100));
  }

  public addBpXp(amount: number) {
    this.data.bpXp += Math.max(0, Math.round(amount));
    this.emit();
  }

  public claimBpLevel(lv: number): { ok: boolean; msg: string } {
    const curLv = this.getBpLevel();
    if (lv > curLv || this.data.bpClaimedLevels.includes(lv)) {
      return { ok: false, msg: '尚未达到或已领取该通行证等级' };
    }
    this.data.bpClaimedLevels.push(lv);
    if (lv === 10) {
      this.data.normalTickets += 5;
      this.emit();
      return { ok: true, msg: '通行证Lv.10领取：永久解锁【普攻得木+1】+ 普通券×5！' };
    }
    if (lv === 15) {
      this.data.equipMaskSkin = true;
      this.data.redTickets += 1;
      this.emit();
      return { ok: true, msg: '通行证Lv.15领取：解锁【暗金羽冠假面】皮肤 + 红券×1！' };
    }
    if (lv === 30) {
      this.data.equipBpAura = true;
      this.data.redTickets += 3;
      this.emit();
      return { ok: true, msg: '通行证Lv.30满级领取：解锁【绝版暗金光环】+ 红券×3！' };
    }
    if (lv % 5 === 0) {
      this.data.redTickets += 1;
      this.emit();
      return { ok: true, msg: `通行证Lv.${lv}领取：红色UR抽奖券×1！` };
    }
    this.data.normalTickets += 2;
    this.emit();
    return { ok: true, msg: `通行证Lv.${lv}领取：普通抽奖券×2！` };
  }

  public claimSignIn(): { ok: boolean; msg: string } {
    this.ensurePeriodicResets();
    const today = getTodayKey();
    if (this.data.signInDay >= 6) return { ok: false, msg: '6日迎新签到已全部领完！' };
    if (this.data.lastSignInDate === today) return { ok: false, msg: '今日已完成签到，明日再来！' };

    const reward = SIGN_IN_REWARDS[this.data.signInDay];
    this.data.signInDay++;
    this.data.lastSignInDate = today;
    this.data.normalTickets += reward.normalTickets;
    this.data.redTickets += reward.redTickets;
    this.data.bpXp += 50;
    this.emit();
    return { ok: true, msg: `第${reward.day}天签到成功：获得 ${reward.label}！` };
  }

  public claimDaily(id: 'login' | 'game1' | 'game3' | 'pigs' | 'beasts'): { ok: boolean; msg: string } {
    this.ensurePeriodicResets();
    const d = this.data.daily;
    if (id === 'login' && !d.loginClaimed) {
      d.loginClaimed = true;
      this.data.normalTickets += 2;
      this.data.bpXp += 30;
      this.emit();
      return { ok: true, msg: '每日登录奖励：普通抽奖券×2！' };
    }
    if (id === 'game1' && !d.game1Claimed && d.gamesCompleted >= 1) {
      d.game1Claimed = true;
      this.data.normalTickets += 3;
      this.data.gloryPoints += 50;
      this.data.bpXp += 60;
      this.emit();
      return { ok: true, msg: '每日对局(1次)：普通券×3 + 荣耀积分×50！' };
    }
    if (id === 'game3' && !d.game3Claimed && d.gamesCompleted >= 3) {
      d.game3Claimed = true;
      this.data.normalTickets += 3;
      this.data.gloryPoints += 50;
      this.data.bpXp += 80;
      this.emit();
      return { ok: true, msg: '每日对局(3次)：普通券×3 + 荣耀积分×50！' };
    }
    if (id === 'pigs' && !d.pigsClaimed && d.pigsSummoned >= 5) {
      d.pigsClaimed = true;
      this.data.normalTickets += 2;
      this.data.bpXp += 50;
      this.emit();
      return { ok: true, msg: '每日召唤5只金猪：普通抽奖券×2！' };
    }
    if (id === 'beasts' && !d.beastsClaimed && d.beastsDefeated >= 3) {
      d.beastsClaimed = true;
      this.data.normalTickets += 3;
      this.data.redShards += 1;
      if (this.data.redShards >= 3) {
        this.data.redShards -= 3;
        this.data.redTickets += 1;
      }
      this.data.bpXp += 70;
      this.emit();
      return { ok: true, msg: '每日击败幻兽×3：普通券×3 + 红券碎片×1！' };
    }
    return { ok: false, msg: '未达成条件或已领取' };
  }

  public claimWeekly(id: 'clear10' | 'trial3'): { ok: boolean; msg: string } {
    this.ensurePeriodicResets();
    const w = this.data.weekly;
    if (id === 'clear10' && !w.clear10Claimed && w.clears >= 10) {
      w.clear10Claimed = true;
      this.data.redTickets += 2;
      this.data.normalTickets += 10;
      this.data.bpXp += 200;
      this.emit();
      return { ok: true, msg: '周常通关10局：红券×2 + 普通券×10！' };
    }
    if (id === 'trial3' && !w.trial3Claimed && w.trialClears >= 3) {
      w.trial3Claimed = true;
      this.data.redTickets += 3;
      this.data.gloryPoints += 300;
      this.data.bpXp += 200;
      this.emit();
      return { ok: true, msg: '周常试炼通关3次：红券×3 + 荣耀积分×300！' };
    }
    return { ok: false, msg: '未达成条件或已领取' };
  }

  public redeemGiftCode(rawCode: string): {
    ok: boolean;
    msg: string;
    gold?: number;
    wood?: number;
  } {
    const code = rawCode.trim().toLowerCase();
    const gift = GIFT_CODES[code];
    if (!gift) return { ok: false, msg: '无效礼包码（可用: xttj666 / xttj888 / xttjtd）' };
    if (this.data.redeemedCodes.includes(code)) {
      return { ok: false, msg: `礼包码【${code}】已兑换过！` };
    }
    this.data.redeemedCodes.push(code);
    this.data.normalTickets += gift.normalTickets;
    this.data.redTickets += gift.redTickets;
    if (gift.unlockIceAura) {
      this.data.unlockedIceAura = true;
      this.data.equipIceAura = true;
    }
    this.emit();
    return {
      ok: true,
      msg: `兑换【${gift.title}】成功！普通券×${gift.normalTickets} 红券×${gift.redTickets}${
        gift.unlockIceAura ? ' + 冰蓝星阵光环！' : ''
      }`,
      gold: gift.startGold,
      wood: gift.startWood,
    };
  }

  /** Gacha Pull: Normal (10-pull guarantees SSR) & Red (First 10-pull guarantees UR!) */
  public pullGacha(pool: 'normal' | 'red', count: 1 | 10): { ok: boolean; msg: string; results: GachaPullResult[] } {
    if (pool === 'normal' && this.data.normalTickets < count) {
      return { ok: false, msg: `普通抽奖券不足（需 ${count} 张）`, results: [] };
    }
    if (pool === 'red' && this.data.redTickets < count) {
      return { ok: false, msg: `红色UR抽奖券不足（需 ${count} 张）`, results: [] };
    }

    if (pool === 'normal') this.data.normalTickets -= count;
    else this.data.redTickets -= count;

    const results: GachaPullResult[] = [];
    let gotSsrOrHigher = false;
    let gotUr = false;

    for (let i = 0; i < count; i++) {
      let rarity: GachaRarity;
      if (pool === 'normal') {
        this.data.normalPityCounter++;
        const forceSsr = this.data.normalPityCounter >= 10 || (count === 10 && i === 9 && !gotSsrOrHigher);
        if (forceSsr) {
          rarity = 'SSR';
          this.data.normalPityCounter = 0;
        } else {
          const r = Math.random();
          if (r < 0.04) {
            rarity = 'SSR';
            this.data.normalPityCounter = 0;
          } else if (r < 0.16) rarity = 'SR';
          else if (r < 0.42) rarity = 'R';
          else rarity = 'N';
        }
      } else {
        // Red UR Pool
        const forceFirstTenUr = count === 10 && i === 9 && !this.data.redFirstTenUrDone && !gotUr;
        if (forceFirstTenUr) {
          rarity = 'UR';
          this.data.redFirstTenUrDone = true;
        } else {
          const r = Math.random();
          if (r < 0.08) {
            rarity = 'UR';
            this.data.redFirstTenUrDone = true;
          } else if (r < 0.34) rarity = 'SSR';
          else if (r < 0.68) rarity = 'SR';
          else rarity = 'R';
        }
      }

      if (rarity === 'SSR' || rarity === 'UR') gotSsrOrHigher = true;
      if (rarity === 'UR') gotUr = true;

      const candidates = GACHA_ITEMS.filter((it) => it.rarity === rarity);
      const item = candidates[Math.floor(Math.random() * candidates.length)];
      const prevCount = this.data.collection[item.id] ?? 0;
      const isNew = prevCount === 0;
      this.data.collection[item.id] = prevCount + 1;

      const gloryAdded = isNew ? GLORY_VALUES[item.rarity].first : GLORY_VALUES[item.rarity].dup;
      this.data.gloryPoints += gloryAdded;
      results.push({ item, isNew, gloryAdded });
    }

    this.emit();
    return { ok: true, msg: `抽卡完成！共获得 ${results.length} 件藏品`, results };
  }

  public recordPigSummoned() {
    this.ensurePeriodicResets();
    this.data.daily.pigsSummoned++;
    this.emit();
  }

  public awardAbyssRewards(opts: {
    crystals: number;
    score: number;
    maxWave: number;
    normalTickets?: number;
    redTickets?: number;
  }) {
    this.ensurePeriodicResets();
    const crys = Math.max(0, Math.round(opts.crystals));
    this.data.abyssCrystals += crys;
    if (opts.score > this.data.abyssBestScore) {
      this.data.abyssBestScore = Math.round(opts.score);
    }
    if (opts.maxWave > this.data.endlessBestFloor) {
      this.data.endlessBestFloor = Math.round(opts.maxWave);
    }
    if (opts.normalTickets && opts.normalTickets > 0) {
      this.data.normalTickets += Math.round(opts.normalTickets);
    }
    if (opts.redTickets && opts.redTickets > 0) {
      this.data.redTickets += Math.round(opts.redTickets);
    }
    this.data.bpXp += Math.min(240, 60 + Math.max(0, opts.maxWave - 40) * 6);
    this.emit();
  }

  public upgradeAbyssAstrolabe(
    key: keyof AbyssUpgradesState
  ): { ok: boolean; msg: string; newLevel: number } {
    const def = ABYSS_ASTROLABE_UPGRADES.find((u) => u.key === key);
    if (!def) return { ok: false, msg: '未知深渊星盘节点', newLevel: 0 };
    const curLv = this.data.abyssUpgrades[key] ?? 0;
    if (curLv >= def.maxLv) {
      return { ok: false, msg: `【${def.name}】已达满级 Lv.${def.maxLv}`, newLevel: curLv };
    }
    const cost = def.costs[curLv] ?? 9999;
    if (this.data.abyssCrystals < cost) {
      return {
        ok: false,
        msg: `深渊魔晶不足（需 ${cost} 魔晶，当前 ${this.data.abyssCrystals}）`,
        newLevel: curLv,
      };
    }
    this.data.abyssCrystals -= cost;
    this.data.abyssUpgrades[key] = curLv + 1;
    this.emit();
    return {
      ok: true,
      msg: `🌌 深渊星盘【${def.name}】升至 Lv.${curLv + 1}！永久生效！`,
      newLevel: curLv + 1,
    };
  }

  public recordMatchCompleted(difficulty: number, activeTrials: TrialId[], victory: boolean, endlessFloor = 0) {
    this.ensurePeriodicResets();
    this.data.daily.gamesCompleted++;
    this.data.bpXp += victory ? 120 : 40;

    if (endlessFloor > this.data.endlessBestFloor) {
      this.data.endlessBestFloor = endlessFloor;
    }

    if (victory) {
      this.data.weekly.clears++;
      if (!this.data.firstClears.includes(difficulty)) {
        this.data.firstClears.push(difficulty);
      }
      if (activeTrials.length > 0) {
        this.data.weekly.trialClears++;
        for (const t of activeTrials) {
          this.data.relics[t] = true;
        }
      }
    }
    this.emit();
  }

  /** Record Phantom Beast Kill (Capped at 8/day per beast!) */
  public recordBeastDefeated(id: PhantomBeastId): { counted: boolean; todayKills: number; totalKills: number } {
    this.ensurePeriodicResets();
    const rec = this.data.beasts[id];
    const today = getTodayKey();
    if (rec.todayDate !== today) {
      rec.todayDate = today;
      rec.todayKills = 0;
    }

    this.data.daily.beastsDefeated++;
    this.data.bpXp += 35;

    if (rec.todayKills >= 8) {
      this.emit();
      return { counted: false, todayKills: rec.todayKills, totalKills: rec.totalKills };
    }

    rec.todayKills++;
    rec.totalKills++;
    this.emit();
    return { counted: true, todayKills: rec.todayKills, totalKills: rec.totalKills };
  }

  public updateBeginnerStep(step: 1 | 2 | 3 | 4) {
    const b = this.data.beginner;
    let changed = false;
    if (step === 1 && !b.step1Done) { b.step1Done = true; changed = true; }
    if (step === 2 && !b.step2Done) { b.step2Done = true; changed = true; }
    if (step === 3 && !b.step3Done) { b.step3Done = true; changed = true; }
    if (step === 4 && !b.step4Done) { b.step4Done = true; changed = true; }
    if (changed) this.emit();
  }

  public claimBeginnerStep(step: 1 | 2 | 3 | 4): { ok: boolean; gold?: number; wood?: number; msg: string } {
    const b = this.data.beginner;
    if (step === 1 && b.step1Done && !b.step1Claimed) {
      b.step1Claimed = true;
      this.emit();
      return { ok: true, gold: 40_000, msg: '新手引导①完成：获得 4万启动金币！' };
    }
    if (step === 2 && b.step2Done && !b.step2Claimed) {
      b.step2Claimed = true;
      this.emit();
      return { ok: true, wood: 200, msg: '新手引导②完成：获得 200木材（可直接1阶进化）！' };
    }
    if (step === 3 && b.step3Done && !b.step3Claimed) {
      b.step3Claimed = true;
      this.data.normalTickets += 2;
      this.emit();
      return { ok: true, msg: '新手引导③完成：获得 普通抽奖券×2！' };
    }
    if (step === 4 && b.step4Done && !b.step4Claimed) {
      b.step4Claimed = true;
      this.data.normalTickets += 8;
      this.emit();
      return { ok: true, msg: '新手引导④完成：获得 普通抽奖券×8（凑齐十连保底SSR！）' };
    }
    return { ok: false, msg: '尚未完成该引导步骤' };
  }

  public toggleCosmetic(which: 'iceAura' | 'maskSkin' | 'bpAura') {
    const bpLv = this.getBpLevel();
    if (which === 'iceAura' && this.data.unlockedIceAura) {
      this.data.equipIceAura = !this.data.equipIceAura;
    } else if (which === 'maskSkin' && (bpLv >= 15 || this.data.bpClaimedLevels.includes(15))) {
      this.data.equipMaskSkin = !this.data.equipMaskSkin;
    } else if (which === 'bpAura' && (bpLv >= 30 || this.data.bpClaimedLevels.includes(30))) {
      this.data.equipBpAura = !this.data.equipBpAura;
    }
    this.emit();
  }

  public exportJson(): string {
    return JSON.stringify(this.data, null, 2);
  }

  public importJson(raw: string): { ok: boolean; msg: string } {
    try {
      const parsed = JSON.parse(raw) as Partial<MetaSaveState>;
      if (!parsed || typeof parsed !== 'object') return { ok: false, msg: 'JSON格式无效' };
      const def = createDefaultMeta();
      this.data = {
        ...def,
        ...parsed,
        beasts: { ...def.beasts, ...(parsed.beasts ?? {}) },
        relics: { ...def.relics, ...(parsed.relics ?? {}) },
        abyssUpgrades: { ...def.abyssUpgrades, ...(parsed.abyssUpgrades ?? {}) },
        daily: { ...def.daily, ...(parsed.daily ?? {}) },
        weekly: { ...def.weekly, ...(parsed.weekly ?? {}) },
        beginner: { ...def.beginner, ...(parsed.beginner ?? {}) },
      };
      this.ensurePeriodicResets();
      this.emit();
      return { ok: true, msg: '存档导入成功！' };
    } catch {
      return { ok: false, msg: '解析JSON失败，请检查内容' };
    }
  }

  public resetSave() {
    this.data = createDefaultMeta();
    this.emit();
  }

  public hasClaimableNotifications(): boolean {
    this.ensurePeriodicResets();
    const d = this.data.daily;
    const w = this.data.weekly;
    const today = getTodayKey();
    if (this.data.signInDay < 6 && this.data.lastSignInDate !== today) return true;
    if (!d.loginClaimed) return true;
    if (!d.game1Claimed && d.gamesCompleted >= 1) return true;
    if (!d.game3Claimed && d.gamesCompleted >= 3) return true;
    if (!d.pigsClaimed && d.pigsSummoned >= 5) return true;
    if (!d.beastsClaimed && d.beastsDefeated >= 3) return true;
    if (!w.clear10Claimed && w.clears >= 10) return true;
    if (!w.trial3Claimed && w.trialClears >= 3) return true;
    if (this.data.normalTickets >= 10 || this.data.redTickets >= 1) return true;
    const bpLv = this.getBpLevel();
    for (let lv = 1; lv <= bpLv; lv++) {
      if (!this.data.bpClaimedLevels.includes(lv)) return true;
    }
    return false;
  }

  /** Aggregate all permanent Meta bonuses (Glory + Collection + First Clears + Beasts + Relics + BP) */
  public computeBonuses(): ComputedMetaBonuses {
    const { gloryPoints, collection, firstClears, beasts, relics, bpClaimedLevels } = this.data;

    // Exact GDD: 每100荣耀积分 = 开局全三维+2% & 基础攻击+1%
    const glorySteps = Math.floor(gloryPoints / 100);
    let bonusAllStatPct = glorySteps * 0.02;
    let bonusAtkPct = glorySteps * 0.01;
    let bonusBaseAtk = 0;
    let bonusWoodPerHit = 0;
    let bonusGoldPerSec = 0;
    let bonusWoodPerSec = 0;
    let bonusKillsPerSec = 0;
    let bonusAtkPerSec = 0;
    let bonusFixedGoldSteal = 0;
    let bonusGoldPct = 0;
    let bonusCritChance = 0;
    let bonusAspdPct = 0;
    let bonusElemDmgPct = 0;
    let bonusKillAllStats = 0;
    let bonusPigStealMult = 0;
    let bonusTianShuProc = 0;
    let hasCrystalWand = false;
    let crystalBonus = 0;

    // 1. First clears N1~N5 -> +80 base ATK each
    for (const n of firstClears) {
      if (n <= 5) bonusBaseAtk += 80;
      else bonusBaseAtk += 40;
    }

    // 2. Gacha Collection
    for (const item of GACHA_ITEMS) {
      if ((collection[item.id] ?? 0) > 0) {
        if (item.baseAtk) bonusBaseAtk += item.baseAtk;
        if (item.goldPerSec) bonusGoldPerSec += item.goldPerSec;
        if (item.woodPerSec) bonusWoodPerSec += item.woodPerSec;
        if (item.woodPerHit) bonusWoodPerHit += item.woodPerHit;
        if (item.goldPct) bonusGoldPct += item.goldPct;
        if (item.allStatPct) bonusAllStatPct += item.allStatPct;
        if (item.critChance) bonusCritChance += item.critChance;
        if (item.crystalBonus) {
          hasCrystalWand = true;
          crystalBonus += item.crystalBonus;
        }
      }
    }

    // 3. Phantom Beast Archives (Exact GDD formulas!)
    bonusBaseAtk += (beasts.boar_king?.totalKills ?? 0) * 15;
    bonusWoodPerSec += (beasts.earth_ogre?.totalKills ?? 0) * 0.2;
    bonusKillsPerSec += (beasts.shadow_hydra?.totalKills ?? 0) * 0.05;
    bonusGoldPct += (beasts.shadow_hydra?.totalKills ?? 0) * 0.002;
    // 冰魔首领: 每秒攻击 + (kills * 0.1) & 普攻偷金 + (kills * 1)
    bonusAtkPerSec += (beasts.ice_overlord?.totalKills ?? 0) * 0.1;
    bonusFixedGoldSteal += (beasts.ice_overlord?.totalKills ?? 0) * 1;
    // 冰牙猛犸: 偷金收益 + (kills * 0.3%) & 普攻偷金 + (kills * 1)
    bonusGoldPct += (beasts.frost_mammoth?.totalKills ?? 0) * 0.003;
    bonusFixedGoldSteal += (beasts.frost_mammoth?.totalKills ?? 0) * 1;

    // 4. Sacred Relics (Trial 1~6)
    if (relics.trial1) bonusAspdPct += 0.1;
    if (relics.trial2) bonusElemDmgPct += 0.15;
    if (relics.trial3) bonusKillAllStats += 5;
    if (relics.trial4) bonusPigStealMult += 5;
    if (relics.trial5) bonusGoldPct += 0.2;
    if (relics.trial6) {
      bonusAllStatPct += 0.15;
      bonusTianShuProc += 0.05;
    }

    // 5. S1 Battle Pass Lv.10 permanent 普攻得木+1
    if (bpClaimedLevels.includes(10)) {
      bonusWoodPerHit += 1;
    }

    return {
      gloryPoints,
      bonusAllStatPct,
      bonusAtkPct,
      bonusBaseAtk,
      bonusWoodPerHit,
      bonusGoldPerSec,
      bonusWoodPerSec,
      bonusKillsPerSec,
      bonusAtkPerSec,
      bonusFixedGoldSteal,
      bonusGoldPct,
      bonusCritChance,
      bonusAspdPct,
      bonusElemDmgPct,
      bonusKillAllStats,
      bonusPigStealMult,
      bonusTianShuProc,
      hasCrystalWand,
      crystalBonus,
      activeIceAura: this.data.unlockedIceAura && this.data.equipIceAura,
      activeMaskSkin: this.data.equipMaskSkin,
      activeBpAura: this.data.equipBpAura,
      twinAuraEff:
        this.data.abyssUpgrades.twinAuraLv > 0
          ? Math.min(1, 0.5 + (this.data.abyssUpgrades.twinAuraLv - 1) * 0.125)
          : 0,
      forgeDoubleJumpBonus: (this.data.abyssUpgrades.forgeHammerLv ?? 0) * 0.1,
      pioneerGodhoodLv: this.data.abyssUpgrades.pioneerMarkLv ?? 0,
    };
  }
}

export const metaStore = new MetaStore();
