import React from 'react';
import { THIEF_MAX_EVO } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber } from '../core/format';
import { getEvoCost, getEvoStealMult, getMultishotTechCost } from '../core/formulas';
import { metaStore } from '../core/metaStore';
import { canMergeAnyInBag, getCheapestResTechCost } from '../core/notifications';
import { EQUIP_BUY_N_COST } from '../core/stage2Data';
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

    // 2. Claimable Beginner Guide Step (huge instant spike!)
    const bg = metaStore.data.beginner;
    const claimableStep: 1 | 2 | 3 | 4 | null =
      bg.step1Done && !bg.step1Claimed
        ? 1
        : bg.step2Done && !bg.step2Claimed
        ? 2
        : bg.step3Done && !bg.step3Claimed
        ? 3
        : bg.step4Done && !bg.step4Claimed
        ? 4
        : null;
    if (claimableStep) {
      const rewardMap = { 1: '4万金币', 2: '200木材', 3: '普通券×2', 4: '普通券×8' };
      return {
        ready: true,
        progress: 1,
        label: `🎁 引导奖励就绪：点击秒领【${rewardMap[claimableStep]}】！`,
        cta: '一键领取',
        onClick: () => engine.claimBeginnerStep(claimableStep),
      };
    }

    // 3. Ready Evolution (highest-dopamine gold multiplier jump!)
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

    // 6. Yellow-brick 3-in-1 Merge Ready!
    if (canMergeAnyInBag(engine)) {
      return {
        ready: true,
        progress: 1,
        label: '⚒ 合成就绪：黄砖备战区可【一键3合1升阶】！',
        cta: '一键合成(G)',
        onClick: () => {
          engine.mergeAllEquip();
          onJump('equip');
        },
      };
    }

    // 7. Early Equipment Box (< 4 equipped & can afford N box)
    const equippedCount = equipment.equipped.filter(Boolean).length;
    if (equippedCount < 4 && state.gold >= EQUIP_BUY_N_COST && equipment.bag.some((s) => s === null)) {
      return {
        ready: true,
        progress: 1,
        label: `🔥 装备起飞：抽【N级装备箱(${formatExactCost(EQUIP_BUY_N_COST)})】凑3合1！`,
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

    return {
      ready: false,
      progress: 1,
      label: '🏆 已达 51 阶出神入化 · 冲击圣级神装与无尽百层！',
      cta: '查看装备',
      onClick: () => onJump('equip'),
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
