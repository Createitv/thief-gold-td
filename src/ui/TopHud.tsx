import React from 'react';
import { formatNumber, formatTime } from '../core/format';
import { metaStore } from '../core/metaStore';
import type { GameState } from '../core/types';
import { GameIcon } from './GameIcon';

interface Props {
  state: GameState;
  onCycleSpeed: () => void;
  onOpenSettings: () => void;
  onOpenArchive: () => void;
  onOpenHiddenStats: () => void;
}

export const TopHud: React.FC<Props> = ({
  state,
  onCycleSpeed,
  onOpenSettings,
  onOpenArchive,
  onOpenHiddenStats,
}) => {
  const goldScale = 1 + state.goldHudPulse * 0.22;
  const hasArchiveDot = metaStore.hasClaimableNotifications();

  const modeBadge =
    state.mode === 'casual'
      ? '休闲'
      : state.mode === 'endless'
      ? `无尽N${state.difficulty}`
      : `N${state.difficulty}·T${state.tierMult}`;

  return (
    <header className="top-hud">
      <div className="hud-row-top">
        <div className="hud-wave-pill">
          <span style={{ color: '#fbbf24' }}>{modeBadge}</span>
          {state.activeTrials.length > 0 && (
            <span style={{ color: '#f87171', fontSize: 10 }}>试炼×{state.activeTrials.length}</span>
          )}
          <span style={{ color: '#64748b' }}>|</span>
          <span>
            {state.phase === 'countdown'
              ? `备战 ${Math.ceil(state.countdownTimer)}s`
              : state.phase === 'plaza'
              ? '🏛中央广场'
              : state.mode === 'endless'
              ? `第${state.wave}/100层`
              : `第${state.wave}/${state.maxWaves}波`}
          </span>
          {state.phase === 'playing' && state.wave < state.maxWaves && (
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>{formatTime(state.waveTimer)}</span>
          )}
        </div>

        <div className="hud-hp-pill" title="基地生命（漏小怪-1，阶段BOSS-10，终极BOSS满血）">
          <span>❤</span>
          <span>
            {state.baseHp}/{state.maxBaseHp}
          </span>
        </div>

        <div className="hud-controls">
          <button
            type="button"
            className="hud-btn-mini"
            onClick={onOpenHiddenStats}
            title="隐藏属性与独立乘区明细 (快捷键 TAB)"
          >
            TAB
          </button>
          <button
            type="button"
            className="hud-btn-mini"
            onClick={onOpenArchive}
            style={{ position: 'relative', borderColor: 'rgba(250,204,21,0.65)', color: '#fef08a' }}
            title="F4 局外存档 / 抽卡 / 任务通行证 / 礼包码"
          >
            F4
            {hasArchiveDot && (
              <span
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#ef4444',
                  boxShadow: '0 0 6px #ef4444',
                }}
              />
            )}
          </button>
          <button type="button" className="hud-btn-mini" onClick={onCycleSpeed}>
            {state.speed}x
          </button>
          <button
            type="button"
            className="hud-btn-mini"
            onClick={onOpenSettings}
            aria-label="设置"
            style={{ padding: '3px 5px', display: 'flex', alignItems: 'center' }}
          >
            <GameIcon name="settings" size={14} />
          </button>
        </div>
      </div>

      {/* 5 Core Currencies (Module 2) */}
      <div className="hud-currencies">
        <div
          className="currency-chip gold-chip"
          style={{ transform: `scale(${goldScale.toFixed(3)})` }}
          title="金币"
        >
          <GameIcon name="gold" size={14} />
          <span className="currency-val" style={{ color: '#fef08a' }}>
            {formatNumber(state.gold)}
          </span>
        </div>

        <div className="currency-chip" title="木材（小偷F进化唯一材料）">
          <GameIcon name="wood" size={14} />
          <span className="currency-val" style={{ color: '#4ade80' }}>
            {formatNumber(state.wood)}
          </span>
        </div>

        <div className="currency-chip" title="杀敌数（资源科技货币）">
          <GameIcon name="kills" size={14} />
          <span className="currency-val" style={{ color: '#fca5a5' }}>
            {formatNumber(state.kills)}
          </span>
        </div>

        <div className="currency-chip" title="人口（可用 / 已获上限60）">
          <GameIcon name="pop" size={14} />
          <span className="currency-val" style={{ color: '#93c5fd' }}>
            {state.pop}/{state.maxPop}
          </span>
        </div>

        <div className="currency-chip" title="天书水晶（第2排精英/BOSS/水晶法杖产出）">
          <GameIcon name="crystal" size={14} />
          <span className="currency-val" style={{ color: '#d8b4fe' }}>
            {formatNumber(state.crystals)}
          </span>
        </div>
      </div>
    </header>
  );
};
