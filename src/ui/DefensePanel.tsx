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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* Upgradable Gold Mine */}
      <div className="df-card" style={{ borderColor: 'rgba(251, 191, 36, 0.45)', padding: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <GameIcon name="gold_mine" size={44} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#fef08a' }}>
                可升级金矿 · Lv.{mine.level}/5
              </span>
              <span className="badge-mini" style={{ background: '#422006', color: '#fde047' }}>
                偷金率 {curMine.label}
              </span>
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>
              无限血量常驻目标 · 当前单刀矿金 <b style={{ color: '#fde047' }}>{formatNumber(derived.goldStealMine)}</b>
            </div>
            <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>
              Lv.1(100%) → Lv.2(50万/110%) → Lv.3(200万/120%) → Lv.4(800万/130%) → Lv.5(3000万/150%)
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`df-btn ${canUpgradeMine ? 'df-btn-primary' : ''}`}
          disabled={!canUpgradeMine}
          onClick={() => engine.upgradeGoldMine()}
          style={{ marginTop: 6, width: '100%' }}
        >
          {nextMine
            ? `升级至 Lv.${nextMine.level} (${nextMine.label}) · 消耗 ${formatExactCost(nextMine.cost)} 金币`
            : '金矿已升至满级 Lv.5 (150%)'}
        </button>
      </div>

      {/* 2 Guard Arrow Towers */}
      <div className="section-label">
        <span>2 座固定防御箭塔（控场杀BOSS核心）</span>
        <span style={{ color: '#38bdf8' }}>双塔交替风暴锤眩晕</span>
      </div>

      <div className="grid-2">
        {towers.map((tower) => {
          const canFrost = !tower.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST;
          const canStorm = !tower.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST;
          return (
            <div key={tower.id} className="df-card" style={{ padding: '7px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <GameIcon name="arrow_tower" size={30} />
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f8fafc' }}>{tower.name}</div>
                  <div style={{ fontSize: 9.5, color: '#94a3b8' }}>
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
                style={{ width: '100%', padding: '5px 6px', fontSize: 10.5, marginBottom: 4 }}
              >
                <GameIcon name="frost" size={14} />
                {tower.hasFrostAura ? '减速光环 (-45%) 已习得' : '减速光环 · 200万金'}
              </button>

              <button
                type="button"
                className={`df-btn ${tower.hasStormBolt ? '' : canStorm ? 'df-btn-primary' : ''}`}
                disabled={tower.hasStormBolt || !canStorm}
                onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                style={{ width: '100%', padding: '5px 6px', fontSize: 10.5 }}
              >
                <GameIcon name="storm" size={14} />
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
            { name: '增幅科技', desc: '物法暴伤乘区', icon: 'judgement_cannon', tab: 'tech' as BottomTab, sub: 'amp' as TechSubTab },
            { name: '天书修士', desc: '水晶被动法术', icon: 'crystal', tab: 'tech' as BottomTab, sub: 'amp' as TechSubTab },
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
              padding: '6px 4px',
            }}
          >
            <GameIcon name={b.icon} size={22} />
            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fef08a' }}>{b.name}</div>
            <div style={{ fontSize: 8.5, color: '#cbd5e1' }}>{b.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
