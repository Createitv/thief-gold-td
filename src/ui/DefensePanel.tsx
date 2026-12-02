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
    <div className="panel-stack bento-tight">
      {/* Header Row */}
      <div className="section-label bento-label">
        <span>🏰 2×2 城防指挥矩阵 · 10级三阶神塔外观蜕变</span>
        <span style={{ color: '#fde047', fontSize: 'var(--fs-xs)' }}>Lv.1-3哨塔 → Lv.4-6宗师 → Lv.7-10神塔</span>
      </div>

      {/* TOP ROW (2 Columns): North Wing Tower | South Wing Tower */}
      <div className="grid-2" style={{ gap: 8 }}>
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
              className="df-card bento-card-compact"
              style={{
                borderColor: app.tier === 3 ? '#facc15cc' : `${curSpec.borderColor}99`,
                background:
                  app.tier === 3
                    ? 'linear-gradient(155deg, rgba(66, 32, 6, 0.42) 0%, rgba(16, 15, 30, 0.96) 100%)'
                    : undefined,
              }}
            >
              {/* Live Evolved Tower Sprite + Stage Nameplate */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 9,
                    border: `2px solid ${app.tier === 3 ? '#facc15' : app.primaryColor}`,
                    background: 'radial-gradient(circle at 50% 45%, rgba(45, 52, 82, 0.92), rgba(10, 12, 22, 0.96))',
                    boxShadow: `0 0 ${app.tier >= 3 ? 12 : 7}px ${app.glowColor}55`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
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
                    <GameIcon name={app.spriteKey} size={42} />
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span
                      className="card-title"
                      style={{
                        color: app.tier === 3 ? '#fef08a' : curSpec.color,
                        fontSize: 'var(--fs-sm)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {tower.name} · {app.stageName}
                    </span>
                    <span className="badge-mini" style={tierBadgeStyle}>
                      {app.tierLabel}
                    </span>
                  </div>
                  <div className="card-sub">
                    Lv.{tower.level}/{MAX_TOWER_LV} · 程{Math.min(240, tower.range + (tower.level - 1) * 4)} · {app.orbitCount}浮星
                  </div>
                  <div
                    style={{
                      fontSize: 'calc(10.5px * var(--ui-scale))',
                      color: nextApp ? (isTierBreakNext ? '#fef08a' : '#93c5fd') : '#fef08a',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={curSpec.desc}
                  >
                    {nextApp
                      ? isTierBreakNext
                        ? `✨下级蜕变: Lv.${nextApp.level} ${nextApp.stageName}(新模型!)`
                        : `下级: Lv.${nextApp.level} ${nextApp.stageName}`
                      : '👑 已觉醒终极满阶神塔外观!'}
                  </div>
                </div>
              </div>

              <div className="card-sub" style={{ color: '#e2e8f0', lineHeight: 1.3 }}>
                {curSpec.desc}
              </div>

              {/* 3-Branch Tactical Specialization Selector */}
              <div className="grid-3-always" style={{ gap: 4 }}>
                {TOWER_SPEC_CONFIGS.map((sp) => {
                  const active = tower.spec === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      className={`df-btn bento-btn-xs ${active ? 'df-btn-primary' : ''}`}
                      style={{
                        borderColor: active ? sp.color : 'rgba(148,163,184,0.35)',
                        background: active ? `${sp.borderColor}44` : undefined,
                        color: active ? '#ffffff' : '#cbd5e1',
                      }}
                      onClick={() => engine.setTowerSpec(tower.id, sp.id)}
                    >
                      {sp.emoji}{sp.shortName}
                    </button>
                  );
                })}
              </div>

              {/* Tower Power & Appearance Upgrade Lv.1 -> Lv.10 */}
              <button
                type="button"
                className={`df-btn bento-btn-sm ${canLvUp ? 'df-btn-primary' : ''}`}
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
                    : `⬆ 强化塔身 Lv.${tower.level + 1} · ${formatExactCost(nextLvCost)}`
                  : '👑 塔身已满级 Lv.10'}
              </button>

              {/* Master Skills Mini-Row */}
              <div className="grid-2" style={{ gap: 4 }}>
                <button
                  type="button"
                  className={`df-btn bento-btn-xs ${tower.hasFrostAura ? '' : canFrost ? 'df-btn-frost' : ''}`}
                  disabled={tower.hasFrostAura || !canFrost}
                  onClick={() => engine.buyTowerSkill(tower.id, 'frost')}
                >
                  {tower.hasFrostAura ? '❄减速环✓' : '❄减速环·200万'}
                </button>
                <button
                  type="button"
                  className={`df-btn bento-btn-xs ${tower.hasStormBolt ? '' : canStorm ? 'df-btn-primary' : ''}`}
                  disabled={tower.hasStormBolt || !canStorm}
                  onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                >
                  {tower.hasStormBolt ? '⚡风暴锤✓' : '⚡风暴锤·200万'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* BOTTOM ROW (2 Columns): Gate Aegis (Lv.1..5) | Gold Spirit Mine (Lv.1..5) */}
      <div className="grid-2" style={{ gap: 8 }}>
        {/* Left Card: 🏰 Gate Aegis */}
        <div
          className="df-card bento-card-compact"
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
            <span className="card-title" style={{ color: '#fef08a', fontSize: 'var(--fs-sm)' }}>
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
              {aegisReady ? '⚡就绪' : `${Math.ceil(gateAegis.cooldown)}s/${gateAegis.maxCooldown}s`}
            </span>
          </div>

          <div className="card-sub" style={{ color: '#e2e8f0', lineHeight: 1.35 }}>
            击退门前敌军<b style={{ color: '#fef08a' }}>15%路程</b> + 眩晕<b style={{ color: '#7dd3fc' }}>{aegisStun}s</b> + 2.5×破盾圣光！
            {nextGateApp && (
              <span style={{ color: '#fde68a', display: 'block', marginTop: 1 }}>
                下级外观：Lv.{nextGateApp.level} {nextGateApp.stageName}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginTop: 'auto' }}>
            <button
              type="button"
              className={`df-btn bento-btn-xs ${aegisReady ? 'df-btn-primary' : ''}`}
              disabled={!aegisReady}
              onClick={() => engine.castGateAegis(false)}
            >
              {aegisReady ? '🏰 立即击退' : `冷却 ${Math.ceil(gateAegis.cooldown)}s`}
            </button>

            <button
              type="button"
              className={`df-btn bento-btn-xs ${gateAegis.autoTrigger ? 'df-btn-frost' : ''}`}
              onClick={() => engine.toggleGateAegisAuto()}
            >
              {gateAegis.autoTrigger ? '✓ 自动救场' : '手动救场'}
            </button>
          </div>

          <button
            type="button"
            className={`df-btn bento-btn-sm ${canUpgradeAegis ? 'df-btn-primary' : ''}`}
            disabled={!canUpgradeAegis}
            onClick={() => engine.upgradeGateAegis()}
            style={{ width: '100%' }}
          >
            {nextAegisCost !== null
              ? `⬆ 升级圣盾 Lv.${gateAegis.level + 1} · ${formatExactCost(nextAegisCost)}`
              : '👑 圣盾已满级 Lv.5'}
          </button>
        </div>

        {/* Right Card: ⛏ Gold & Spirit Wood Mine */}
        <div className="df-card bento-card-compact" style={{ borderColor: 'rgba(250, 204, 21, 0.55)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 9,
                border: `2px solid ${mine.level >= 4 ? '#fef08a' : '#eab308'}`,
                background: 'radial-gradient(circle, rgba(120, 53, 15, 0.5), rgba(14, 12, 22, 0.95))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <GameIcon name="gold_mine" size={38} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <span className="card-title" style={{ color: '#fef08a', fontSize: 'var(--fs-sm)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  ⛏ Lv.{mine.level}/5 {mineApp.stageName}
                </span>
                <span className="badge-mini" style={{ background: '#422006', color: '#fde047', border: '1px solid #eab308' }}>
                  {curMine.label}
                </span>
              </div>
              <div className="card-sub" style={{ color: '#e2e8f0', marginTop: 2 }}>
                单刀矿金 <b style={{ color: '#fde047' }}>{formatNumber(derived.goldStealMine)}</b> · 灵木 <b style={{ color: '#4ade80' }}>+{formatNumber(derived.mineWoodPerSec)}/秒</b>
              </div>
              {nextMineApp && (
                <div className="card-sub" style={{ color: '#93c5fd', fontSize: 'calc(10.5px * var(--ui-scale))' }}>
                  下级: Lv.{nextMineApp.level} {nextMineApp.stageName}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            className={`df-btn bento-btn-sm ${canUpgradeMine ? 'df-btn-primary' : ''}`}
            disabled={!canUpgradeMine}
            onClick={() => engine.upgradeGoldMine()}
            style={{ width: '100%', marginTop: 'auto' }}
          >
            {nextMine
              ? `⬆ 升级 Lv.${nextMine.level} (${nextMine.label}) · ${formatExactCost(nextMine.cost)}`
              : '👑 金矿已满级 Lv.5 (150%)'}
          </button>
        </div>
      </div>

      {/* Compact Bottom Quick-Jump Shortcuts */}
      <div className="grid-3-always" style={{ gap: 6 }}>
        {(
          [
            { name: '增幅专精', desc: '物法暴伤乘区', icon: 'judgement_cannon', tab: 'tech' as BottomTab, sub: 'amp' as TechSubTab },
            { name: '天书修士', desc: '水晶被动法术', icon: 'crystal', tab: 'tianshu' as BottomTab, sub: undefined },
            { name: '装备商店', desc: '11阶点圣吞噬', icon: 'orb_temper', tab: 'equip' as BottomTab, sub: undefined },
          ] as const
        ).map((b) => (
          <button
            key={b.name}
            type="button"
            className="df-card clickable affordable bento-card-compact"
            onClick={() => onQuickJump?.(b.tab, b.sub)}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '6px 8px' }}
          >
            <GameIcon name={b.icon} size="20px" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 900, color: '#fef08a' }}>{b.name}</div>
              <div style={{ fontSize: 'calc(10px * var(--ui-scale))', color: '#cbd5e1' }}>{b.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
