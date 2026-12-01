import React from 'react';
import {
  GATE_AEGIS_UPGRADE_COSTS,
  GOLD_MINE_LEVELS,
  MAX_GATE_AEGIS_LV,
  MAX_TOWER_LV,
  TOWER_FROST_AURA_COST,
  TOWER_SPEC_CONFIGS,
  TOWER_STORM_BOLT_COST,
  TOWER_UPGRADE_COSTS,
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
  const { mine, towers, gateAegis } = state;

  const curMine = GOLD_MINE_LEVELS[mine.level - 1];
  const nextMine = mine.level < GOLD_MINE_LEVELS.length ? GOLD_MINE_LEVELS[mine.level] : null;
  const canUpgradeMine = nextMine !== null && state.gold >= nextMine.cost;

  const aegisReady = gateAegis.cooldown <= 0;
  const nextAegisCost =
    gateAegis.level < MAX_GATE_AEGIS_LV ? GATE_AEGIS_UPGRADE_COSTS[gateAegis.level] : null;
  const canUpgradeAegis = nextAegisCost !== null && state.gold >= nextAegisCost;
  const aegisStun = (1.5 + (gateAegis.level - 1) * 0.3).toFixed(1);

  return (
    <div className="panel-stack">
      {/* 🏰 Gate Aegis (基地守门圣盾) — Last-Second Clutch Base Defense! */}
      <div
        className="df-card"
        style={{
          borderColor: state.gateDangerActive
            ? '#ef4444'
            : aegisReady
            ? 'rgba(250, 204, 21, 0.78)'
            : 'rgba(56, 189, 248, 0.5)',
          background: state.gateDangerActive
            ? 'linear-gradient(135deg, rgba(127, 29, 29, 0.55) 0%, rgba(20, 15, 34, 0.96) 100%)'
            : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: '#fef08a' }}>
            🏰 基地守门圣盾 · Lv.{gateAegis.level}/{MAX_GATE_AEGIS_LV}
          </span>
          <span
            className="badge-mini"
            style={{
              background: aegisReady ? '#14532d' : '#1e293b',
              color: aegisReady ? '#86efac' : '#7dd3fc',
              border: `1px solid ${aegisReady ? '#4ade80' : '#38bdf8'}`,
            }}
          >
            {aegisReady ? '⚡ 圣盾就绪' : `充能中 ${Math.ceil(gateAegis.cooldown)}s / ${gateAegis.maxCooldown}s`}
          </span>
        </div>

        <div className="card-desc">
          将大门前敌军<b style={{ color: '#fef08a' }}>击退回推 15% 路程</b>并眩晕{' '}
          <b style={{ color: '#7dd3fc' }}>{aegisStun}s</b> + 2.5× 破盾圣光伤害！（也可直接点击画布【基地大门】释放）
        </div>

        <div className="grid-3" style={{ marginTop: 4 }}>
          <button
            type="button"
            className={`df-btn ${aegisReady ? 'df-btn-primary' : ''}`}
            disabled={!aegisReady}
            onClick={() => engine.castGateAegis(false)}
          >
            {aegisReady ? '🏰 立即击退救场' : `冷却 ${Math.ceil(gateAegis.cooldown)}s`}
          </button>

          <button
            type="button"
            className={`df-btn ${gateAegis.autoTrigger ? 'df-btn-frost' : ''}`}
            onClick={() => engine.toggleGateAegisAuto()}
          >
            {gateAegis.autoTrigger ? '✓ 防漏自动救场' : '手动触发模式'}
          </button>

          <button
            type="button"
            className={`df-btn ${canUpgradeAegis ? 'df-btn-primary' : ''}`}
            disabled={!canUpgradeAegis}
            onClick={() => engine.upgradeGateAegis()}
          >
            {nextAegisCost !== null
              ? `升级Lv.${gateAegis.level + 1} · ${formatExactCost(nextAegisCost)}`
              : '已满级 Lv.5'}
          </button>
        </div>
      </div>

      {/* 2 Guard Towers with 3 Tactical Specializations */}
      <div className="section-label">
        <span>2 座战术防御塔 · 3 大专精随时免费切换</span>
        <span style={{ color: '#7dd3fc' }}>❄️减速 / 💥3×破盾碎甲 / ⚡5链闪电</span>
      </div>

      <div className="grid-2">
        {towers.map((tower) => {
          const curSpec =
            TOWER_SPEC_CONFIGS.find((s) => s.id === tower.spec) ?? TOWER_SPEC_CONFIGS[0];
          const nextLvCost = tower.level < MAX_TOWER_LV ? TOWER_UPGRADE_COSTS[tower.level] : null;
          const canLvUp = nextLvCost !== null && state.gold >= nextLvCost;
          const canFrost = !tower.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST;
          const canStorm = !tower.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST;

          return (
            <div
              key={tower.id}
              className="df-card"
              style={{ borderColor: `${curSpec.borderColor}88` }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 'calc(22px * var(--ui-scale))' }}>{curSpec.emoji}</span>
                  <div>
                    <div className="card-title" style={{ color: curSpec.color }}>
                      {tower.name} · {curSpec.shortName}
                    </div>
                    <div className="card-sub">
                      等级 Lv.{tower.level}/{MAX_TOWER_LV} · 射程 {tower.range + (tower.level - 1) * 10}
                    </div>
                  </div>
                </div>
              </div>

              <div className="card-desc" style={{ color: '#e2e8f0', minHeight: 34 }}>
                {curSpec.desc}
              </div>

              {/* 3-Branch Tactical Specialization Selector */}
              <div className="grid-3">
                {TOWER_SPEC_CONFIGS.map((sp) => {
                  const active = tower.spec === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      className={`df-btn ${active ? 'df-btn-primary' : ''}`}
                      style={{
                        padding: '5px 4px',
                        fontSize: 'var(--fs-xs)',
                        borderColor: active ? sp.color : 'rgba(148,163,184,0.35)',
                        background: active ? `${sp.borderColor}44` : undefined,
                        color: active ? '#ffffff' : '#cbd5e1',
                      }}
                      onClick={() => engine.setTowerSpec(tower.id, sp.id)}
                    >
                      {sp.emoji} {sp.shortName}
                    </button>
                  );
                })}
              </div>

              {/* Tower Power Upgrade Lv.1 -> Lv.10 */}
              <button
                type="button"
                className={`df-btn ${canLvUp ? 'df-btn-primary' : ''}`}
                disabled={!canLvUp}
                onClick={() => engine.upgradeTowerLevel(tower.id)}
                style={{ width: '100%' }}
              >
                {nextLvCost !== null
                  ? `⬆ 强化塔身 Lv.${tower.level + 1} (+35%伤/+8%速) · ${formatExactCost(nextLvCost)}`
                  : '塔身已满级 Lv.10'}
              </button>

              {/* Classic Late-Game Master Skills */}
              <div className="grid-2">
                <button
                  type="button"
                  className={`df-btn ${tower.hasFrostAura ? '' : canFrost ? 'df-btn-frost' : ''}`}
                  disabled={tower.hasFrostAura || !canFrost}
                  onClick={() => engine.buyTowerSkill(tower.id, 'frost')}
                  style={{ fontSize: 'var(--fs-xs)', padding: '5px 6px' }}
                >
                  {tower.hasFrostAura ? '❄光环已习得' : '❄减速环·200万'}
                </button>
                <button
                  type="button"
                  className={`df-btn ${tower.hasStormBolt ? '' : canStorm ? 'df-btn-primary' : ''}`}
                  disabled={tower.hasStormBolt || !canStorm}
                  onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                  style={{ fontSize: 'var(--fs-xs)', padding: '5px 6px' }}
                >
                  {tower.hasStormBolt ? '⚡风暴锤已得' : '⚡风暴锤·200万'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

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
            ? `升级金矿至 Lv.${nextMine.level} (${nextMine.label}) · 消耗 ${formatExactCost(nextMine.cost)} 金币`
            : '金矿已升至满级 Lv.5 (150%)'}
        </button>
      </div>

      {/* Quick-Jump Shortcuts to Core Base Buildings */}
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
            <GameIcon name={b.icon} size="var(--icon-md)" />
            <div className="card-title" style={{ color: '#fef08a' }}>{b.name}</div>
            <div className="card-sub">{b.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
