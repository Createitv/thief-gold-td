import React from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber } from '../core/format';
import {
  TIANSHU_COMPREHEND_COST,
  TIANSHU_SKILLS,
  getTianShuUpgradeCost,
} from '../core/stage2Data';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
  onJumpAmpTech?: () => void;
}

export const AmpTianShuPanel: React.FC<Props> = ({ engine, onJumpAmpTech }) => {
  const { state, derived } = engine;
  const { tianshuSlots } = state;

  const firstEmptySlot = tianshuSlots.find((s) => !s.skillId);
  const canComprehend =
    firstEmptySlot !== undefined && state.crystals >= TIANSHU_COMPREHEND_COST;

  return (
    <div className="panel-stack bento-tight">
      {/* Top Bar: Crystal Balance + Quick Comprehend Button + Shortcut to Amp Tech */}
      <div
        className="df-card bento-card-compact"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          borderColor: 'rgba(192, 132, 252, 0.65)',
          background: 'linear-gradient(135deg, rgba(88, 28, 135, 0.36) 0%, rgba(19, 15, 34, 0.96) 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <GameIcon name="crystal" size="22px" />
            <span style={{ fontSize: 'var(--fs-md)', fontWeight: 900, color: '#e9d5ff' }}>
              💎 {formatNumber(state.crystals)} 水晶
            </span>
          </div>
          <span
            className="badge-mini"
            style={{ background: 'rgba(59, 7, 100, 0.72)', color: '#f5d0fe', border: '1px solid #c084fc' }}
          >
            触发率 {Math.round(derived.tianshuProcChance * 100)}%
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className={`df-btn bento-btn-sm ${canComprehend ? 'df-btn-primary' : ''}`}
            disabled={!canComprehend}
            onClick={() => {
              if (firstEmptySlot) engine.interactTianShuSlot(firstEmptySlot.slotIndex);
            }}
            title="消耗100天书水晶随机领悟一门未拥有的修士天书法术"
          >
            {firstEmptySlot
              ? `✦ 领悟新天书 (${TIANSHU_COMPREHEND_COST}晶)`
              : '✓ 4槽已全部领悟'}
          </button>

          {onJumpAmpTech && (
            <button
              type="button"
              className="df-btn df-btn-frost bento-btn-sm"
              onClick={onJumpAmpTech}
              title="前往【科技 → 增幅专精】强化物理/法术/普攻独立乘区"
            >
              💥 增幅专精 →
            </button>
          )}
        </div>
      </div>

      {/* 2x2 Monk Arcane Grid */}
      <div className="section-label bento-label">
        <span style={{ color: '#e9d5ff' }}>📖 天书修士 · 4槽水晶被动法术（攻击自动触发全屏秘术）</span>
        <span className="card-sub">点击槽位直接领悟或升级</span>
      </div>

      <div className="grid-2" style={{ gap: 8 }}>
        {tianshuSlots.map((slot) => {
          const skill = slot.skillId ? TIANSHU_SKILLS.find((s) => s.id === slot.skillId) : null;
          const cost = skill ? getTianShuUpgradeCost(slot.level) : TIANSHU_COMPREHEND_COST;
          const canAfford = state.crystals >= cost;
          const statVal = skill
            ? skill.statSource === 'agi'
              ? Math.max(10, derived.totalAgi)
              : Math.max(10, derived.totalInt)
            : 0;
          const dmgMult = skill
            ? skill.damageType === 'phys'
              ? derived.physDmgMult
              : derived.magicDmgMult
            : 1;
          const estDmg = skill ? statVal * skill.coeff * slot.level * dmgMult : 0;

          return (
            <button
              key={slot.slotIndex}
              type="button"
              className={`df-card clickable bento-tianshu-card ${canAfford ? 'affordable' : 'disabled'}`}
              onClick={() => engine.interactTianShuSlot(slot.slotIndex)}
              style={{
                textAlign: 'left',
                borderColor: skill ? `${skill.color}bb` : 'rgba(250, 204, 21, 0.55)',
                background: skill
                  ? 'linear-gradient(180deg, rgba(58,20,92,0.68) 0%, #17122a 100%)'
                  : 'linear-gradient(180deg, rgba(84,52,10,0.38) 0%, #171326 100%)',
              }}
            >
              {!skill ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: '100%' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      border: '2px dashed #facc15',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fde047',
                      fontSize: 'var(--fs-xl)',
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    ✚
                  </div>
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div className="card-title" style={{ color: '#fef08a' }}>
                      天书槽位 {slot.slotIndex + 1} · 领悟新法术
                    </div>
                    <div className="card-sub" style={{ color: '#e2e8f0' }}>
                      随机习得未拥有的强力修士被动天书
                    </div>
                    <span className={`cost-pill bento-pill-sm ${canAfford ? 'crystal' : 'insufficient'}`} style={{ width: 'fit-content' }}>
                      💎 {cost} 水晶领悟
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <GameIcon name={skill.iconKey} size="28px" />
                      <div>
                        <div className="card-title" style={{ color: skill.color }}>
                          {skill.name}
                        </div>
                        <div style={{ fontSize: 'calc(10.5px * var(--ui-scale))', color: '#cbd5e1', fontWeight: 700 }}>
                          {skill.damageType === 'phys' ? '⚔ 物理 · 敏捷系数' : '✨ 法术 · 智力系数'} ×{(skill.coeff * slot.level).toFixed(1)}
                        </div>
                      </div>
                    </div>
                    <span
                      className="badge-mini"
                      style={{ background: 'rgba(168,85,247,0.45)', color: '#f3e8ff', border: '1px solid #c084fc' }}
                    >
                      Lv.{slot.level}
                    </span>
                  </div>

                  <div className="card-desc" style={{ color: '#f1f5f9' }}>{skill.desc}</div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', color: '#fde047', fontWeight: 900 }}>
                      预计伤害 {formatNumber(estDmg)} · 触发 {Math.round(derived.tianshuProcChance * 100)}%
                    </span>
                    <span className={`cost-pill bento-pill-sm ${canAfford ? 'crystal' : 'insufficient'}`}>
                      💎 {formatExactCost(cost)} 升级
                    </span>
                  </div>
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Helpful Crystal Source Tip Strip */}
      <div
        className="df-card bento-card-compact"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(20, 16, 36, 0.78)',
          borderColor: 'rgba(192, 132, 252, 0.35)',
          fontSize: 'var(--fs-xs)',
          color: '#d8b4fe',
          padding: '6px 10px',
        }}
      >
        <span>💎 水晶来源：挑战中心第2排【精英领主】稳定掉落 · 每5波首领BOSS · 进化金猪受击溅射 · 水晶法杖存档加成</span>
      </div>
    </div>
  );
};
