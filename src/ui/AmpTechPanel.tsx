import React from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost } from '../core/format';
import { AMP_TECH_CONFIGS, getAmpTechCost } from '../core/stage2Data';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

export const AmpTechPanel: React.FC<Props> = ({ engine }) => {
  const { state } = engine;
  const { ampTech } = state;

  const lvMap = {
    physDmg: ampTech.physDmgLv,
    physCritDmg: ampTech.physCritDmgLv,
    agiWaveDmg: ampTech.agiWaveDmgLv,
    magicDmg: ampTech.magicDmgLv,
    magicCritDmg: ampTech.magicCritDmgLv,
    intWaveDmg: ampTech.intWaveDmgLv,
    basicAtkDmg: ampTech.basicAtkDmgLv,
  };

  const physConfigs = AMP_TECH_CONFIGS.filter((c) => c.branch === 'phys');
  const magicConfigs = AMP_TECH_CONFIGS.filter((c) => c.branch === 'magic');
  const commonConfigs = AMP_TECH_CONFIGS.filter((c) => c.branch === 'common');

  const renderAmpCard = (cfg: (typeof AMP_TECH_CONFIGS)[number], wide = false) => {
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
        className={`df-card clickable bento-card-compact ${canAfford ? 'affordable' : 'disabled'}`}
        onClick={() => engine.upgradeAmpTech(cfg.key)}
        style={{
          textAlign: 'left',
          flexDirection: wide ? 'row' : 'column',
          alignItems: wide ? 'center' : undefined,
          justifyContent: wide ? 'space-between' : undefined,
          gap: wide ? 10 : 5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5, width: wide ? 'auto' : '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <GameIcon name={cfg.iconKey} size="22px" />
            <span className="card-title" style={{ color: accent, fontSize: 'var(--fs-sm)' }}>{cfg.name}</span>
          </div>
          <span className="badge-mini" style={{ background: 'rgba(15,23,42,0.9)', color: '#fef08a' }}>
            Lv.{lv} (+{totalPct}%)
          </span>
        </div>

        <div className="card-sub" style={{ color: '#e2e8f0', flex: wide ? 1 : undefined }}>
          {cfg.desc}
          {cfg.branch === 'common' && (
            <span style={{ color: '#fdba74', fontWeight: 800, marginLeft: 6 }}>⚠️ 不增加偷金</span>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5, marginTop: wide ? 0 : 'auto' }}>
          {!wide && (
            <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', color: '#cbd5e1', fontWeight: 700 }}>
              独立乘区放大
            </span>
          )}
          <span className={`cost-pill bento-pill-sm ${canAfford ? '' : 'insufficient'}`}>
            {formatExactCost(cost)} 金
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="panel-stack bento-tight">
      <div className="section-label bento-label">
        <span style={{ color: '#fda4af' }}>⚔ 物理独立乘区 (主敏流核心 · 3项)</span>
        <span style={{ color: '#fde047', fontSize: 'var(--fs-xs)' }}>当前批量 ×{state.bulkMode}</span>
      </div>
      <div className="grid-3-always" style={{ gap: 6 }}>
        {physConfigs.map((cfg) => renderAmpCard(cfg, false))}
      </div>

      <div className="section-label bento-label">
        <span style={{ color: '#7dd3fc' }}>✨ 法术独立乘区 (主智流核心 · 3项)</span>
      </div>
      <div className="grid-3-always" style={{ gap: 6 }}>
        {magicConfigs.map((cfg) => renderAmpCard(cfg, false))}
      </div>

      <div className="section-label bento-label">
        <span style={{ color: '#fdba74' }}>💥 通用普攻增幅 (独立终伤乘区)</span>
      </div>
      {commonConfigs.map((cfg) => renderAmpCard(cfg, true))}
    </div>
  );
};
