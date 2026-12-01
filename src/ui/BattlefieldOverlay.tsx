import React from 'react';
import {
  DIFFICULTY_PRESETS,
  GOLD_MINE_LEVELS,
  TOWER_FROST_AURA_COST,
  TOWER_STORM_BOLT_COST,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatTime } from '../core/format';
import { metaStore } from '../core/metaStore';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
  onEnterPlazaTab?: () => void;
}

export const BattlefieldOverlay: React.FC<Props> = ({ engine, onEnterPlazaTab }) => {
  const { state } = engine;
  const selected = state.selectedWorldEntity;
  const bg = metaStore.data.beginner;

  // Determine current active step of the 4-Step Beginner Guide HUD
  const activeGuide: {
    step: 1 | 2 | 3 | 4;
    label: string;
    reward: string;
    ready: boolean;
  } | null = !bg.step1Claimed
    ? { step: 1, label: '引导①: 点击战场任意位置测试闪烁瞬移', reward: '领 4万金', ready: bg.step1Done }
    : !bg.step2Claimed
    ? { step: 2, label: '引导②: 开启【自动挑战1】并升1级攻速', reward: '领 200木', ready: bg.step2Done }
    : !bg.step3Claimed
    ? { step: 3, label: '引导③: 完成小偷【1阶潜能进化(F)】', reward: '领 普通券×2', ready: bg.step3Done }
    : !bg.step4Claimed
    ? { step: 4, label: '引导④: 召唤1次金猪并抵达第5波', reward: '领 普通券×8(凑十连!)', ready: bg.step4Done }
    : null;

  return (
    <>
      {/* Top Floating Banners */}
      <div className="bf-banner-top">
        {state.phase === 'countdown' && (
          <div className="bf-pill bf-pill-countdown">
            <span>⏳ 备战 {Math.ceil(state.countdownTimer)}s · 已就位★黄金角 · 脚下金辉光环生效</span>
            <select
              value={state.difficulty}
              onChange={(e) => engine.setDifficulty(Number(e.target.value))}
              style={{
                background: '#2b2442',
                color: '#fef08a',
                border: '1px solid #eab308',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 800,
                padding: '1px 4px',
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
                borderRadius: 5,
                color: '#fffbeb',
                fontSize: 10,
                fontWeight: 800,
                padding: '2px 6px',
                cursor: 'pointer',
              }}
            >
              开波
            </button>
          </div>
        )}

        {/* 4-Step Beginner Guide Compact HUD */}
        {activeGuide && state.phase !== 'victory' && state.phase !== 'defeat' && (
          <div
            className="bf-pill"
            style={{
              background: activeGuide.ready ? 'rgba(20, 83, 45, 0.92)' : 'rgba(17, 14, 30, 0.88)',
              border: `1px solid ${activeGuide.ready ? '#4ade80' : 'rgba(251,191,36,0.45)'}`,
              color: '#f8fafc',
              fontSize: 10.5,
            }}
          >
            <span>{activeGuide.label}</span>
            {activeGuide.ready ? (
              <button
                type="button"
                onClick={() => engine.claimBeginnerStep(activeGuide.step)}
                style={{
                  background: '#16a34a',
                  border: '1px solid #86efac',
                  borderRadius: 6,
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 900,
                  padding: '2px 7px',
                  cursor: 'pointer',
                }}
              >
                {activeGuide.reward}
              </button>
            ) : (
              <span style={{ color: '#fde047', fontSize: 10 }}>{activeGuide.reward}</span>
            )}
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
            <GameIcon name="gold_pig" size={16} />
            <span>
              无敌金猪 {engine.derived.pigStealMult}×暴富中！剩余 {state.activePig.remaining.toFixed(1)}s
            </span>
          </div>
        )}

        {state.waveBannerText && (
          <div
            className="bf-pill"
            style={{
              background: 'rgba(14, 12, 26, 0.9)',
              border: `1px solid ${state.waveBannerColor}`,
              color: '#f8fafc',
              fontSize: 10,
              gap: 6,
            }}
          >
            <span style={{ color: state.waveBannerColor, fontWeight: 900 }}>{state.waveBannerText}</span>
            {state.waveBannerSub && (
              <span style={{ color: '#cbd5e1', fontSize: 9.5 }}>{state.waveBannerSub}</span>
            )}
          </div>
        )}

        {state.bossWarningText && (
          <div className="bf-pill bf-pill-boss">⚠️ {state.bossWarningText}</div>
        )}
      </div>

      {/* Bottom Toast */}
      {state.toastText && <div className="bf-toast">{state.toastText}</div>}

      {/* Direct Canvas Click Popover: Gold Mine or Guard Towers */}
      {selected === 'mine' && (() => {
        const cur = GOLD_MINE_LEVELS[state.mine.level - 1];
        const next = state.mine.level < GOLD_MINE_LEVELS.length ? GOLD_MINE_LEVELS[state.mine.level] : null;
        return (
          <div className="world-popover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#fef08a' }}>
                金矿 Lv.{state.mine.level} ({cur.label})
              </span>
              <button
                type="button"
                onClick={() => engine.dismissWorldSelection()}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
            <button
              type="button"
              className={`df-btn ${next && state.gold >= next.cost ? 'df-btn-primary' : ''}`}
              disabled={!next || state.gold < next.cost}
              onClick={() => engine.upgradeGoldMine()}
              style={{ width: '100%', fontSize: 11, padding: '5px 8px' }}
            >
              {next ? `升级 Lv.${next.level} (${next.label}) · ${formatExactCost(next.cost)}` : '已满级 Lv.5'}
            </button>
          </div>
        );
      })()}

      {(selected === 'tower1' || selected === 'tower2') && (() => {
        const tower = state.towers[selected === 'tower1' ? 0 : 1];
        return (
          <div className="world-popover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#7dd3fc' }}>{tower.name}</span>
              <button
                type="button"
                onClick={() => engine.dismissWorldSelection()}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <button
                type="button"
                className={`df-btn ${!tower.hasFrostAura && state.gold >= TOWER_FROST_AURA_COST ? 'df-btn-frost' : ''}`}
                disabled={tower.hasFrostAura || state.gold < TOWER_FROST_AURA_COST}
                onClick={() => engine.buyTowerSkill(tower.id, 'frost')}
                style={{ width: '100%', fontSize: 10.5, padding: '5px 6px' }}
              >
                {tower.hasFrostAura ? '❄ 减速光环 (-45%) 已习得' : '❄ 减速光环 · 200万'}
              </button>
              <button
                type="button"
                className={`df-btn ${!tower.hasStormBolt && state.gold >= TOWER_STORM_BOLT_COST ? 'df-btn-primary' : ''}`}
                disabled={tower.hasStormBolt || state.gold < TOWER_STORM_BOLT_COST}
                onClick={() => engine.buyTowerSkill(tower.id, 'storm')}
                style={{ width: '100%', fontSize: 10.5, padding: '5px 6px' }}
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
          <div className="modal-card modal-wide" style={{ textAlign: 'center', maxWidth: 460 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: state.phase === 'victory' ? '#fef08a' : '#f87171' }}>
              {state.phase === 'victory' ? '🏆 战役通关！' : '💀 防线失守'}
            </div>
            <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
              N{state.difficulty}×T{state.tierMult} · 第 {state.wave}/{state.maxWaves} 波 · 用时{' '}
              {formatTime(state.elapsedTime)}
            </div>

            {state.phase === 'victory' && state.activeTrials.length > 0 && (
              <div style={{ fontSize: 11, color: '#4ade80', fontWeight: 800, marginTop: 4 }}>
                ✦ 已点亮 {state.activeTrials.length} 件试炼圣器永久存档！
              </div>
            )}

            <div
              className="grid-2"
              style={{
                marginTop: 12,
                textAlign: 'left',
                fontSize: 11.5,
                background: 'rgba(10, 9, 18, 0.7)',
                padding: 10,
                borderRadius: 10,
              }}
            >
              <div>
                累计偷金: <b style={{ color: '#fde047' }}>{formatNumber(state.thief.totalGoldStolen)}</b>
              </div>
              <div>
                小偷阶数: <b style={{ color: '#fef08a' }}>{state.thief.evoLevel} 阶</b>
              </div>
              <div>
                总击杀数: <b style={{ color: '#fca5a5' }}>{state.totalKillsCount}</b>
              </div>
              <div>
                剩余基地HP: <b style={{ color: '#4ade80' }}>{state.baseHp}/{state.maxBaseHp}</b>
              </div>
            </div>

            {state.phase === 'victory' && (
              <button
                type="button"
                className="df-btn df-btn-frost"
                onClick={() => {
                  engine.enterArchivePlaza();
                  onEnterPlazaTab?.();
                }}
                style={{ width: '100%', marginTop: 12, padding: '10px', fontSize: 12.5 }}
              >
                🏛 进入中央广场挑战幻兽 (刷F4永久存档)
              </button>
            )}

            <button
              type="button"
              className="df-btn df-btn-primary"
              onClick={() => engine.restart(state.difficulty)}
              style={{ width: '100%', marginTop: 8, padding: '10px' }}
            >
              再来一局 (N{state.difficulty})
            </button>
          </div>
        </div>
      )}
    </>
  );
};
