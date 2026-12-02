export type GamePhase = 'countdown' | 'playing' | 'plaza' | 'victory' | 'defeat';

export type HeroId = 'rogue' | 'gambler' | 'berserker' | 'necromancer';
export type TarotSuit = 'gold' | 'blue' | 'red';

export type BottomTab =
  | 'thief'
  | 'equip'
  | 'challenge'
  | 'tech'
  | 'tianshu'
  | 'gamble'
  | 'defense'
  | 'quests';

export type GameMode = 'casual' | 'main' | 'endless';
export type TierMultiplier = 1 | 2 | 3 | 4;

export type TrialId = 'trial1' | 'trial2' | 'trial3' | 'trial4' | 'trial5' | 'trial6';

export type BulkBuyMode = 1 | 10;
export type GameSpeed = 1 | 2 | 3;

export type MonsterSpecies =
  | 'slime'
  | 'goblin'
  | 'treant'
  | 'golem'
  | 'spider'
  | 'skeleton'
  | 'gargoyle'
  | 'assassin'
  | 'magma'
  | 'mammoth'
  | 'necromancer'
  | 'mech';

export type TowerSpec = 'frost_tower' | 'cannon_tower' | 'tesla_tower';

export type EnemyKind =
  | 'creep'
  | 'stage_boss'
  | 'final_boss'
  | 'vanguard_raider'
  | 'treasure_goblin'
  | 'challenge_gold'
  | 'challenge_wood'
  | 'challenge_kill'
  | 'challenge_pop'
  | 'elite_ogre'
  | 'elite_warlock'
  | 'elite_dreadlord'
  | 'elite_ghoul'
  | 'gold_pig'
  | 'phantom_beast';

export type SpriteKey =
  | 'thief_base'
  | 'thief_evolved'
  | 'thief_tier_0'
  | 'thief_tier_1'
  | 'thief_tier_2'
  | 'thief_tier_3'
  | 'thief_tier_4'
  | 'thief_tier_5'
  | 'thief_tier_6'
  | 'thief_tier_7'
  | 'gambler_tier_0'
  | 'gambler_tier_1'
  | 'gambler_tier_2'
  | 'gambler_tier_3'
  | 'gambler_tier_4'
  | 'gambler_tier_5'
  | 'berserker_tier_0'
  | 'berserker_tier_1'
  | 'berserker_tier_2'
  | 'berserker_tier_3'
  | 'berserker_tier_4'
  | 'berserker_tier_5'
  | 'necro_tier_0'
  | 'necro_tier_1'
  | 'necro_tier_2'
  | 'necro_tier_3'
  | 'necro_tier_4'
  | 'necro_tier_5'
  | 'summon_gold_skeleton'
  | 'vfx_bone_dragon'
  | 'mon_slime'
  | 'mon_goblin'
  | 'mon_treant'
  | 'mon_golem'
  | 'mon_spider'
  | 'mon_skeleton'
  | 'mon_gargoyle'
  | 'mon_assassin'
  | 'mon_magma'
  | 'mon_necromancer'
  | 'mon_mech'
  | 'mon_mimic'
  | 'boss_demon'
  | 'boss_overlord'
  | 'beast_mammoth'
  | 'tower_frost'
  | 'tower_frost_t2'
  | 'tower_frost_t3'
  | 'tower_tesla'
  | 'tower_tesla_t2'
  | 'tower_tesla_t3'
  | 'tower_cannon'
  | 'tower_cannon_t2'
  | 'tower_cannon_t3'
  | 'gold_pig'
  | 'gold_pig_armored'
  | 'gold_pig_divine'
  | 'chal_lich_king'
  | 'chal_void_reaver'
  | 'chal_inferno_titan'
  | 'chal_bone_wyrm'
  | 'gold_mine'
  | 'arrow_tower'
  | 'creep_gnoll';

export type AffixType =
  | 'gold_pct'
  | 'wood_pct'
  | 'kill_pct'
  | 'gold_per_sec'
  | 'stat_per_kill'
  | 'stat_per_sec'
  | 'wave_dmg_pct';

export interface RolledAffix {
  id: string;
  source: 'agi' | 'int';
  level: 1 | 2;
  type: AffixType;
  label: string;
  value: number;
  statTarget?: 'agi' | 'int';
}

export type CombatAuraId = 'gold' | 'frost' | 'haste' | 'crit';

