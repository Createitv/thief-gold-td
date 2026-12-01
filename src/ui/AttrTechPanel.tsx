import React from 'react';
import {
  ATTACK_TECH_CONFIGS,
  MAX_ASPD_LV,
  MAX_MULTISHOT_LV,
  MAX_RANGE_LV,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber } from '../core/format';
import {
  getAttackSpeedCost,
  getAttackTechCost,
  getAttackTechCostPerAtk,
  getGrowthTechCost,
  getMultishotTechCost,
  getRangeTechCost,
} from '../core/formulas';
import type { GrowthStatKey } from '../core/types';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

const GROWTH_ITEMS: ReadonlyArray<{
  key: GrowthStatKey;
  name: string;
  sub: string;
  icon: string;
  color: string;
}> = [
  { key: 'secStr', name: '每秒力量', sub: '+2.5/秒', icon: 'ring_str', color: '#fde047' },
  { key: 'secAgi', name: '每秒敏捷', sub: '+2.5/秒', icon: 'ring_agi', color: '#fda4af' },
  { key: 'secInt', name: '每秒智力', sub: '+2.5/秒', icon: 'ring_int', color: '#7dd3fc' },
  { key: 'killStr', name: '杀敌力量', sub: '+2.55/杀', icon: 'orb_omni', color: '#fbbf24' },
  { key: 'killAgi', name: '杀敌敏捷', sub: '+2.55/杀', icon: 'crimson_gem', color: '#fb7185' },
  { key: 'killInt', name: '杀敌智力', sub: '+2.55/杀', icon: 'magic_blade', color: '#38bdf8' },
];

