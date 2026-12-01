import React from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber } from '../core/format';
import {
  AMP_TECH_CONFIGS,
  TIANSHU_COMPREHEND_COST,
  TIANSHU_SKILLS,
  getAmpTechCost,
  getTianShuUpgradeCost,
} from '../core/stage2Data';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

export const AmpTianShuPanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const { ampTech, tianshuSlots } = state;

  const lvMap = {
    physDmg: ampTech.physDmgLv,
    physCritDmg: ampTech.physCritDmgLv,
    agiWaveDmg: ampTech.agiWaveDmgLv,
    magicDmg: ampTech.magicDmgLv,
    magicCritDmg: ampTech.magicCritDmgLv,
    intWaveDmg: ampTech.intWaveDmgLv,
    basicAtkDmg: ampTech.basicAtkDmgLv,
  };

  return (
    <div className="panel-stack">
      {/* Section 1: 天书修士 (4 Yellow-Cross Crystal Skill Slots) */}
      <div className="section-label">
        <span style={{ color: '#e9d5ff' }}>
          ✦ 天书修士 (4槽 · 触发率 {Math.round(derived.tianshuProcChance * 100)}%)
        </span>
        <span style={{ color: '#d8b4fe' }}>当前水晶: {formatNumber(state.crystals)}</span>
      </div>

      <div className="grid-2">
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
              className={`df-card clickable ${canAfford ? 'affordable' : 'disabled'}`}
              onClick={() => engine.interactTianShuSlot(slot.slotIndex)}
              style={{
                textAlign: 'left',
                borderColor: skill ? `${skill.color}bb` : 'rgba(250, 204, 21, 0.55)',
                background: skill
                  ? 'linear-gradient(180deg, rgba(58,20,92,0.68) 0%, #17122a 100%)'
                  : 'linear-gradient(180deg, rgba(84,52,10,0.42) 0%, #171326 100%)',
              }}
            >
              {!skill ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 'var(--icon-lg)',
                      height: 'var(--icon-lg)',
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
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div className="card-title" style={{ color: '#fef08a' }}>
                      槽位 {slot.slotIndex + 1} · 领悟天书
                    </div>
                    <div className="card-desc">随机习得未拥有修士法术</div>
                    <span className={`cost-pill ${canAfford ? 'crystal' : 'insufficient'}`} style={{ width: 'fit-content' }}>
                      💎 {cost} 水晶
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <GameIcon name={skill.iconKey} size="var(--icon-md)" />
                      <span className="card-title" style={{ color: skill.color }}>
                        {skill.name}
                      </span>
                    </div>
                    <span
                      className="badge-mini"
                      style={{ background: 'rgba(168,85,247,0.4)', color: '#f3e8ff' }}
                    >
                      Lv.{slot.level}
                    </span>
                  </div>
                  <div className="card-desc">{skill.desc}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 2 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', color: '#fde047', fontWeight: 800 }}>
                      预计伤害 {formatNumber(estDmg)}
                    </span>
                    <span className={`cost-pill ${canAfford ? 'crystal' : 'insufficient'}`}>
                      💎 {formatExactCost(cost)}
                    </span>
                  </div>
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Section 2: 增幅科技 (Independent Damage Multipliers) */}
      <div className="section-label">
        <span>【增幅科技】独立乘区 (主敏点物理 · 主智点法术)</span>
        <span style={{ color: '#fde047' }}>×{state.bulkMode} 升级</span>
      </div>

      <div className="grid-2">
        {AMP_TECH_CONFIGS.map((cfg) => {
          const lv = lvMap[cfg.key];
          const cost = getAmpTechCost(cfg.key, lv + 1);
          const canAfford = state.gold >= cost;
          const totalPct = Math.round(lv * cfg.perLvPct * 100);
          const accent =
            cfg.branch === 'phys' ? '#fda4af' : cfg.branch === 'magic' ? '#7dd3fc' : '#fdba74';

          return (
            <button
              key={cfg.key}
              type="button"
              className={`df-card clickable ${canAfford ? 'affordable' : 'disabled'}`}
              onClick={() => engine.upgradeAmpTech(cfg.key)}
              style={{
                textAlign: 'left',
                gridColumn: cfg.branch === 'common' ? 'span 2' : undefined,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <GameIcon name={cfg.iconKey} size="var(--icon-md)" />
                  <span className="card-title" style={{ color: accent }}>{cfg.name}</span>
                </div>
                <span className="badge-mini" style={{ background: 'rgba(15,23,42,0.9)', color: '#fef08a' }}>
                  Lv.{lv} (+{totalPct}%)
                </span>
              </div>
              <div className="card-desc">{cfg.desc}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 2 }}>
                <span style={{ fontSize: 'var(--fs-xs)', color: cfg.branch === 'common' ? '#fdba74' : '#cbd5e1', fontWeight: 700 }}>
                  {cfg.branch === 'common' ? '⚠️ 不增加偷金' : '独立乘区放大'}
                </span>
                <span className={`cost-pill ${canAfford ? '' : 'insufficient'}`}>
                  {formatExactCost(cost)} 金
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
