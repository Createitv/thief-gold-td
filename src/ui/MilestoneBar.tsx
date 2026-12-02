import React from 'react';
import { OMNI_AURA_UNLOCK_COST, THIEF_MAX_EVO } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber } from '../core/format';
import {
  getEvoCost,
  getEvoStealMult,
  getGodhoodCost,
  getGrowthTechCost,
  getMultishotTechCost,
} from '../core/formulas';
import { canMergeAnyInBag, getCheapestResTechCost } from '../core/notifications';
import type { BottomTab } from '../core/types';
import type { TechSubTab } from './TechHubPanel';

interface Props {
  engine: GameEngine;
  onJump: (tab: BottomTab, techSub?: TechSubTab) => void;
}

interface MilestoneTarget {
  ready: boolean;
  progress: number; // 0..1
  label: string;
  cta: string;
  onClick: () => void;
}

export const MilestoneBar: React.FC<Props> = ({ engine, onJump }) => {
  const { state } = engine;
  const { thief, challenges, equipment, attrTech, roguelike } = state;

  const pickMilestone = (): MilestoneTarget => {
    // 0. Pending Boss-Kill Synergy Draft (if minimized)
    if (roguelike.bossDraftQueue.length > 0 && !roguelike.bossDraftModalOpen) {
      return {
        ready: true,
        progress: 1,
        label: `🎁 首领神赐就绪：立即觉醒【史诗流派三选一】(${roguelike.bossDraftQueue.length}份待选)！`,
        cta: '立即选流派',
        onClick: () => engine.openBossDraftModal(),
      };
    }

    // 1. Unpicked Start Talent
    if (!roguelike.talentId) {
      return {
        ready: true,
        progress: 1,
        label: '🔥 突破就绪：免费选【开局神级天赋】窃锋渐长！',
        cta: '立即选天赋',
        onClick: () => engine.openTalentModal(),
      };
    }

    // 2. Ready Evolution (highest-dopamine gold multiplier jump!)
    if (thief.evoLevel < THIEF_MAX_EVO) {
      const nextLv = thief.evoLevel + 1;
      const cost = getEvoCost(nextLv);
      const nextMult = getEvoStealMult(nextLv).toFixed(1);
      if (state.wood >= cost.wood && state.gold >= cost.gold) {
        return {
          ready: true,
          progress: 1,
          label: `🔥 突破就绪：立即【${nextLv}阶潜能进化】偷金×${nextMult}！`,
          cta: `立即进化(F)`,
          onClick: () => engine.evolveThief(),
        };
      }
    }

    // 2.5. Post-51阶 Limit-Break: ☯ 四象光环合一 or ✨ 神格飞升!
    if (thief.evoLevel >= THIEF_MAX_EVO) {
      if (engine.canUnlockOmniAura() && state.gold >= OMNI_AURA_UNLOCK_COST) {
        return {
          ready: true,
          progress: 1,
          label: `☯ 突破就绪：融合【四象合一神域】四大光环 100% 同时生效！`,
          cta: '四象合一',
          onClick: () => {
            engine.unlockOmniAura();
            onJump('thief');
          },
        };
      }
      const nextGod = getGodhoodCost(thief.godhoodLevel + 1);
      if (state.wood >= nextGod.wood && state.gold >= nextGod.gold) {
        return {
          ready: true,
          progress: 1,
          label: `✨ 神格破界就绪：飞升【神格第 ${thief.godhoodLevel + 1} 重】(终伤×1.18 · 偷金木+22%)！`,
          cta: '神格飞升(F)',
          onClick: () => engine.ascendGodhood(),
        };
      }
    }

    // 4. Golden Pig ready once evolved (or Wave >= 2) and not currently active
    if (challenges.pigCharges > 0 && !state.activePig.active && (thief.evoLevel >= 1 || state.wave >= 2)) {
      return {
        ready: true,
        progress: 1,
        label: `🐷 暴富就绪：召唤【${engine.derived.pigStealMult}倍无敌金猪】狂赚金雨！`,
        cta: '召唤金猪(Z)',
        onClick: () => engine.triggerGoldPig(),
      };
    }

    // 5. Lv.0 -> Lv.1 Evolution tracker (Guide directly into Wood Challenge!)
    if (thief.evoLevel === 0) {
      const cost = getEvoCost(1);
      const woodRatio = Math.min(1, state.wood / cost.wood);
      const goldRatio = Math.min(1, state.gold / cost.gold);
      if (state.wood < cost.wood) {
        const woodReady = challenges.cooldowns.wood <= 0;
        return {
          ready: woodReady,
          progress: woodRatio,
          label: `🎯 下一突破：1阶进化(偷金×2.0) · 木材 ${Math.floor(state.wood)}/${cost.wood}`,
          cta: woodReady ? '点此开木材挑战' : `挑战冷却 ${Math.ceil(challenges.cooldowns.wood)}s`,
          onClick: () => {
            if (challenges.cooldowns.wood <= 0) {
              engine.triggerChallenge('wood');
            } else {
              onJump('challenge');
            }
          },
        };
      }
      return {
        ready: false,
        progress: goldRatio,
        label: `🎯 下一突破：1阶进化(偷金×2.0) · 金币 ${formatNumber(state.gold)}/${formatExactCost(cost.gold)}`,
        cta: challenges.cooldowns.gold <= 0 ? '开金币挑战' : '升攻击加速',
        onClick: () => {
          if (challenges.cooldowns.gold <= 0) engine.triggerChallenge('gold');
          else onJump('tech', 'attr');
        },
      };
    }

    // 6. Smart Cross-Merge / Yellow-brick 3-in-1 Merge Ready!
    if (canMergeAnyInBag(engine)) {
      return {
        ready: true,
        progress: 1,
        label: '⚒ 合成就绪：可【一键跨栏3合1升阶】(已穿戴原地升级)！',
        cta: '一键合成(G)',
        onClick: () => {
          engine.mergeAllEquip();
          onJump('equip');
        },
      };
    }

    // 6.5 Better gear sitting in bag -> 1-tap ✨ 一键穿最强!
    if (engine.hasBetterEquipInBag()) {
      return {
        ready: true,
        progress: 1,
        label: '✨ 战力飙升：背包有更高阶神装，点击【一键穿最强】！',
        cta: '一键穿最强',
        onClick: () => {
          engine.equipBestLoadout();
          onJump('equip');
        },
      };
    }

    // 7. Early Equipment Box (< 6 equipped & can afford N box -> auto-equips!)
    const equippedCount = equipment.equipped.filter(Boolean).length;
    const nBoxCost = engine.getEquipBoxCost('N');
    const hasEquipOrBagSpace =
      equipment.equipped.some((s) => s === null) || equipment.bag.some((s) => s === null);
    if (equippedCount < 6 && state.gold >= nBoxCost && hasEquipOrBagSpace) {
      return {
        ready: true,
        progress: 1,
        label: `🔥 装备起飞：抽【N级装备箱(${formatExactCost(nBoxCost)})】自动穿戴 + 暴击跳阶！`,
        cta: '立刻抽装',
        onClick: () => {
          engine.buyEquipBox('N');
          onJump('equip');
        },
      };
    }

    // 8. First Multishot upgrade (6万 gold -> +1 thrown coin!)
    if (attrTech.multishot === 0 && state.gold >= getMultishotTechCost(1)) {
      return {
        ready: true,
        progress: 1,
        label: '🔥 弹幕翻倍：升【多重攻击 Lv.1】每次丢出 4 枚金币！',
        cta: '升级多重',
        onClick: () => {
          engine.upgradeCombatUtility('multishot');
          onJump('tech', 'attr');
        },
      };
    }

    // 8.5 Unlock AGI/INT Armor-Piercing Crescent Waves (8万 gold!)
    if (attrTech.secAgi === 0 && attrTech.secInt === 0 && state.gold >= getGrowthTechCost(1)) {
      return {
        ready: true,
        progress: 1,
        label: `🌀 破甲神波：仅 ${formatExactCost(getGrowthTechCost(1))} 解锁【每秒敏捷】发射无视护甲月牙波！`,
        cta: '点每秒敏捷',
        onClick: () => {
          engine.upgradeGrowthStat('secAgi');
          onJump('tech', 'attr');
        },
      };
    }

    // 9. Kill-Resource Tech ready!
    const cheapestRes = getCheapestResTechCost(engine);
    if (state.kills >= cheapestRes) {
      return {
        ready: true,
        progress: 1,
        label: `🔥 杀敌科技就绪：当前 ${Math.floor(state.kills)} 杀敌可提【偷金/秒木】！`,
        cta: '去点资源科技',
        onClick: () => onJump('tech', 'resource'),
      };
    }

    // 10. Default: Track next Evolution milestone with live combined progress bar
    if (thief.evoLevel < THIEF_MAX_EVO) {
      const nextLv = thief.evoLevel + 1;
      const cost = getEvoCost(nextLv);
      const nextMult = getEvoStealMult(nextLv).toFixed(1);
      const pWood = Math.min(1, state.wood / cost.wood);
      const pGold = Math.min(1, state.gold / cost.gold);
      const pct = (pWood + pGold) * 0.5;
      return {
        ready: false,
        progress: pct,
        label: `🎯 下一突破：${nextLv}阶进化(×${nextMult}) · 木${formatNumber(state.wood)}/${formatExactCost(cost.wood)} 金${formatNumber(state.gold)}/${formatExactCost(cost.gold)}`,
        cta: state.wood < cost.wood ? '去打木材' : '去升科技',
        onClick: () => onJump(state.wood < cost.wood ? 'challenge' : 'tech', 'attr'),
      };
    }

    const nextGod = getGodhoodCost(thief.godhoodLevel + 1);
    const pWood = Math.min(1, state.wood / nextGod.wood);
    const pGold = Math.min(1, state.gold / nextGod.gold);
    return {
      ready: false,
      progress: (pWood + pGold) * 0.5,
      label: `✨ 神格第${thief.godhoodLevel + 1}重 · 木${formatNumber(state.wood)}/${formatExactCost(nextGod.wood)} 金${formatNumber(state.gold)}/${formatExactCost(nextGod.gold)} · 冲榜积分 ${formatNumber(state.infiniteScore)}`,
      cta: '查看小偷/神铸',
      onClick: () => onJump('thief'),
    };
  };

  const m = pickMilestone();

  return (
    <button
      type="button"
      className={`milestone-bar ${m.ready ? 'milestone-ready' : ''}`}
      onClick={m.onClick}
      title={m.label}
    >
      <div
        className="milestone-fill"
        style={{ width: `${Math.max(4, Math.min(100, Math.round(m.progress * 100)))}%` }}
      />
      <div className="milestone-content">
        <span className="milestone-text">{m.label}</span>
        <span className="milestone-cta">{m.cta}</span>
      </div>
    </button>
  );
};