export interface CombatAuraState {
  active: CombatAuraId;
  secondary: CombatAuraId | null;
  levels: Record<CombatAuraId, number>; // 0 = locked, 1..10 = unlocked level
  omniAuraActive: boolean; // ☯ 四象光环合一: all 4 auras active at 100%!
}

export interface ThiefState {
  x: number;
  y: number;
  facing: 1 | -1;
  evoLevel: number; // 0..51
  godhoodLevel: number; // 0 -> Infinity (✨ 神格破界, unlocked after 51阶!)
  baseStr: number;
  baseAgi: number;
  baseInt: number;
  bonusPerSecAtkAccum: number; // From Ice Overlord archive
  attackCooldown: number;
  blinkPauseTimer: number; // 0.15s attack pause after blink
  attackAnimTimer: number; // squash & stretch timer
  stompCooldown: number; // 180s CD
  stunTimer: number; // stunned by Boss Red-Circle Slam
  dodgeBuffTimer: number; // +60% ASPD for 4s after perfect dodge!
  perfectDodges: number; // count of perfect Red-Circle dodges for Infinite Score
  comboCount: number; // consecutive hits streak
  comboTimer: number; // seconds before streak fades
  basicAttackCounter: number; // tracks every 6th attack for 万剑归宗
  thunderJudgementTimer: number; // 3.5s auto-strike timer for 九霄神雷
  blackholeTimer: number; // 8s cooldown for 🌀 虚空引力黑洞
  sanctuaryLaserTimer: number; // 10s cooldown for ☄️ 圣殿歼星主炮
  agiGambleLevel: 0 | 1 | 2;
  intGambleLevel: 0 | 1 | 2;
  affixes: RolledAffix[];
  auras: CombatAuraState;
  totalGoldStolen: number;
  totalHits: number;
  // 4-Hero Class Passive & Ultimate Runtime State
  gamblerHand: TarotSuit[];
  gamblerJackpots: number;
  necroKillCounter: number;
  necroBossTimer: number;
  activeSkeletonCount: number;
  berserkerFrenzyActive: boolean;
  ultimateHiddenTimer: number;
}

