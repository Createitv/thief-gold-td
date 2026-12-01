import React from 'react';
import { RES_TECH_CONFIGS } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatRate } from '../core/format';
import { getHighShopKillCost, getHighShopWoodCost, getResTechCost } from '../core/formulas';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

export const ResShopPanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const { resTech, highShop } = state;

  const woodShopCost = getHighShopWoodCost(highShop.woodPerSecLv + 1);
  const killShopCost = getHighShopKillCost(highShop.killPerSecLv + 1);
  const canBuyWoodShop = state.gold >= woodShopCost.gold && state.pop >= woodShopCost.pop;
  const canBuyKillShop = state.gold >= killShopCost.gold && state.pop >= killShopCost.pop;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {/* Module 6.1: 【资源科技】 (purely spends kills) */}
      <div className="section-label" style={{ marginTop: 0 }}>
        <span>【资源科技】纯消耗杀敌数</span>
        <span style={{ color: '#fca5a5' }}>
          当前杀敌 {Math.floor(state.kills).toLocaleString('en-US')}
        </span>
      </div>

      <div className="grid-3">
        {RES_TECH_CONFIGS.map((cfg) => {
          const lv = resTech[cfg.key];
          const isMax = cfg.maxLevel !== null && lv >= cfg.maxLevel;
          const cost = getResTechCost(cfg.key, lv + 1);
          const canAfford = !isMax && state.kills >= cost;

          return (
            <button
              key={cfg.key}
              type="button"
              className={`df-card clickable ${canAfford ? 'affordable' : 'disabled'}`}
              onClick={() => engine.upgradeResTech(cfg.key)}
              style={{ textAlign: 'left', padding: '6px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <GameIcon name={cfg.iconKey} size={22} />
                <span className="badge-mini" style={{ background: '#1e293b', color: '#e2e8f0' }}>
                  {cfg.maxLevel ? `${lv}/${cfg.maxLevel}` : `Lv.${lv}`}
                </span>
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f8fafc' }}>{cfg.name}</div>
              <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: 1.2 }}>{cfg.effectText}</div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: isMax ? '#4ade80' : canAfford ? '#fca5a5' : '#64748b',
                  marginTop: 'auto',
                }}
              >
                {isMax ? '已满30%' : `${cost.toLocaleString('en-US')} 杀敌`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Passive Summary Strip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          background: 'rgba(15, 23, 42, 0.55)',
          border: '1px solid rgba(148, 163, 184, 0.16)',
          borderRadius: 8,
          padding: '4px 6px',
          fontSize: 10,
          color: '#cbd5e1',
        }}
      >
        <span>
          秒木 <b style={{ color: '#4ade80' }}>+{formatRate(derived.passiveWoodPerSec)}/s</b>
        </span>
        <span>
          金币收益 <b style={{ color: '#fde047' }}>+{Math.round(derived.goldBonusPct * 100)}%</b>
        </span>
        <span>
          杀敌效率 <b style={{ color: '#fca5a5' }}>+{Math.round(derived.killEfficiencyPct * 100)}%</b>
        </span>
      </div>

      {/* Module 6.2: 【高级商店】 (Gold + Pop) + ×1/×10 Toggle */}
      <div className="section-label">
        <span>【高级商店】消耗金币 + 人口</span>
        <span style={{ color: '#93c5fd' }}>可用人口: {state.pop}</span>
      </div>

      <div className="grid-3">
        <button
          type="button"
          className={`df-card clickable ${canBuyWoodShop ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyHighShop('wood')}
          style={{ textAlign: 'left', padding: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <GameIcon name="wood" size={20} />
            <span className="badge-mini" style={{ background: '#14532d', color: '#86efac' }}>
              Lv.{highShop.woodPerSecLv}
            </span>
          </div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#bbf7d0' }}>每秒木材 (Q)</div>
          <div style={{ fontSize: 9, color: '#94a3b8' }}>每秒木材 +0.2</div>
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>
            {formatExactCost(woodShopCost.gold)}金 + {woodShopCost.pop}人口
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${canBuyKillShop ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyHighShop('kill')}
          style={{ textAlign: 'left', padding: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <GameIcon name="kills" size={20} />
            <span className="badge-mini" style={{ background: '#7f1d1d', color: '#fecaca' }}>
              Lv.{highShop.killPerSecLv}
            </span>
          </div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fecaca' }}>每秒杀敌 (W)</div>
          <div style={{ fontSize: 9, color: '#94a3b8' }}>每秒杀敌 +0.1</div>
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>
            {formatExactCost(killShopCost.gold)}金 + {killShopCost.pop}人口
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${state.bulkMode === 10 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleBulkMode()}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '6px',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, color: '#fef08a' }}>
            ×{state.bulkMode}
          </div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f8fafc' }}>十连开关 (T)</div>
          <div style={{ fontSize: 9, color: '#94a3b8' }}>全局科技与进化批量购买</div>
        </button>
      </div>
    </div>
  );
};
