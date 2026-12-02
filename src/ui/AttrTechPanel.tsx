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
    <div className="panel-stack">
      {/* Row 1: 4-Tier White Attack Tech with Exact 4x Cliff at Lv.31+ & Live Cost/ATK Badge */}
      <div className="section-label">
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
              style={{ alignItems: 'center', textAlign: 'center' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%' }}>
                <GameIcon name={cfg.iconKey} size="var(--icon-lg)" />
                <span
                  className="badge-mini"
                  style={{
                    background: '#0f172a',
                    color: '#ffffff',
                    border: '1px solid #64748b',
                  }}
                >
                  Lv.{lv}
                </span>
              </div>

              <div className="card-title">{cfg.name}</div>
              <div style={{ fontSize: 'var(--fs-md)', color: '#fde047', fontWeight: 800 }}>
                +{formatNumber(cfg.gain)}攻
              </div>

              <span
                className="badge-mini"
                style={{
                  background: isCliff
                    ? 'rgba(185, 28, 28, 0.72)'
                    : isBest
                    ? 'rgba(21, 128, 61, 0.68)'
                    : 'rgba(30, 41, 59, 0.9)',
                  color: isCliff ? '#fecaca' : isBest ? '#86efac' : '#cbd5e1',
                }}
              >
                {isCliff ? '×4断崖' : `${Math.round(cpa)}金/攻`}
              </span>

              <span
                className={`cost-pill ${canAfford ? '' : 'insufficient'}`}
                style={{ marginTop: 'auto' }}
              >
                {formatExactCost(cost)}
              </span>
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
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <GameIcon name="gloves" size="var(--icon-md)" />
            <span className="badge-mini" style={{ background: '#1e293b', color: '#fde047' }}>
              {attrTech.attackSpeed}/{MAX_ASPD_LV}
            </span>
          </div>
          <div className="card-title">攻速科技 (A)</div>
          <div className="card-desc">每级 +10% 攻击速度</div>
          {aspdCliff && (
            <span className="badge-mini" style={{ background: 'rgba(185,28,28,0.72)', color: '#fecaca', width: 'fit-content' }}>
              Lv.21 800万断崖!
            </span>
          )}
          <span
            className={`cost-pill ${aspdMax ? 'maxed' : state.gold >= aspdCost ? '' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {aspdMax ? '已满级' : `${formatExactCost(aspdCost)} 金`}
          </span>
        </button>

        {/* Attack Range */}
        <button
          type="button"
          className={`df-card clickable ${
            !rangeMax && state.gold >= rangeCost ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.upgradeCombatUtility('attackRange')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <GameIcon name="bow" size="var(--icon-md)" />
            <span className="badge-mini" style={{ background: '#1e293b', color: '#6ee7b7' }}>
              {attrTech.attackRange}/{MAX_RANGE_LV}
            </span>
          </div>
          <div className="card-title">攻击距离</div>
          <div className="card-desc">每级 +35 攻击射程</div>
          <span
            className={`cost-pill ${rangeMax ? 'maxed' : state.gold >= rangeCost ? '' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {rangeMax ? '已满级' : `${formatExactCost(rangeCost)} 金`}
          </span>
        </button>

        {/* Multishot */}
        <button
          type="button"
          className={`df-card clickable ${
            !multiMax && state.gold >= multiCost ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.upgradeCombatUtility('multishot')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <GameIcon name="claws" size="var(--icon-md)" />
            <span className="badge-mini" style={{ background: '#1e293b', color: '#fda4af' }}>
              {attrTech.multishot}/{MAX_MULTISHOT_LV}
            </span>
          </div>
          <div className="card-title">多重攻击</div>
          <div className="card-desc">每级 +1 偷金目标</div>
          <span
            className={`cost-pill ${multiMax ? 'maxed' : state.gold >= multiCost ? '' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {multiMax ? '已满级' : `${formatExactCost(multiCost)} 金`}
          </span>
        </button>
      </div>

      {/* Row 3: 6 Growth Stats (Per-Sec & Per-Kill STR / AGI / INT) */}
      <div className="section-label">
        <span>三维成长科技（8万平滑起步 · 解锁无视护甲敏捷/智力波！）</span>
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
              style={{ textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <GameIcon name={item.icon} size="var(--icon-md)" />
                  <span className="card-title" style={{ color: item.color }}>{item.name}</span>
                </div>
                <span className="badge-mini" style={{ background: '#1e293b', color: '#f1f5f9' }}>
                  Lv.{lv}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 'auto' }}>
                <span className="card-desc">{item.sub}</span>
                <span className={`cost-pill ${canAfford ? '' : 'insufficient'}`}>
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