export interface Enemy {
  id: number;
  active: boolean;
  kind: EnemyKind;
  sprite: SpriteKey;
  name: string;
  x: number;
  y: number;
  waypointIndex: number;
  hp: number;
  maxHp: number;
  armor: number;
  baseSpeed: number;
  radius: number;
  scale: number;
  invulnerable: boolean;
  // Trial 6 periodic golden bubble shield!
  shieldCycleTimer: number;
  shieldActiveTimer: number;
  lifetime: number; // >0 for gold pig (30s)
  maxLifetime: number;
  leakDamage: number; // 1 normal, 10 stage boss, 32 final boss, 0 challenge/pig/beast
  hitFlashTimer: number; // 40ms white hit flash
  squashTimer: number;
  slowTimer: number;
  slowFactor: number; // 0.45 when slowed
  stunTimer: number;
  rewardGold: number;
  rewardWood: number;
  rewardKills: number;
  rewardKillsIgnoreEff: boolean;
  rewardPop: number;
  rewardCrystals: number;
  rewardStatType?: 'str' | 'agi' | 'int' | 'all';
  rewardStatAmount?: number;
  rewardAbyssScore?: number;
  rewardEquipBoxChance?: number;
  challengeEpoch?: number;
  challengeHueShift?: number;
  eliteTraitKind?: 'shield_pulse' | 'haste_burst' | 'barrier_start' | 'abyss_fury';
  eliteTraitTimer?: number;
  pigEpochTier?: 1 | 2 | 3;
  isChallenge: boolean;
  goldStealMult: number; // 1 normal, 30 gold_pig
  phantomBeastId?: PhantomBeastId;
  // Per-wave visual & species properties
  waveNum: number;
  species?: MonsterSpecies;
  isSplitChild?: boolean;
  visualOverlay?: string;
  themeColor?: string;
  accentColor?: string;
  buffMechanic?: string;
  buffTag?: string;
  barrierHp: number;
  maxBarrierHp: number;
  isGoldenShield: boolean;
  hasteTimer: number; // from ember death pulse / boss surge
  frenzied: boolean;
  armorShredTimer: number; // from crit judgement aura
  cannonShredTimer: number; // 30% armor shred from cannon tower
  speciesTimer: number; // treant heal / necromancer ward / boss slam CD
  undyingTriggered: boolean; // skeleton 1 HP invuln
  undyingTimer: number; // 1.0s cyan invuln
  shadowBlinkTriggered: boolean; // assassin <65% blink forward
  overdriveActive: boolean; // mech >50% track progress
  bossEnraged: boolean; // raid boss final phase enraged flag
  damageTakenThisSec: number; // raid boss per-second damage intake accumulator
  bossPhase: 0 | 1 | 2; // 0 = >66%, 1 = 66% triggered, 2 = 33% triggered
  phaseBarrierTimer: number; // 1.2s unstoppable phase invulnerability barrier
  trackProgress: number; // 0..1 progress along corridor
  // Wave 41+ Infinite Abyss Brutal Scaling & Guaranteed Termination fields
  age: number; // survival seconds for 35s Enrage Doom Timer & Doom Reaper acceleration
  tenacity: number; // 0..1 CC/slow/stun/knockback resistance (1.0 = Unstoppable at W74+)
  abyssRankTier: 0 | 1 | 2 | 3 | 4; // 0=normal, 1=深渊I阶, 2=魔化II阶, 3=混沌III阶, 4=终焉不朽
  abyssEnraged: boolean; // 35s Doom Enrage: 3x speed, Unstoppable, 32 lethal gate dmg
  isDoomReaper: boolean; // W65+ ☠️ 终焉裁决死神 (guaranteed endgame terminator!)
  // 4-Hero Debuffs & Status Marks
  bleedTimer: number; // Rogue Mother Coin armor-ignoring bleed
  bleedDps: number;
  gamblerVulnTimer: number; // Gambler Spade Matrix +60% damage taken
  berserkerShredTimer: number; // Berserker Lava Axe 20% armor shred
  bountyMarkTimer: number; // Berserker Golden Guillotine 3x Wood & Gold bounty
  soulCurseTimer: number; // Necromancer 贪婪魂咒 duration (6s)
  soulCurseStacks: number; // 1..3 stacks
  soulCurseTickTimer: number; // 1.0s periodic DoT + gold/wood tax tick
}

export type ProjectileKind =
  | 'coin'
  | 'ricochet_coin'
  | 'mother_coin'
  | 'tarot_gold'
  | 'tarot_blue'
  | 'tarot_red'
  | 'lava_axe'
  | 'soul_orb'
  | 'flying_sword'
  | 'dagger'
  | 'agi_wave'
  | 'int_wave'
  | 'sword_slash'
  | 'tower_arrow'
  | 'frost_shard'
  | 'cannon_ball'
  | 'storm_bolt';

export interface Projectile {
  active: boolean;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spinPhase: number;
  targetId: number | null; // -1 for gold mine, >0 for enemy, null for directional wave
  damage: number;
  isCrit: boolean;
  ignoresArmor: boolean;
  damageType: 'basic' | 'phys' | 'magic';
  speed: number;
  life: number;
  maxLife: number;
  hitIds: number[];
  stunDuration: number;
  color: string;
  stealScale?: number; // 1.0 normal, 0.65 for 暗金影分身 synchronized coins
  towerLevel?: number; // 1..10 for visually evolved tower projectiles
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
  isGold: boolean;
}

export interface FlyingCoin {
  active: boolean;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  t: number;
  duration: number;
  spinOffset: number;
  size: number;
  isJackpot: boolean;
}

