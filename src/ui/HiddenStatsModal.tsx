import React from 'react';
import { COMBAT_AURAS } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatNumber, formatRate } from '../core/format';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const HiddenStatsModal: React.FC<Props> = ({ engine, onClose }) => {
  const { state, derived } = engine;
  const { archiveHook, ampTech, roguelike } = state;

  const Row = ({ k, v, c = '#ffffff' }: { k: string; v: string; c?: string }) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8,
        fontSize: 'var(--fs-sm)',
        padding: '5px 0',
        borderBottom: '1px dashed rgba(148,163,184,0.22)',
      }}
    >
      <span style={{ color: '#cbd5e1' }}>{k}</span>
      <span style={{ fontWeight: 800, color: c, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{v}</span>
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a' }}>
            📊 隐藏属性与独立乘区明细 (TAB)
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#cbd5e1', fontSize: 'var(--fs-xl)', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>

        <div className="modal-split-2">
          <div>
            <div className="section-label">
              <span>攻击与打钱乘区（护甲仅减白字，不影响偷金）</span>
            </div>
            <Row k="白字基础攻击 (含装备/存档/宝物%)" v={formatNumber(derived.whiteAtk)} />
            <Row k="力量 / 敏捷 / 智力" v={`${formatNumber(derived.totalStr)} / ${formatNumber(derived.totalAgi)} / ${formatNumber(derived.totalInt)}`} c="#fde047" />
            <Row k="总攻击力 (白字 + 力量)" v={formatNumber(derived.totalAtk)} c="#fef08a" />
            <Row k="普攻伤害增幅 (仅打怪, 不加偷金!)" v={`×${derived.basicAtkDmgMult.toFixed(2)}`} c="#fdba74" />
            <Row k="进化偷金倍率" v={`×${derived.evoStealMult.toFixed(2)} (${state.thief.evoLevel}阶)`} c="#fde047" />
            <Row k="总金币收益加成%" v={`+${Math.round(derived.goldBonusPct * 100)}%`} c="#4ade80" />
            <Row k="单刀偷金 (怪 / 矿 / 金猪)" v={`${formatNumber(derived.goldStealCreep)} / ${formatNumber(derived.goldStealMine)} / ${formatNumber(derived.goldStealPig)}`} c="#fef08a" />
            <Row k="金猪倍率 / 金矿倍率" v={`${derived.pigStealMult}x / ${Math.round(derived.mineMult * 100)}%`} c="#facc15" />
            <Row
              k="当前常驻光环"
              v={(() => {
                const a = COMBAT_AURAS.find((x) => x.id === derived.activeAura)!;
                return `${a.emoji} ${a.name} Lv.${derived.activeAuraLevel}`;
              })()}
              c="#fde047"
            />
          </div>

          <div>
            <div className="section-label">
              <span>破甲技能与双系暴击乘区 (100%无视护甲)</span>
            </div>
            <Row k="物理增伤 / 物理暴击 / 物暴伤" v={`×${derived.physDmgMult.toFixed(2)} / ${Math.round(derived.physCritChance * 100)}% / ×${derived.physCritMult.toFixed(2)}`} c="#fda4af" />
            <Row k="敏捷物理波单道伤害 (10%发5道)" v={formatNumber(derived.agiWaveDamage)} c="#fecdd3" />
            <Row k="法术增伤 / 法术暴击 / 法暴伤" v={`×${derived.magicDmgMult.toFixed(2)} / ${Math.round(derived.magicCritChance * 100)}% / ×${derived.magicCritMult.toFixed(2)}`} c="#7dd3fc" />
            <Row k="智力法术波单道伤害 (10%发5道)" v={formatNumber(derived.intWaveDamage)} c="#bae6fd" />
            <Row k="天书修士触发概率" v={`${Math.round(derived.tianshuProcChance * 100)}% (每次普攻/多重)`} c="#e9d5ff" />
            <Row k="敏捷波/智力波专项增幅" v={`+${Math.round(ampTech.agiWaveDmgPct * 100)}% / +${Math.round(ampTech.intWaveDmgPct * 100)}%`} c="#d8b4fe" />

            <div className="section-label" style={{ marginTop: 10 }}>
              <span>资源成长与F4局外荣耀加成</span>
            </div>
            <Row k="秒金 / 秒木 / 秒杀敌" v={`${formatRate(derived.passiveGoldPerSec)} / ${formatRate(derived.passiveWoodPerSec)} / ${formatRate(derived.passiveKillsPerSec)}`} c="#4ade80" />
            <Row k="普攻得木 / 木收益% / 杀敌效率%" v={`+${formatRate(derived.woodPerHit)} / +${Math.round(derived.woodBonusPct * 100)}% / +${Math.round(derived.killEfficiencyPct * 100)}%`} />
            <Row k="F4荣耀积分" v={`${archiveHook.gloryPoints}分 (三维+${Math.round(archiveHook.bonusAllStatPct * 100)}%·攻+${Math.round(archiveHook.bonusAtkPct * 100)}%)`} c="#fde047" />
            <Row k="吞噬 / 窃锋 / 累计偷金" v={`${state.equipment.devoured.length}/9 · ${derived.qiefengStacks}层 · ${formatNumber(state.thief.totalGoldStolen)}`} c="#f0abfc" />
            {roguelike.goldBuffTimer > 0 && (
              <Row k="宝物临时金币翻倍" v={`×${roguelike.goldBuffMult} (剩 ${Math.ceil(roguelike.goldBuffTimer)}s)`} c="#facc15" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