export const AttrTechPanel: React.FC<Props> = ({ engine }) => {
  const { state } = engine;
  const { attrTech } = state;

  // Compute lowest cost-per-ATK among the 4 tiers to highlight the optimal buy!
  const cpaList = ATTACK_TECH_CONFIGS.map((c) => ({
    tier: c.tier,
    cpa: getAttackTechCostPerAtk(c.tier, attrTech[c.stateKey] + 1),
  }));
  const bestTier = cpaList.reduce((best, cur) => (cur.cpa < best.cpa ? cur : best), cpaList[0]).tier;

  const aspdNext = attrTech.attackSpeed + 1;
  const aspdMax = attrTech.attackSpeed >= MAX_ASPD_LV;
  const aspdCost = getAttackSpeedCost(aspdNext);
  const aspdCliff = aspdNext >= 21 && !aspdMax;

  const rangeNext = attrTech.attackRange + 1;
  const rangeMax = attrTech.attackRange >= MAX_RANGE_LV;
  const rangeCost = getRangeTechCost(rangeNext);

  const multiNext = attrTech.multishot + 1;
  const multiMax = attrTech.multishot >= MAX_MULTISHOT_LV;
  const multiCost = getMultishotTechCost(multiNext);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {/* Row 1: 4-Tier White Attack Tech with Exact 4x Cliff at Lv.31+ & Live Cost/ATK Badge */}
      <div className="section-label" style={{ marginTop: 0 }}>
        <span>四档白字攻击（第31级起价格断崖 ×4）</span>
        <span style={{ color: '#4ade80' }}>绿标 = 当前最高性价比</span>
      </div>

      <div className="grid-4">
        {ATTACK_TECH_CONFIGS.map((cfg) => {
          const lv = attrTech[cfg.stateKey];
          const nextLv = lv + 1;
          const cost = getAttackTechCost(cfg.tier, nextLv);
          const cpa = getAttackTechCostPerAtk(cfg.tier, nextLv);
          const isCliff = nextLv >= cfg.cliffLevel;
          const isBest = cfg.tier === bestTier;
          const canAfford = state.gold >= cost;

          return (
            <button
              key={cfg.tier}
              type="button"
              className={`df-card clickable ${canAfford ? 'affordable' : 'disabled'} ${
                isCliff ? 'cliff-warn' : ''
              }`}
              onClick={() => engine.upgradeAttackTech(cfg.tier)}
              style={{ alignItems: 'center', textAlign: 'center', padding: '5px 3px' }}
            >
              <div style={{ position: 'relative' }}>
                <GameIcon name={cfg.iconKey} size={26} />
                <span
                  className="badge-mini"
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -12,
                    background: '#0f172a',
                    color: '#e2e8f0',
                    border: '1px solid #475569',
                  }}
                >
                  {lv}
                </span>
              </div>

              <div style={{ fontSize: 10, fontWeight: 800, color: '#f8fafc' }}>{cfg.name}</div>
              <div style={{ fontSize: 9, color: '#fde047', fontWeight: 700 }}>
                +{formatNumber(cfg.gain)}攻
              </div>

              {/* Live Cost-per-1-ATK hint badge! */}
              <span
                className="badge-mini"
                style={{
                  background: isCliff
                    ? 'rgba(185, 28, 28, 0.55)'
                    : isBest
                    ? 'rgba(21, 128, 61, 0.5)'
                    : 'rgba(30, 41, 59, 0.8)',
                  color: isCliff ? '#fecaca' : isBest ? '#86efac' : '#94a3b8',
                }}
              >
                {isCliff ? '×4断崖' : `${Math.round(cpa)}金/攻`}
              </span>

              <div
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: canAfford ? '#fef08a' : '#f87171',
                  marginTop: 1,
                }}
              >
                {formatExactCost(cost)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 2: Attack Speed (Lv.21 800w Cliff!), Range (max 40), Multishot (max 10) */}
      <div className="section-label">
        <span>核心战斗科技（攻速Lv.21起断崖 800万/级）</span>
      </div>

      <div className="grid-3">
        {/* Attack Speed */}
        <button
          type="button"
          className={`df-card clickable ${
            !aspdMax && state.gold >= aspdCost ? 'affordable' : 'disabled'
          } ${aspdCliff ? 'cliff-warn' : ''}`}
          onClick={() => engine.upgradeCombatUtility('attackSpeed')}
          style={{ textAlign: 'left', padding: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <GameIcon name="gloves" size={22} />
            <span className="badge-mini" style={{ background: '#1e293b', color: '#fde047' }}>
              {attrTech.attackSpeed}/{MAX_ASPD_LV}
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc' }}>攻速科技 (A)</div>
          <div style={{ fontSize: 9.5, color: '#94a3b8' }}>每级 +10% 攻速</div>
          {aspdCliff && (
            <span className="badge-mini" style={{ background: 'rgba(185,28,28,0.55)', color: '#fecaca', width: 'fit-content' }}>
              Lv.21 800万断崖!
            </span>
          )}
          <div style={{ fontSize: 10.5, fontWeight: 800, color: aspdMax ? '#4ade80' : '#fef08a' }}>
            {aspdMax ? '已满级' : `${formatExactCost(aspdCost)} 金`}
          </div>
        </button>

        {/* Attack Range */}
        <button
          type="button"
          className={`df-card clickable ${
            !rangeMax && state.gold >= rangeCost ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.upgradeCombatUtility('attackRange')}
          style={{ textAlign: 'left', padding: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <GameIcon name="bow" size={22} />
            <span className="badge-mini" style={{ background: '#1e293b', color: '#6ee7b7' }}>
              {attrTech.attackRange}/{MAX_RANGE_LV}
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc' }}>攻击距离</div>
          <div style={{ fontSize: 9.5, color: '#94a3b8' }}>每级 +50 射程</div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: rangeMax ? '#4ade80' : '#fef08a' }}>
            {rangeMax ? '已满级' : `${formatExactCost(rangeCost)} 金`}
          </div>
        </button>

        {/* Multishot */}
        <button
          type="button"
          className={`df-card clickable ${
            !multiMax && state.gold >= multiCost ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.upgradeCombatUtility('multishot')}
          style={{ textAlign: 'left', padding: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <GameIcon name="claws" size={22} />
            <span className="badge-mini" style={{ background: '#1e293b', color: '#fda4af' }}>
              {attrTech.multishot}/{MAX_MULTISHOT_LV}
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc' }}>多重攻击</div>
          <div style={{ fontSize: 9.5, color: '#94a3b8' }}>每级 +1 偷金目标</div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: multiMax ? '#4ade80' : '#fef08a' }}>
            {multiMax ? '已满级' : `${formatExactCost(multiCost)} 金`}
          </div>
        </button>
      </div>

      {/* Row 3: 6 Growth Stats (Per-Sec & Per-Kill STR / AGI / INT) */}
      <div className="section-label">
        <span>三维成长科技（400万起 · 30级约1亿停手）</span>
      </div>
      <div className="grid-3">
        {GROWTH_ITEMS.map((item) => {
          const lv = attrTech[item.key];
          const cost = getGrowthTechCost(lv + 1);
          const canAfford = state.gold >= cost;
          return (
            <button
              key={item.key}
              type="button"
              className={`df-card clickable ${canAfford ? 'affordable' : 'disabled'}`}
              onClick={() => engine.upgradeGrowthStat(item.key)}
              style={{ textAlign: 'left', padding: '5px 6px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <GameIcon name={item.icon} size={18} />
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: item.color }}>{item.name}</span>
                </div>
                <span style={{ fontSize: 9.5, color: '#cbd5e1', fontWeight: 700 }}>Lv.{lv}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 9, color: '#94a3b8' }}>{item.sub}</span>
                <span style={{ fontSize: 10, fontWeight: 800, color: canAfford ? '#fef08a' : '#f87171' }}>
                  {formatExactCost(cost)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