export interface SlashArc {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Afterimage {
  active: boolean;
  x: number;
  y: number;
  facing: 1 | -1;
  sprite: SpriteKey;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  isCoinSpark: boolean;
  spinOffset: number;
}

/** Stage 2 Canvas VFX: Lightning Chain (紫电连锁), Meteor Pillar (奥术星落 / 点圣金柱) */
export interface LightningChainVfx {
  active: boolean;
  points: Array<{ x: number; y: number }>;
  color: string;
  life: number;
  maxLife: number;
}

export interface LightPillarVfx {
  active: boolean;
  x: number;
  y: number;
  width: number;
  color: string;
  kind: 'meteor' | 'saint';
  life: number;
  maxLife: number;
}

export interface GoldenSkeletonSummon {
  id: number;
  active: boolean;
  x: number;
  y: number;
  progress: number;
  life: number;
  maxLife: number;
  attackCooldown: number;
  attackAnimTimer: number;
  facing: 1 | -1;
}

export interface GamblerWheelVfx {
  active: boolean;
  x: number;
  y: number;
  label: string;
  mult: number;
  isJackpot: boolean;
  life: number;
  maxLife: number;
}

export interface RogueShadowArrayVfx {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  slashTimer: number;
  burstDone: boolean;
}

export interface GamblerSpadeMatrixVfx {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  swordDropped: boolean;
  swordLife: number;
}

export interface BerserkerGuillotineVfx {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  impactTime: number;
  impacted: boolean;
  craterLife: number;
  maxCraterLife: number;
}

export interface BerserkerCleaveVfx {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface NecroBoneDragonVfx {
  active: boolean;
  progress: number;
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  hitIds: number[];
}

export interface GoldMineState {
  level: number; // 1..5
  x: number;
  y: number;
  radius: number;
  hitFlashTimer: number;
}

export interface GuardTowerState {
  id: 1 | 2;
  name: string;
  x: number;
  y: number;
  range: number;
  spec: TowerSpec;
  level: number; // 1..10
  hasFrostAura: boolean;
  hasStormBolt: boolean;
  attackCooldown: number;
  stormBoltCooldown: number;
  pulseTimer: number;
}

export interface GateAegisState {
  level: number; // 1..5
  cooldown: number;
  maxCooldown: number;
  autoTrigger: boolean;
  blastCount: number;
}

export interface BossSlamTelegraph {
  active: boolean;
  bossId: number;
  bossName: string;
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
  thiefStartedInside: boolean;
  dodged: boolean;
}

export interface ActiveRaidBossHud {
  active: boolean;
  id: number;
  name: string;
  waveNum: number;
  hp: number;
  maxHp: number;
  barrierHp: number;
  maxBarrierHp: number;
  isGoldenShield: boolean;
  armor: number;
  enraged: boolean;
  bossPhase: 0 | 1 | 2;
  phaseBarrierActive: boolean;
  nextSkillProgress: number;
  castingSlam: boolean;
  slamProgress: number;
  species?: MonsterSpecies;
  themeColor?: string;
  isDoomReaper?: boolean;
  tenacity?: number;
}

export type ChallengeKey =
  | 'gold'
  | 'wood'
  | 'kill'
  | 'pop'
  | 'ogre'
  | 'warlock'
  | 'dreadlord'
  | 'ghoul';

export interface ChallengeSystemState {
  cooldowns: Record<ChallengeKey, number>;
  clears: Record<ChallengeKey, number>;
  pigCharges: number; // 0..3
  pigRechargeTimer: number; // counts down from 240s
  autoChallenge1: boolean;
  autoChallenge2: boolean;
}

export type AttackTechTier = 'basic' | 'advanced' | 'super' | 'divine';
export type GrowthStatKey = 'secStr' | 'secAgi' | 'secInt' | 'killStr' | 'killAgi' | 'killInt';

export interface AttrTechState {
  basicAtk: number;
  advancedAtk: number;
  superAtk: number;
  divineAtk: number;
  attackSpeed: number; // max 30
  attackRange: number; // max 40
  multishot: number; // max 10
  secStr: number;
  secAgi: number;
  secInt: number;
  killStr: number;
  killAgi: number;
  killInt: number;
}

export type ResTechKey =
  | 'woodPerSec'
  | 'killEfficiency'
  | 'fixedGoldSteal'
  | 'goldBonus'
  | 'physCrit'
  | 'magicCrit';

export interface ResTechState {
  woodPerSec: number;
  killEfficiency: number;
  fixedGoldSteal: number;
  goldBonus: number;
  physCrit: number; // max 15 (30%)
  magicCrit: number; // max 15 (30%)
}

export interface HighShopState {
  woodPerSecLv: number; // +0.2 wood/s, 5w gold + 1 pop
  killPerSecLv: number; // +0.1 kill/s, 5w gold + 5 pop
}

// ============================================================
// Module 7: Amp Tech & TianShu (增幅科技 & 天书修士)
// ============================================================
export type AmpTechKey =
  | 'physDmg'
  | 'physCritDmg'
  | 'agiWaveDmg'
  | 'magicDmg'
  | 'magicCritDmg'
  | 'intWaveDmg'
  | 'basicAtkDmg';

export interface AmpTechState {
  physDmgLv: number;
  physCritDmgLv: number;
  agiWaveDmgLv: number;
  magicDmgLv: number;
  magicCritDmgLv: number;
  intWaveDmgLv: number;
  basicAtkDmgLv: number;
  // Derived cached % for compatibility
  physDmgPct: number;
  physCritDmgPct: number;
  agiWaveDmgPct: number;
  magicDmgPct: number;
  magicCritDmgPct: number;
  intWaveDmgPct: number;
  basicAtkDmgPct: number;
}

export type TianShuSkillId = 'purple_chain' | 'sword_slash' | 'arcane_meteor' | 'frost_nova';

export interface TianShuSlot {
  slotIndex: number;
  skillId: TianShuSkillId | null;
  level: number;
}

// ============================================================
// Module 9: Equipment System (11 Tiers, 11 Items, 24 Bag, Swap, Saint, Devour)
// ============================================================
export type EquipTier = 'N' | 'R' | 'SR' | 'SSR' | 'SS' | 'UR' | 'X' | 'Y' | 'Z' | 'Z+' | '圣级';

export type EquipKind =
  | 'orb_verdant'
  | 'ring_str'
  | 'orb_omni'
  | 'orb_temper'
  | 'ring_agi'
  | 'bracelet_agi'
  | 'crimson_gem'
  | 'judgement_cannon'
  | 'gale_blade'
  | 'arcane_wand'
  | 'magic_blade';

export interface SacredAffix {
  type: 'gold_pct' | 'all_stat_pct' | 'crit_dmg' | 'wood_per_hit' | 'tianshu_proc';
  label: string;
  value: number;
}

export interface EquipmentInstance {
  uid: string;
  kind: EquipKind;
  tierIndex: number; // 0..10 (0=N .. 9=Z+, 10=圣级)
  starLevel?: number; // 0..99 (⚒️ 装备星级神铸: +30% all stats per star!)
  sacredAffix?: SacredAffix;
}

export interface EquipmentSystemState {
  equipped: (EquipmentInstance | null)[]; // 6 slots
  reserve: (EquipmentInstance | null)[]; // 6 quick-swap slots (NEVER touched by auto-sort!)
  bag: (EquipmentInstance | null)[]; // 24 slots (6x4 yellow-brick prep zone)
  devoured: EquipmentInstance[]; // up to 9 permanent slots
  autoSortTimer: number; // counts down 10 -> 0s
  activeSetLabel: '打钱套' | '爆发套';
  selectedItem: { zone: 'equipped' | 'reserve' | 'bag'; index: number } | null;
}

// ============================================================
// Module 10: Roguelike Systems (Invest / 4-in-1 / All-In / Talent / Lucky / Treasure)
// ============================================================
export type TalentId = 'qiefeng' | 'midas' | 'diligent' | 'berserk';
export type LuckyStatKey = 'secKills' | 'allResPct' | 'killAllStats' | 'secAllStats';
export type TreasureId = 'pig_instant' | 'gold_3x_1m' | 'gold_2x_2m' | 'all_crit_10' | 'total_atk_30';
export type BossPerkId =
  | 'coin_ricochet'
  | 'blade_storm'
  | 'thunder_judgement'
  | 'shatter_nova'
  | 'lucky_chest'
  | 'tower_plunder'
  | 'combo_overdrive'
  | 'soul_harvest'
  | 'golden_ranch'
  | 'aegis_wrath'
  | 'twin_wave'
  | 'crystal_fission'
  | 'shadow_clone'
  | 'void_blackhole'
  | 'sanctuary_laser';

export type AbyssCalamityId = 'dual_boss' | 'blood_moon' | 'void_warp' | 'abyss_lightning';

export interface VoidBlackholeVfx {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export interface SanctuaryLaserVfx {
  active: boolean;
  y: number;
  life: number;
  maxLife: number;
}

export interface AbyssState {
  active: boolean;
  calamityId: AbyssCalamityId | null;
  calamityWave: number;
  pendingDualBossTimer: number;
  pendingDualBossWave: number;
  bloodPactStacks: number;
  bankedFloorScore: number;
  unbankedRawScore: number;
  bankedCrystals: number;
  unbankedCrystals: number;
  altarModalOpen: boolean;
  altarWave: number;
  lastAltarWave: number;
  cashedOut: boolean;
  bossKills: number;
  abyssBossKills: number;
  bloodMoonBonusScore: number;
  voidWarpTimer: number;
  secondSlam: BossSlamTelegraph;
  blackholes: VoidBlackholeVfx[];
  sanctuaryLaser: SanctuaryLaserVfx;
  lastSubmittedRank: number | null;
  lastSubmittedScore: number;
  autoSubmitPending: boolean;
  // Brutal Infinite Scaling & Guaranteed Run Termination telemetry
  waveAge: number; // seconds elapsed in current W41+ wave (>35s triggers ☠️ 深渊灭世狂暴)
  waveEnraged: boolean;
  collapseActive: boolean; // W65+ ☠️ 终焉崩塌
  collapseLevel: number; // max(0, wave - 64)
  doomReaperSpawnedWave: number;
  doomReaperActive: boolean;
  tenacityPct: number; // 0..100 current wave monster CC resistance
  terminationReason: string | null;
}

export interface BossDraftEntry {
  wave: number;
  bossName: string;
  choices: BossPerkId[];
}

export interface ActiveInvestment {
  investedGold: number;
  payoutGold: number;
  remainingTimer: number;
}

export interface RoguelikeState {
  talentId: TalentId | null;
  talentChoices: TalentId[];
  talentModalOpen: boolean;

