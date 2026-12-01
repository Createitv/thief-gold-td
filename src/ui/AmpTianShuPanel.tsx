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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* Section 1: 天书修士 (4 Yellow-Cross Crystal Skill Slots) */}
      <div className="section-label" style={{ marginTop: 0 }}>
        <span style={{ color: '#e9d5ff' }}>✦ 天书修士 (4槽 · 触发率 {Math.round(derived.tianshuProcChance * 100)}%)</span>
        <span style={{ color: '#c084fc' }}>当前水晶: {formatNumber(state.crystals)}</span>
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
                borderColor: skill ? `${skill.color}99` : 'rgba(250, 204, 21, 0.45)',
                background: skill
                  ? 'linear-gradient(180deg, rgba(46,16,74,0.6) 0%, #141022 100%)'
                  : 'linear-gradient(180deg, rgba(66,42,8,0.35) 0%, #151220 100%)',
              }}
            >
              {!skill ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 2px' }}>
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      border: '1.5px dashed #facc15',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fde047',
                      fontSize: 18,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    ✚
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fef08a' }}>
                      槽位 {slot.slotIndex + 1} · 领悟天书
                    </div>
                    <div style={{ fontSize: 9.5, color: '#cbd5e1' }}>随机习得未拥有修士法术</div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#d8b4fe', marginTop: 1 }}>
                      💎 {cost} 水晶
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <GameIcon name={skill.iconKey} size={18} />
                      <span style={{ fontSize: 11.5, fontWeight: 800, color: skill.color }}>
                        {skill.name}
                      </span>
                    </div>
                    <span
                      className="badge-mini"
                      style={{ background: 'rgba(168,85,247,0.3)', color: '#f3e8ff' }}
                    >
                      Lv.{slot.level}
                    </span>
                  </div>
                  <div style={{ fontSize: 9.5, color: '#cbd5e1', lineHeight: 1.3 }}>{skill.desc}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <span style={{ fontSize: 9.5, color: '#fde047' }}>
                      预计伤害 {formatNumber(estDmg)}
                    </span>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: canAfford ? '#d8b4fe' : '#f87171' }}>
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
        <span style={{ color: '#94a3b8' }}>×{state.bulkMode} 升级</span>
      </div>

      <div className="grid-2">
        {AMP_TECH_CONFIGS.map((cfg) => {
          const lv = lvMap[cfg.key];
          const cost = getAmpTechCost(cfg.key, lv + 1);
          const canAfford = state.gold >= cost;
          const totalPct = Math.round(lv * cfg.perLvPct * 100);
          const accent =
            cfg.branch === 'phys' ? '#fb7185' : cfg.branch === 'magic' ? '#38bdf8' : '#fb923c';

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
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <GameIcon name={cfg.iconKey} size={18} />
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: accent }}>{cfg.name}</span>
                </div>
                <span className="badge-mini" style={{ background: 'rgba(15,23,42,0.85)', color: '#fef08a' }}>
                  Lv.{lv} (+{totalPct}%)
                </span>
              </div>
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>{cfg.desc}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 1 }}>
                <span style={{ fontSize: 9.5, color: cfg.branch === 'common' ? '#fdba74' : '#cbd5e1' }}>
                  {cfg.branch === 'common' ? '⚠️ 不增加偷金' : '独立乘区放大'}
                </span>
                <span style={{ fontSize: 11, fontWeight: 800, color: canAfford ? '#fde047' : '#f87171' }}>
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
