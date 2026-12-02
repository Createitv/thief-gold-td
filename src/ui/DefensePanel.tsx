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
import {
  getGateAegisAppearance,
  getMineAppearance,
  getNextTowerAppearance,
  getTowerAppearance,
} from '../core/towerAppearance';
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
  const mineApp = getMineAppearance(mine.level);
  const nextMineApp = nextMine ? getMineAppearance(nextMine.level) : null;

  const aegisReady = gateAegis.cooldown <= 0;
  const nextAegisCost =
    gateAegis.level < MAX_GATE_AEGIS_LV ? GATE_AEGIS_UPGRADE_COSTS[gateAegis.level] : null;
  const canUpgradeAegis = nextAegisCost !== null && state.gold >= nextAegisCost;
  const aegisStun = (1.5 + (gateAegis.level - 1) * 0.3).toFixed(1);
  const gateApp = getGateAegisAppearance(gateAegis.level);
  const nextGateApp =
    gateAegis.level < MAX_GATE_AEGIS_LV ? getGateAegisAppearance(gateAegis.level + 1) : null;

  return (
    <div className="panel-stack">
      {/* 🏰 Gate Aegis (基地守门圣盾 · Lv.1..5 外观进化) */}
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
            🏰 Lv.{gateAegis.level}/{MAX_GATE_AEGIS_LV} {gateApp.stageName}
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
          <b style={{ color: '#7dd3fc' }}>{aegisStun}s</b> + 2.5× 破盾圣光伤害！
          {nextGateApp && (
            <span style={{ color: '#fde68a', marginLeft: 6 }}>
              · 下一级外观：<b>Lv.{nextGateApp.level} {nextGateApp.stageName}</b>
            </span>
          )}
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

      {/* 2 Guard Towers with 3 Tactical Specializations & Lv.1..10 Visual Evolution */}
      <div className="section-label">
        <span>2 座战术神塔 · 10级三阶外观蜕变</span>
        <span style={{ color: '#fde047' }}>Lv.1-3哨塔 → Lv.4-6宗师 → Lv.7-10神塔</span>
      </div>

      <div className="grid-2">
        {towers.map((tower) => {
          const curSpec =
            TOWER_SPEC_CONFIGS.find((s) => s.id === tower.spec) ?? TOWER_SPEC_CONFIGS[0];
          const app = getTowerAppearance(tower.spec, tower.level);
          const nextApp = getNextTowerAppearance(tower.spec, tower.level);
          const nextLvCost = tower.level < MAX_TOWER_LV ? TOWER_UPGRADE_COSTS[tower.level] : null;
          const canLvUp = nextLvCost !== null && state.gold >= nextLvCost;
          const canFrost = !tower.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST;
          const canStorm = !tower.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST;
          const isTierBreakNext = nextApp !== null && nextApp.tier > app.tier;

          const tierBadgeStyle: React.CSSProperties =
            app.tier === 3
              ? { background: 'rgba(133, 77, 14, 0.72)', color: '#fef08a', border: '1px solid #facc15' }
              : app.tier === 2
              ? { background: 'rgba(12, 74, 110, 0.65)', color: '#bae6fd', border: '1px solid #38bdf8' }
              : { background: 'rgba(30, 41, 59, 0.85)', color: '#cbd5e1', border: '1px solid #64748b' };

          return (
            <div
              key={tower.id}
              className="df-card"
              style={{
                borderColor: app.tier === 3 ? '#facc15cc' : `${curSpec.borderColor}99`,
                background:
                  app.tier === 3
                    ? 'linear-gradient(155deg, rgba(66, 32, 6, 0.42) 0%, rgba(16, 15, 30, 0.96) 100%)'
                    : undefined,
              }}
            >
              {/* Live Illustrated Tower Portrait + Stage Nameplate */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 10,
                    border: `2px solid ${app.tier === 3 ? '#facc15' : app.primaryColor}`,
                    background: 'radial-gradient(circle at 50% 45%, rgba(45, 52, 82, 0.92), rgba(10, 12, 22, 0.96))',
                    boxShadow: `0 0 ${app.tier >= 3 ? 14 : 8}px ${app.glowColor}55`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      filter:
                        app.hueDeg !== 0 || app.saturatePct !== 100
                          ? `hue-rotate(${app.hueDeg}deg) saturate(${app.saturatePct}%) brightness(${app.brightnessPct}%)`
                          : undefined,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <GameIcon name={app.spriteKey} size={54} />
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <span className="card-title" style={{ color: app.tier === 3 ? '#fef08a' : curSpec.color }}>
                      {tower.name} · {app.stageName}
                    </span>
                    <span className="badge-mini" style={tierBadgeStyle}>
                      {app.tierLabel}
                    </span>
                  </div>
                  <div className="card-sub" style={{ marginTop: 2 }}>
                    Lv.{tower.level}/{MAX_TOWER_LV} · 射程 {Math.min(240, tower.range + (tower.level - 1) * 4)} · 底座{app.orbitCount}浮星
                  </div>
                  {nextApp ? (
                    <div
                      style={{
                        fontSize: 'var(--fs-xs)',
                        color: isTierBreakNext ? '#fef08a' : '#93c5fd',
                        fontWeight: isTierBreakNext ? 800 : 600,
                        marginTop: 2,
                      }}
                    >
                      {isTierBreakNext
                        ? `✨ 下一级蜕变：Lv.${nextApp.level} ${nextApp.stageName}（${nextApp.tierLabel}新模型!）`
                        : `下一级外观：Lv.${nextApp.level} ${nextApp.stageName}`}
                    </div>
                  ) : (
                    <div style={{ fontSize: 'var(--fs-xs)', color: '#fef08a', fontWeight: 800, marginTop: 2 }}>
                      👑 已觉醒终极满阶神塔外观！
                    </div>
                  )}
                </div>
              </div>

              <div className="card-desc" style={{ color: '#e2e8f0', minHeight: 30 }}>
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

              {/* Tower Power & Appearance Upgrade Lv.1 -> Lv.10 */}
              <button
                type="button"
                className={`df-btn ${canLvUp ? 'df-btn-primary' : ''}`}
                disabled={!canLvUp}
                onClick={() => engine.upgradeTowerLevel(tower.id)}
                style={{
                  width: '100%',
                  borderColor: isTierBreakNext && canLvUp ? '#fef08a' : undefined,
                }}
              >
                {nextLvCost !== null
                  ? isTierBreakNext
                    ? `✨ 突破${nextApp?.tierLabel} Lv.${tower.level + 1} · ${formatExactCost(nextLvCost)}`
                    : `⬆ 强化塔身 Lv.${tower.level + 1} (+35%伤/+8%速) · ${formatExactCost(nextLvCost)}`
                  : '👑 塔身已满级 Lv.10'}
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
                  {tower.hasFrostAura ? '❄减速环已激活' : '❄减速环·200万'}
                </button>
                <button
                  type="button"
                  className={`df-btn ${tower.hasStormBolt ? '' : canStorm ? 'df-btn-primary' : ''}`}
                  disabled={tower.hasStormBolt || !canStorm}
                  onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                  style={{ fontSize: 'var(--fs-xs)', padding: '5px 6px' }}
                >
                  {tower.hasStormBolt ? '⚡风暴锤已环绕' : '⚡风暴锤·200万'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upgradable Gold Mine (Lv.1..5 Visual Evolution) */}
      <div className="df-card" style={{ borderColor: 'rgba(250, 204, 21, 0.55)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 10,
              border: `2px solid ${mine.level >= 4 ? '#fef08a' : '#eab308'}`,
              background: 'radial-gradient(circle, rgba(120, 53, 15, 0.5), rgba(14, 12, 22, 0.95))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <GameIcon name="gold_mine" size={48} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: '#fef08a' }}>
                ⛏ Lv.{mine.level}/5 {mineApp.stageName}
              </span>
              <span className="badge-mini" style={{ background: '#422006', color: '#fde047', border: '1px solid #eab308' }}>
                偷金率 {curMine.label}
              </span>
            </div>
            <div className="card-desc" style={{ marginTop: 3 }}>
              单刀矿金 <b style={{ color: '#fde047' }}>{formatNumber(derived.goldStealMine)}</b> · 兼产灵木{' '}
              <b style={{ color: '#4ade80' }}>+{formatNumber(derived.mineWoodPerSec)}/秒</b>（打矿金木双偷！）
              {nextMineApp && (
                <span style={{ color: '#93c5fd', marginLeft: 6 }}>
                  · 下一级外观：<b>Lv.{nextMineApp.level} {nextMineApp.stageName}</b>
                </span>
              )}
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
            ? `⬆ 升级至 Lv.${nextMine.level} ${nextMineApp?.stageName ?? ''} (${nextMine.label}) · ${formatExactCost(nextMine.cost)}`
            : '👑 金矿已满级 Lv.5 黄金圣域宝库 (150%)'}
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