  bossPerks: BossPerkId[];
  bossDraftQueue: BossDraftEntry[];
  bossDraftModalOpen: boolean;

  investCooldown: number; // 180s
  activeInvestment: ActiveInvestment | null;

  leapDrawCooldown: number; // 180s
  lastLeapDrawItem: EquipmentInstance | null;

  luckyPoints: number;
  luckyEarnedFromKills: number;
  luckyEarnedFromWaves: number;
  luckyStats: Record<LuckyStatKey, number>;

  nextTreasureTime: number; // starts at 720s (12:00), then +240s
  treasureWave16Triggered: boolean;
  treasureModalOpen: boolean;
  treasureChoices: TreasureId[];
  treasureRerolls: number;
  goldBuffMult: number;
  goldBuffTimer: number;
  treasureCritBonus: number; // +0.10 per pick
  treasureAtkPctBonus: number; // +0.30 per pick
}

// ============================================================
// Module 12: Meta / Archive Types
// ============================================================
export type GachaRarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';
export type PhantomBeastId = 'boar_king' | 'earth_ogre' | 'shadow_hydra' | 'ice_overlord' | 'frost_mammoth';

export interface ArchiveHookState {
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
  // F4 【深渊星盘】 permanent upgrades
  twinAuraEff: number; // 0 or 0.50..1.00 secondary aura effectiveness in normal runs
  forgeDoubleJumpBonus: number; // +0.10..0.50 extra 2-tier jump chance on equip box crit
  pioneerGodhoodLv: number; // 0..5 free starting godhood resonance & permanent damage/steal boost
}

export interface SettingsState {
  muted: boolean;
  bgmMuted: boolean;
  autoEvolve: boolean;
  autoMergeEquip: boolean;
  autoChainWaves: boolean;
  showRangeRing: boolean;
  hideFloatingText: boolean;
  hapticsEnabled: boolean;
}

export interface DerivedStats {
  whiteAtk: number;
  totalStr: number;
  totalAgi: number;
  totalInt: number;
  totalAtk: number; // whiteAtk + totalStr (scaled by atk%)
  attacksPerSec: number;
  attackRange: number;
  multishotTargets: number; // 3 + multishotTech
  baseFixedSteal: number;
  evoStealMult: number;
  goldBonusPct: number;
  woodBonusPct: number;
  killEfficiencyPct: number;
  physCritChance: number;
  magicCritChance: number;
  physCritMult: number;
  magicCritMult: number;
  physDmgMult: number;
  magicDmgMult: number;
  basicAtkDmgMult: number;
  agiWaveDamage: number;
  intWaveDamage: number;
  tianshuProcChance: number;
  passiveGoldPerSec: number;
  passiveWoodPerSec: number;
  basePassiveWoodPerSec: number;
  mineWoodPerSec: number;
  resTechWoodPerSec: number;
  highShopWoodPerSec: number;
  equipArchiveWoodPerSec: number;
  passiveKillsPerSec: number;
  secStrRate: number;
  secAgiRate: number;
  secIntRate: number;
  killStrGain: number;
  killAgiGain: number;
  killIntGain: number;
  woodPerHit: number;
  goldStealCreep: number;
  goldStealMine: number;
  goldStealPig: number;
  pigStealMult: number;
  mineMult: number;
  combatPower: number;
  inGoldenSpot: boolean;
  qiefengStacks: number;
  equipFlatAtk: number;
  equipStrPct: number;
  equipAgiPct: number;
  // Active Combat Aura derived values
  activeAura: CombatAuraId;
  activeAuraLevel: number;
  auraGoldBonusPct: number;
  auraMinePigBurstPct: number;
  auraFrostSlow: number;
  auraHasteBonusPct: number;
  auraArmorShredPct: number;
  auraCritChanceBonus: number;
  auraAllDmgBonusPct: number;
  comboGoldBonusPct: number;
  comboCapPct: number;
  dodgeHasteBonusPct: number;
  waveProcChance: number;
  waveFanCount: number;
  equipBoxDiscountMult: number;
  luckyBoxCritChance: number;
  crystalGainMult: number;
  pigRechargeSpeedMult: number;
  towerAspdBonusPct: number;
  aegisCdMult: number;
  // Wave 41+ Infinite Abyss Limit-Break Derived Values
  godhoodDmgMult: number;
  godhoodStealMult: number;
  totalEquipStars: number;
  omniAuraActive: boolean;
  secondaryAura: CombatAuraId | null;
  difficultyScoreMult: number;
  bloodPactMult: number;
}

export interface ActivePigSummary {
  active: boolean;
  remaining: number;
  maxLifetime: number;
}

export interface GameState {
  phase: GamePhase;
  heroId: HeroId;
  heroSelected: boolean;
  mode: GameMode;
  difficulty: number; // N1 .. N41
  tierMult: TierMultiplier; // T1 .. T4
  activeTrials: TrialId[];
  endlessFloor: number; // 0 in normal, 1..100 in endless
  elapsedTime: number;
  countdownTimer: number; // 15s pre-game
  wave: number; // 0 during countdown, 1..40 (or 1..100 in endless)
  maxWaves: number;
  waveTimer: number; // time until next wave
  waveCreepsRemaining: number;
  waveSpawnTimer: number;
  baseHp: number;
  maxBaseHp: number;
  speed: GameSpeed;
  paused: boolean;
  bulkMode: BulkBuyMode;

