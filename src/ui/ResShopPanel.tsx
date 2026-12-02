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
    <div className="panel-stack bento-tight">
      {/* Module 6.1: 【资源科技】 3x2 Grid (purely spends kills) */}
      <div className="section-label bento-label">
        <span>【资源科技】纯消耗杀敌数 (6项核心经济/双暴)</span>
        <span style={{ color: '#fca5a5', fontSize: 'var(--fs-xs)' }}>
          当前杀敌 {Math.floor(state.kills).toLocaleString('en-US')}
        </span>
      </div>

      <div className="grid-3-always" style={{ gap: 6 }}>
        {RES_TECH_CONFIGS.map((cfg) => {
          const lv = resTech[cfg.key];
          const isMax = cfg.maxLevel !== null && lv >= cfg.maxLevel;
          const cost = getResTechCost(cfg.key, lv + 1);
          const canAfford = !isMax && state.kills >= cost;

          return (
            <button
              key={cfg.key}
              type="button"
              className={`df-card clickable bento-card-compact ${canAfford ? 'affordable' : 'disabled'}`}
              onClick={() => engine.upgradeResTech(cfg.key)}
              style={{ textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <GameIcon name={cfg.iconKey} size="20px" />
                  <span className="card-title" style={{ fontSize: 'var(--fs-sm)' }}>{cfg.name}</span>
                </div>
                <span className="badge-mini" style={{ background: '#1e293b', color: '#f1f5f9' }}>
                  {cfg.maxLevel ? `${lv}/${cfg.maxLevel}` : `Lv.${lv}`}
                </span>
              </div>
              <div className="card-sub" style={{ color: '#e2e8f0' }}>{cfg.effectText}</div>
              <span
                className={`cost-pill bento-pill-xs ${isMax ? 'maxed' : canAfford ? 'kill' : 'insufficient'}`}
                style={{ width: 'fit-content', marginTop: 'auto' }}
              >
                {isMax ? '已满30%' : `${cost.toLocaleString('en-US')} 杀敌`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Live Passive Summary Strip */}
      <div
        className="df-card bento-card-compact"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          alignItems: 'center',
          background: 'rgba(20, 26, 48, 0.78)',
          fontSize: 'var(--fs-xs)',
          color: '#e2e8f0',
          padding: '6px 10px',
        }}
      >
        <span>秒木 <b style={{ color: '#4ade80' }}>+{formatRate(derived.passiveWoodPerSec)}/s</b></span>
        <span>金币收益 <b style={{ color: '#fde047' }}>+{Math.round(derived.goldBonusPct * 100)}%</b></span>
        <span>杀敌效率 <b style={{ color: '#fca5a5' }}>+{Math.round(derived.killEfficiencyPct * 100)}%</b></span>
        <span>可用人口 <b style={{ color: '#93c5fd' }}>{state.pop}/{state.maxPop}</b></span>
      </div>

      {/* Module 6.2: 【高级商店】 2x1 Row (Gold + Pop) */}
      <div className="section-label bento-label">
        <span>【高级商店】消耗金币 + 人口（随波次与木%暴涨）</span>
        <span style={{ color: '#93c5fd', fontSize: 'var(--fs-xs)' }}>可用人口: {state.pop}</span>
      </div>

      <div className="grid-2" style={{ gap: 8 }}>
        <button
          type="button"
          className={`df-card clickable bento-card-compact ${canBuyWoodShop ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyHighShop('wood')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <GameIcon name="wood" size="22px" />
              <span className="card-title" style={{ color: '#bbf7d0' }}>人口研秒木 (Q)</span>
            </div>
            <span className="badge-mini" style={{ background: '#14532d', color: '#86efac' }}>
              Lv.{highShop.woodPerSecLv}
            </span>
          </div>
          <div className="card-sub" style={{ color: '#d1fae5' }}>每1人口秒木 +5起（随波次与灵木%暴涨）</div>
          <span
            className={`cost-pill bento-pill-sm ${canBuyWoodShop ? 'wood' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {formatExactCost(woodShopCost.gold)}金 + {woodShopCost.pop}人口
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable bento-card-compact ${canBuyKillShop ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyHighShop('kill')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <GameIcon name="kills" size="22px" />
              <span className="card-title" style={{ color: '#fecaca' }}>人口研秒杀敌 (W)</span>
            </div>
            <span className="badge-mini" style={{ background: '#7f1d1d', color: '#fecaca' }}>
              Lv.{highShop.killPerSecLv}
            </span>
          </div>
          <div className="card-sub" style={{ color: '#fee2e2' }}>每级每秒稳定自动 +0.1 杀敌数</div>
          <span
            className={`cost-pill bento-pill-sm ${canBuyKillShop ? 'kill' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {formatExactCost(killShopCost.gold)}金 + {killShopCost.pop}人口
          </span>
        </button>
      </div>
    </div>
  );
};
