import React from 'react';
import {
  GOLD_MINE_LEVELS,
  TOWER_FROST_AURA_COST,
  TOWER_STORM_BOLT_COST,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber } from '../core/format';
import type { BottomTab } from '../core/types';
import { GameIcon } from './GameIcon';
import type { TechSubTab } from './TechHubPanel';

interface Props {
  engine: GameEngine;
  onQuickJump?: (tab: BottomTab, techSub?: TechSubTab) => void;
}

export const DefensePanel: React.FC<Props> = ({ engine, onQuickJump }) => {
  const { state, derived } = engine;
  const { mine, towers } = state;

  const curMine = GOLD_MINE_LEVELS[mine.level - 1];
  const nextMine = mine.level < GOLD_MINE_LEVELS.length ? GOLD_MINE_LEVELS[mine.level] : null;
  const canUpgradeMine = nextMine !== null && state.gold >= nextMine.cost;

  return (
    <div className="panel-stack">
      {/* Upgradable Gold Mine */}
      <div className="df-card" style={{ borderColor: 'rgba(250, 204, 21, 0.55)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <GameIcon name="gold_mine" size="var(--icon-xl)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: '#fef08a' }}>
                可升级金矿 · Lv.{mine.level}/5
              </span>
              <span className="badge-mini" style={{ background: '#422006', color: '#fde047', border: '1px solid #eab308' }}>
                偷金率 {curMine.label}
              </span>
            </div>
            <div className="card-desc" style={{ marginTop: 3 }}>
              无限血量常驻目标 · 当前单刀矿金 <b style={{ color: '#fde047' }}>{formatNumber(derived.goldStealMine)}</b>
            </div>
            <div className="card-sub" style={{ marginTop: 2 }}>
              Lv.1(100%) → Lv.2(50万/110%) → Lv.3(200万/120%) → Lv.4(800万/130%) → Lv.5(3000万/150%)
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`df-btn ${canUpgradeMine ? 'df-btn-primary' : ''}`}
          disabled={!canUpgradeMine}
          onClick={() => engine.upgradeGoldMine()}
          style={{ marginTop: 4, width: '100%' }}
        >
          {nextMine
            ? `升级至 Lv.${nextMine.level} (${nextMine.label}) · 消耗 ${formatExactCost(nextMine.cost)} 金币`
            : '金矿已升至满级 Lv.5 (150%)'}
        </button>
      </div>

      {/* 2 Guard Arrow Towers */}
      <div className="section-label">
        <span>2 座固定防御箭塔（控场杀BOSS核心）</span>
        <span style={{ color: '#7dd3fc' }}>双塔交替风暴锤眩晕</span>
      </div>

      <div className="grid-2">
        {towers.map((tower) => {
          const canFrost = !tower.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST;
          const canStorm = !tower.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST;
          return (
            <div key={tower.id} className="df-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 4 }}>
                <GameIcon name="arrow_tower" size="var(--icon-lg)" />
                <div>
                  <div className="card-title">{tower.name}</div>
                  <div className="card-sub">
                    {tower.hasFrostAura ? '❄减速' : '未减速'} ·{' '}
                    {tower.hasStormBolt ? '⚡风暴锤' : '未眩晕'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={`df-btn ${tower.hasFrostAura ? '' : canFrost ? 'df-btn-frost' : ''}`}
                disabled={tower.hasFrostAura || !canFrost}
                onClick={() => engine.buyTowerSkill(tower.id, 'frost')}
                style={{ width: '100%' }}
              >
                <GameIcon name="frost" size="var(--icon-xs)" />
                {tower.hasFrostAura ? '减速光环 (-45%) 已习得' : '减速光环 · 200万金'}
              </button>

              <button
                type="button"
                className={`df-btn ${tower.hasStormBolt ? '' : canStorm ? 'df-btn-primary' : ''}`}
                disabled={tower.hasStormBolt || !canStorm}
                onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                style={{ width: '100%' }}
              >
                <GameIcon name="storm" size="var(--icon-xs)" />
                {tower.hasStormBolt ? '风暴之锤 (2.5s晕) 已习得' : '风暴之锤 · 200万金'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Quick-Jump Shortcuts to Core Base Buildings */}
      <div className="section-label">
        <span>基地进阶建筑快捷入口</span>
        <span style={{ color: '#fde047' }}>点击直达面板</span>
      </div>
      <div className="grid-3">
        {(
          [
            { name: '增幅科技', desc: '物法暴伤乘区', icon: 'judgement_cannon', tab: 'tianshu' as BottomTab, sub: undefined },
            { name: '天书修士', desc: '水晶被动法术', icon: 'crystal', tab: 'tianshu' as BottomTab, sub: undefined },
            { name: '装备商店', desc: '11阶点圣吞噬', icon: 'orb_temper', tab: 'equip' as BottomTab, sub: undefined },
          ] as const
        ).map((b) => (
          <button
            key={b.name}
            type="button"
            className="df-card clickable affordable"
            onClick={() => onQuickJump?.(b.tab, b.sub)}
            style={{
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <GameIcon name={b.icon} size="var(--icon-lg)" />
            <div className="card-title" style={{ color: '#fef08a' }}>{b.name}</div>
            <div className="card-desc">{b.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