  // 5 Currencies
  gold: number;
  wood: number;
  kills: number;
  killsFrac: number; // accumulates fractional passive kills
  pop: number; // available population
  popTotalEarned: number; // max 60
  maxPop: number;
  crystals: number;

  // Entities & Modules
  thief: ThiefState;
  mine: GoldMineState;
  towers: [GuardTowerState, GuardTowerState];
  gateAegis: GateAegisState;
  bossSlam: BossSlamTelegraph;
  raidBossHud: ActiveRaidBossHud;
  gateDangerActive: boolean;
  gateDangerLevel: number;
  treasureGoblinTimer: number;
  activeTreasureGoblinId: number | null;
  challenges: ChallengeSystemState;
  attrTech: AttrTechState;
  resTech: ResTechState;
  highShop: HighShopState;
  settings: SettingsState;

  // Stage 2 Complete Modules
  ampTech: AmpTechState;
  tianshuSlots: TianShuSlot[];
  equipment: EquipmentSystemState;
  roguelike: RoguelikeState;
  archiveHook: ArchiveHookState;

  // Post-Wave-40 Infinite Abyss & Live SQLite Leaderboard Score
  infiniteScore: number;
  abyss: AbyssState;

  // UI Feedback
  goldHudPulse: number; // triggers HUD 1.0 -> 1.22 -> 1.0 pulse
  screenShakeTimer: number;
  screenShakeIntensity: number;
  waveBannerText: string | null;
  waveBannerSub: string | null;
  waveBannerColor: string;
  waveBannerTimer: number;
  bossWarningText: string | null;
  bossWarningTimer: number;
  toastText: string | null;
  toastTimer: number;
  selectedWorldEntity: 'mine' | 'tower1' | 'tower2' | null;
  activePig: ActivePigSummary;
  enemiesAlive: number;
  totalKillsCount: number;
  bossesLeaked: number;
  matchRecorded: boolean;
}
