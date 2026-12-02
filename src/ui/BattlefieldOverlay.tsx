import React from 'react';
import {
  ABYSS_CALAMITIES,
  DIFFICULTY_PRESETS,
  GOLD_MINE_LEVELS,
  MAX_TOWER_LV,
  TOWER_FROST_AURA_COST,
  TOWER_SPEC_CONFIGS,
  TOWER_STORM_BOLT_COST,
  TOWER_UPGRADE_COSTS,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatTime } from '../core/format';
import { getHeroDef, getHeroFormName } from '../core/heroCatalog';
import { metaStore } from '../core/metaStore';
import { getAbyssRankInfo } from '../core/waveCatalog';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
  onEnterPlazaTab?: () => void;
  onJumpDefense?: () => void;
  onOpenLeaderboard?: () => void;
}

export const BattlefieldOverlay: React.FC<Props> = ({
  engine,
  onEnterPlazaTab,
  onJumpDefense,
  onOpenLeaderboard,
}) => {
  const { state, derived } = engine;
  const activeCalamity = state.abyss.calamityId
    ? ABYSS_CALAMITIES.find((c) => c.id === state.abyss.calamityId) ?? null
    : null;
  const selected = state.selectedWorldEntity;
  const bg = metaStore.data.beginner;
  const boss = state.raidBossHud;
  const combo = state.thief.comboCount;
  const comboPct = Math.round(derived.comboGoldBonusPct * 100);
  const rushStatus = engine.getEarlyWaveRushStatus();

  // Compact Beginner Guide only shows while step is incomplete (rewards auto-grant cleanly on completion!)
  const activeGuide: {
    step: 1 | 2 | 3 | 4;
    label: string;
    reward: string;
  } | null =
    !bg.step1Claimed && !bg.step1Done && state.wave < 2
      ? { step: 1, label: '引导①: 点击战场任意位置测试闪烁瞬移', reward: '自动送 4万金' }
      : !bg.step2Claimed && !bg.step2Done
      ? { step: 2, label: '引导②: 开启【自动挑战1】并升1级攻速', reward: '自动送 200木' }
      : !bg.step3Claimed && !bg.step3Done
      ? { step: 3, label: '引导③: 完成小偷【1阶潜能进化(F)】', reward: '自动送 普通券×2' }
      : !bg.step4Claimed && !bg.step4Done
      ? { step: 4, label: '引导④: 召唤1次金猪并抵达第5波', reward: '自动送 普通券×8' }
      : null;

  return (
    <>
      {/* Top-Left Early-Wave Rush Bonus Button + Auto-Chain Pill (Zero Dead Waiting Time!) */}
      {rushStatus.canRush && (
        <div className="bf-rush-bar">
          <button
            type="button"
            className="bf-rush-btn"
            onClick={() => engine.rushNextWave(false)}
            title="提前叠波迎战下一波并立得 +30% 勇者赏金！（可叠加波次狂偷多重金币）"
          >
            ⏩ 提前叠波迎战第 {rushStatus.nextWave} 波 (+{formatNumber(rushStatus.bonusGold)} · +30%赏金)
          </button>
          <label className="bf-auto-chain-pill" title="每波提前清完时自动连波并领取+30%勇者赏金">
            <input
              type="checkbox"
              checked={state.settings.autoChainWaves}
              onChange={(e) => engine.updateSetting('autoChainWaves', e.target.checked)}
              style={{ accentColor: '#facc15', width: 14, height: 14, margin: 0 }}
            />
            <span>自动连波</span>
          </label>
        </div>
      )}

      {/* Top Floating Banners + Dramatic Raid Boss HUD Bar */}
      <div className="bf-banner-top">
        {/* Post-Wave-40 Plaza Banner: Prominent Seamless Portal into Wave 41 -> ∞ Infinite Abyss! */}
        {state.phase === 'plaza' && (
          <div className="bf-pill abyss-plaza-banner">
            <span>🏛 中央存档广场 · 可先刷每日幻兽，随时带着全套神装直入无穷深渊！</span>
            <button
              type="button"
              className="abyss-portal-cta"
              onClick={() => engine.enterInfiniteAbyssFromPlaza()}
            >
              🌌 踏入无穷深渊 (第41波→∞ · 冲击积分榜!)
            </button>
          </div>
        )}

        {/* Active Abyssal Threat, Calamity, Tenacity, 35s Enrage Timer & Collapse Status Pill (W41+) */}
        {state.phase === 'playing' && state.abyss.active && state.wave >= 41 && (
          <div
            className="bf-pill"
            style={{
              background: state.abyss.waveEnraged || state.abyss.doomReaperActive
                ? 'rgba(88, 12, 24, 0.96)'
                : 'rgba(28, 10, 34, 0.94)',
              border: `1.5px solid ${
                state.abyss.waveEnraged || state.abyss.doomReaperActive
                  ? '#ef4444'
                  : activeCalamity
                  ? activeCalamity.color
                  : '#a855f7'
              }`,
              color: '#ffffff',
              gap: 8,
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <span style={{ color: getAbyssRankInfo(state.wave).color, fontWeight: 900 }}>
              ⚔️ {getAbyssRankInfo(state.wave).label}
            </span>
            <span style={{ color: state.abyss.tenacityPct >= 100 ? '#f87171' : '#cbd5e1', fontWeight: 800 }}>
              {state.abyss.tenacityPct >= 100
                ? '⚡ 100%霸体免疫'
                : `🛡️ 韧性${state.abyss.tenacityPct}%`}
            </span>
            <span
              style={{
                color: state.abyss.waveEnraged
                  ? '#fecaca'
                  : state.abyss.waveAge >= 25
                  ? '#fbbf24'
                  : '#94a3b8',
                fontWeight: 900,
              }}
            >
              {state.abyss.waveEnraged
                ? '☠️ 灭世狂暴(3×速·触门秒杀!)'
                : `⏳ 狂暴:${Math.max(0, Math.ceil(35 - state.abyss.waveAge))}s`}
            </span>
            {state.abyss.collapseActive && (
              <span style={{ color: '#fb7185', fontWeight: 900 }}>
                ☠️ 终焉崩塌Lv.{state.abyss.collapseLevel}
              </span>
            )}
            {activeCalamity && (
              <span style={{ color: activeCalamity.color, fontWeight: 900 }}>
                🌌 {activeCalamity.name}({activeCalamity.tag})
              </span>
            )}
            {state.abyss.bloodPactStacks > 0 && (
              <span style={{ color: '#fda4af', fontWeight: 900 }}>
                🩸 血契×{state.abyss.bloodPactStacks} (×{derived.bloodPactMult.toFixed(2)}分)
              </span>
            )}
          </div>
        )}

        {/* Epic Top-Center Raid Boss Health / Shield / Skill Cast Bar */}
        {boss.active && state.phase === 'playing' && (
          <div className={`raid-boss-hud ${boss.enraged ? 'enraged' : ''}`}>
            <div className="raid-boss-header">
              <div className="raid-boss-title">
                <span>{boss.isDoomReaper ? '☠️' : '💀'}</span>
                <span>{boss.name}</span>
                {boss.isDoomReaper ? (
                  <span className="raid-tag-enrage">⚡ 终焉霸体·加速裁决</span>
                ) : boss.phaseBarrierActive ? (
                  <span className="raid-tag-enrage">🛡️ 阶段无敌</span>
                ) : boss.bossPhase === 2 ? (
                  <span className="raid-tag-enrage">三阶狂暴</span>
                ) : boss.bossPhase === 1 ? (
                  <span className="raid-tag-enrage">二阶护盾</span>
                ) : null}
              </div>
              <div className="raid-boss-meta">
                <span>甲 {boss.armor}</span>
                <span style={{ color: '#fef08a' }}>
                  {formatNumber(boss.hp)} / {formatNumber(boss.maxHp)}
                </span>
              </div>
            </div>

            {/* HP + Overlaid Shield Bar + 66% / 33% Phase-Gate Notches */}
            <div className="raid-hp-track" style={{ position: 'relative' }}>
              <div
                className="raid-hp-fill"
                style={{ width: `${Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100))}%` }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '33%',
                  top: 0,
                  bottom: 0,
                  width: 2,
                  background: 'rgba(254, 240, 138, 0.72)',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '66%',
                  top: 0,
                  bottom: 0,
                  width: 2,
                  background: 'rgba(254, 240, 138, 0.72)',
                  pointerEvents: 'none',
                }}
              />
              {boss.barrierHp > 0 && boss.maxBarrierHp > 0 && (
                <div
                  className={`raid-shield-fill ${boss.isGoldenShield ? 'gold' : 'ice'}`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (boss.barrierHp / Math.max(1, boss.maxBarrierHp)) * 100))}%`,
                  }}
                />
              )}
              {boss.barrierHp > 0 && (
                <span className="raid-shield-label">
                  🛡️ 护盾 {formatNumber(boss.barrierHp)}
                </span>
              )}
            </div>

            {/* Live Skill Cast Bar */}
            <div className="raid-cast-row">
              <span className="raid-cast-text" style={{ color: boss.castingSlam ? '#fef08a' : '#fca5a5' }}>
                {boss.castingSlam
                  ? '🔴 毁灭红圈蓄力中 — 点击战场瞬移闪避触发极限反击！'
                  : '⚡ 下一次【毁灭红圈重击】充能中...'}
              </span>
              <div className="raid-cast-track">
                <div
                  className={`raid-cast-fill ${boss.castingSlam ? 'casting' : ''}`}
                  style={{ width: `${Math.round(boss.nextSkillProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Base Gate Danger Alarm Banner */}
        {state.gateDangerActive && state.phase === 'playing' && (
          <div className="bf-pill bf-pill-danger">
            <span>🚨 防线告急！敌军逼近基地大门！</span>
            <button
              type="button"
              className="danger-cta-btn"
              onClick={() => engine.castHeroUltimate()}
              disabled={state.thief.stompCooldown > 0}
            >
              {state.thief.stompCooldown > 0
                ? `${getHeroDef(state.heroId).ultShortLabel} ${Math.ceil(state.thief.stompCooldown)}s`
                : `${getHeroDef(state.heroId).ultIcon} ${getHeroDef(state.heroId).ultName}(Z)`}
            </button>
            <button
              type="button"
              className="danger-cta-btn aegis"
              onClick={() => engine.castGateAegis(false)}
              disabled={state.gateAegis.cooldown > 0}
            >
              {state.gateAegis.cooldown > 0
                ? `圣盾 ${Math.ceil(state.gateAegis.cooldown)}s`
                : '🏰 守门圣盾'}
            </button>
            {onJumpDefense && (
              <button type="button" className="danger-cta-btn" onClick={onJumpDefense}>
                城防
              </button>
            )}
          </div>
        )}

        {state.phase === 'countdown' && (
          <div className="bf-pill bf-pill-countdown">
            <span>⏳ 备战 {Math.ceil(state.countdownTimer)}s · 已就位★黄金角 · 金辉光环生效</span>
            <select
              value={state.difficulty}
              onChange={(e) => engine.setDifficulty(Number(e.target.value))}
              style={{
                background: '#2b2442',
                color: '#fef08a',
                border: '1px solid #eab308',
                borderRadius: 6,
                fontSize: 'var(--fs-xs)',
                fontWeight: 800,
                padding: '2px 6px',
              }}
            >
              {Array.from(
                new Set([...DIFFICULTY_PRESETS.map((p) => p.n), 25, 41, state.difficulty])
              )
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n} value={n}>
                    N{n}
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={() => engine.skipCountdown()}
              style={{
                background: '#ca8a04',
                border: 'none',
                borderRadius: 6,
                color: '#fffbeb',
                fontSize: 'var(--fs-xs)',
                fontWeight: 900,
                padding: '3px 9px',
                cursor: 'pointer',
              }}
            >
              开波
            </button>
          </div>
        )}

        {/* 4-Step Beginner Guide Compact HUD (auto-grants rewards; hides during Boss Raid & Early Rush!) */}
        {activeGuide && !boss.active && !rushStatus.canRush && state.phase !== 'victory' && state.phase !== 'defeat' && (
          <div
            className="bf-pill"
            style={{
              background: 'rgba(18, 15, 34, 0.92)',
              border: '1.5px solid rgba(250,204,21,0.58)',
              color: '#ffffff',
            }}
          >
            <span>{activeGuide.label}</span>
            <span style={{ color: '#fde047', fontWeight: 900 }}>{activeGuide.reward}</span>
          </div>
        )}

        {state.roguelike.goldBuffTimer > 0 && (
          <div className="bf-pill bf-pill-pig">
            <span>
              🔥 宝物金币×{state.roguelike.goldBuffMult} 狂潮中！剩 {state.roguelike.goldBuffTimer.toFixed(1)}s
            </span>
          </div>
        )}

        {state.activePig.active && (
          <div className="bf-pill bf-pill-pig">
            <GameIcon name="gold_pig" size="var(--icon-sm)" />
            <span>
              无敌金猪 {engine.derived.pigStealMult}×暴富中！剩余 {state.activePig.remaining.toFixed(1)}s
            </span>
          </div>
        )}

        {state.waveBannerText && !boss.active && (
          <div
            className="bf-pill"
            style={{
              background: 'rgba(15, 13, 28, 0.94)',
              border: `1.5px solid ${state.waveBannerColor}`,
              color: '#ffffff',
              gap: 8,
            }}
          >
            <span style={{ color: state.waveBannerColor, fontWeight: 900 }}>{state.waveBannerText}</span>
            {state.waveBannerSub && (
              <span style={{ color: '#e2e8f0' }}>{state.waveBannerSub}</span>
            )}
          </div>
        )}

        {state.bossWarningText && !boss.active && (
          <div className="bf-pill bf-pill-boss">⚠️ {state.bossWarningText}</div>
        )}
      </div>

      {/* Live Steal/Hit Combo Meter & Perfect Dodge Buff Badge (Bottom-Right Corner above Hotbar) */}
      {(combo >= 5 || state.thief.dodgeBuffTimer > 0) &&
        state.phase !== 'victory' &&
        state.phase !== 'defeat' && (
          <div className="bf-combo-stack">
            {state.thief.dodgeBuffTimer > 0 && (
              <div className="bf-dodge-pill">
                ⚡ 极限闪避 · 攻速 +60% ({state.thief.dodgeBuffTimer.toFixed(1)}s)
              </div>
            )}
            {combo >= 5 && (
              <div className={`bf-combo-pill ${combo >= 100 ? 'hot' : ''}`}>
                <span>🔥 {combo} 连击</span>
                <span className="bf-combo-bonus">· 偷金暴走 +{comboPct}%</span>
              </div>
            )}
          </div>
        )}

      {/* Bottom Toast */}
      {state.toastText && <div className="bf-toast">{state.toastText}</div>}

      {/* Direct Canvas Click Popover: Gold Mine or Guard Towers */}
      {selected === 'mine' && (() => {
        const cur = GOLD_MINE_LEVELS[state.mine.level - 1];
        const next = state.mine.level < GOLD_MINE_LEVELS.length ? GOLD_MINE_LEVELS[state.mine.level] : null;
        return (
          <div className="world-popover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="card-title" style={{ color: '#fef08a' }}>
                金矿 Lv.{state.mine.level} ({cur.label})
              </span>
              <button
                type="button"
                onClick={() => engine.dismissWorldSelection()}
                style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer', fontSize: 'var(--fs-lg)', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
            <button
              type="button"
              className={`df-btn ${next && state.gold >= next.cost ? 'df-btn-primary' : ''}`}
              disabled={!next || state.gold < next.cost}
              onClick={() => engine.upgradeGoldMine()}
              style={{ width: '100%' }}
            >
              {next ? `升级 Lv.${next.level} (${next.label}) · ${formatExactCost(next.cost)}` : '已满级 Lv.5'}
            </button>
          </div>
        );
      })()}

      {(selected === 'tower1' || selected === 'tower2') && (() => {
        const tower = state.towers[selected === 'tower1' ? 0 : 1];
        const nextLvCost = tower.level < MAX_TOWER_LV ? TOWER_UPGRADE_COSTS[tower.level] : null;
        return (
          <div className="world-popover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="card-title" style={{ color: '#7dd3fc' }}>
                {tower.name} · Lv.{tower.level}/{MAX_TOWER_LV}
              </span>
              <button
                type="button"
                onClick={() => engine.dismissWorldSelection()}
                style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer', fontSize: 'var(--fs-lg)', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
            {/* 3 Tactical Specializations Instant Switch */}
            <div className="grid-3" style={{ marginBottom: 8 }}>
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
                      borderColor: active ? sp.color : undefined,
                    }}
                    onClick={() => engine.setTowerSpec(tower.id, sp.id)}
                  >
                    {sp.emoji} {sp.shortName}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className={`df-btn ${nextLvCost !== null && state.gold >= nextLvCost ? 'df-btn-primary' : ''}`}
                disabled={nextLvCost === null || state.gold < nextLvCost}
                onClick={() => engine.upgradeTowerLevel(tower.id)}
                style={{ width: '100%' }}
              >
                {nextLvCost !== null
                  ? `⬆ 强化至 Lv.${tower.level + 1} (+35%伤) · ${formatExactCost(nextLvCost)}`
                  : '已强化至满级 Lv.10'}
              </button>
              <button
                type="button"
                className={`df-btn ${!tower.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST ? 'df-btn-frost' : ''}`}
                disabled={tower.hasFrostAura || state.gold < TOWER_FROST_AURA_COST}
                onClick={() => engine.buyTowerSkill(tower.id, 'frost')}
                style={{ width: '100%' }}
              >
                {tower.hasFrostAura ? '❄ 减速光环 (-45%) 已习得' : '❄ 减速光环 · 200万'}
              </button>
              <button
                type="button"
                className={`df-btn ${!tower.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST ? 'df-btn-primary' : ''}`}
                disabled={tower.hasStormBolt || state.gold < TOWER_STORM_BOLT_COST}
                onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                style={{ width: '100%' }}
              >
                {tower.hasStormBolt ? '⚡ 风暴之锤 (2.5s晕) 已习得' : '⚡ 风暴之锤 · 200万'}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Victory / Defeat Full Summary Overlay */}
      {(state.phase === 'victory' || state.phase === 'defeat') && (
        <div className="modal-backdrop">
          <div className="modal-card modal-wide" style={{ textAlign: 'center', maxWidth: 540 }}>
            <div style={{ fontSize: 'calc(24px * var(--ui-scale))', fontWeight: 900, color: state.phase === 'victory' ? '#fef08a' : '#f87171' }}>
              {state.phase === 'victory'
                ? state.abyss.cashedOut
                  ? '🌌 无穷深渊 · 荣耀结算！'
                  : '🏆 战役通关！'
                : state.abyss.active
                ? '🏆 终焉落幕 · 荣耀刻榜！'
                : '💀 防线失守'}
            </div>
            <div className="card-desc" style={{ marginTop: 6 }}>
              N{state.difficulty}×T{state.tierMult} ·{' '}
              {state.abyss.active || !Number.isFinite(state.maxWaves)
                ? `无穷 W${state.wave}`
                : `第 ${state.wave}/${state.maxWaves} 波`}{' '}
              · 用时 {formatTime(state.elapsedTime)}
            </div>
            {state.phase === 'defeat' && state.abyss.active && state.abyss.terminationReason && (
              <div style={{ fontSize: 'var(--fs-sm)', color: '#fda4af', fontWeight: 900, marginTop: 5 }}>
                {state.abyss.terminationReason} · 最终成绩已自动刻入 SQLite 官方排行榜！
              </div>
            )}

            {state.phase === 'victory' && state.activeTrials.length > 0 && (
              <div style={{ fontSize: 'var(--fs-md)', color: '#4ade80', fontWeight: 800, marginTop: 6 }}>
                ✦ 已点亮 {state.activeTrials.length} 件试炼圣器永久存档！
              </div>
            )}

            <div
              className="grid-2"
              style={{
                marginTop: 14,
                textAlign: 'left',
                fontSize: 'var(--fs-md)',
                background: 'rgba(10, 9, 18, 0.78)',
                padding: 12,
                borderRadius: 10,
              }}
            >
              <div>
                深渊总积分:{' '}
                <b style={{ color: '#fef08a' }}>
                  {formatNumber(state.infiniteScore)} ({state.infiniteScore.toLocaleString()})
                </b>
              </div>
              <div>
                SQLite 排名:{' '}
                <b style={{ color: '#4ade80' }}>
                  {state.abyss.lastSubmittedRank !== null ? `第 #${state.abyss.lastSubmittedRank} 名` : '可立即上榜'}
                </b>
              </div>
              <div>
                累计偷金: <b style={{ color: '#fde047' }}>{formatNumber(state.thief.totalGoldStolen)}</b>
              </div>
              <div>
                出战英雄:{' '}
                <b style={{ color: '#f0abfc' }}>
                  [{getHeroDef(state.heroId).shortClass}] {state.thief.evoLevel}阶·{getHeroFormName(state.heroId, state.thief.evoLevel)}
                  {state.thief.godhoodLevel > 0 ? ` · 神格${state.thief.godhoodLevel}重` : ''}
                </b>
              </div>
              <div>
                总击杀数: <b style={{ color: '#fca5a5' }}>{state.totalKillsCount}</b>
              </div>
              <div>
                装备总神铸: <b style={{ color: '#fde047' }}>★{derived.totalEquipStars}</b>
              </div>
            </div>

            {state.phase === 'victory' && !state.abyss.cashedOut && (
              <button
                type="button"
                className="df-btn df-btn-primary abyss-portal-cta-lg"
                onClick={() => engine.enterInfiniteAbyssFromPlaza()}
                style={{ width: '100%', marginTop: 14, padding: '11px 14px', fontSize: 'var(--fs-md)' }}
              >
                🌌 踏入无穷深渊 (第41波→∞ · 保留神装冲击积分榜!)
              </button>
            )}

            {state.phase === 'victory' && !state.abyss.cashedOut && (
              <button
                type="button"
                className="df-btn df-btn-frost"
                onClick={() => {
                  engine.enterArchivePlaza();
                  onEnterPlazaTab?.();
                }}
                style={{ width: '100%', marginTop: 9, padding: '10px 14px', fontSize: 'var(--fs-md)' }}
              >
                🏛 进入中央广场挑战幻兽 (刷F4永久存档后再入深渊)
              </button>
            )}

            {onOpenLeaderboard && (
              <button
                type="button"
                className="df-btn df-btn-frost"
                onClick={onOpenLeaderboard}
                style={{ width: '100%', marginTop: 9, padding: '10px 14px', fontSize: 'var(--fs-md)', borderColor: '#facc15', color: '#fef08a' }}
              >
                🏆 打开内置 SQLite 荣耀积分榜 (提交/查看排名)
              </button>
            )}

            <button
              type="button"
              className="df-btn df-btn-primary"
              onClick={() => engine.restart(state.difficulty)}
              style={{ width: '100%', marginTop: 9, padding: '10px 14px', fontSize: 'var(--fs-md)' }}
            >
              再来一局 ({state.mode === 'casual' ? '休闲模式' : `主线 N${state.difficulty}`})
            </button>
          </div>
        </div>
      )}
    </>
  );
};
