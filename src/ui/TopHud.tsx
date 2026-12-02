import React from 'react';
import { formatNumber, formatTime } from '../core/format';
import type { GameState } from '../core/types';
import { getWaveDefinition } from '../core/waveCatalog';
import { GameIcon } from './GameIcon';

export type UiFontSizeMode = 'normal' | 'large' | 'xlarge';

const FONT_LABELS: Record<UiFontSizeMode, string> = {
  normal: '标准',
  large: '大',
  xlarge: '特大',
};

interface Props {
  state: GameState;
  isDesktopStage: boolean;
  f4BadgeCount: number;
  fontSizeMode: UiFontSizeMode;
  onCycleFontSize: () => void;
  onToggleBgm: () => void;
  onCycleSpeed: () => void;
  onTogglePause: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onOpenArchive: () => void;
  onOpenHiddenStats: () => void;
  onOpenLeaderboard: () => void;
  onEnterInfiniteAbyss?: () => void;
}

export const TopHud: React.FC<Props> = ({
  state,
  isDesktopStage,
  f4BadgeCount,
  fontSizeMode,
  onCycleFontSize,
  onToggleBgm,
  onCycleSpeed,
  onTogglePause,
  onOpenGuide,
  onOpenSettings,
  onOpenArchive,
  onOpenHiddenStats,
  onOpenLeaderboard,
  onEnterInfiniteAbyss,
}) => {
  const goldScale = 1 + state.goldHudPulse * 0.14;
  const isInfinite = state.abyss.active || state.mode === 'endless' || state.wave >= 41;

  const modeBadge =
    state.mode === 'casual'
      ? '休闲'
      : isInfinite
      ? `无穷N${state.difficulty}`
      : `N${state.difficulty}`;

  const currentWaveDef = state.wave >= 1 ? getWaveDefinition(state.wave) : null;
  const waveTooltip = currentWaveDef
    ? `${isInfinite ? `无穷 W${state.wave}` : `第${state.wave}波`} · ${currentWaveDef.name}\n特性【${currentWaveDef.buff.name}】：${currentWaveDef.buff.desc}`
    : '备战倒计时结束后第1波弹跳魔晶史莱姆来袭';

  return (
    <header className="top-hud">
      {/* Left: Mode, Wave + Current Monster & Buff Tag + Base HP */}
      <div className="hud-left">
        <div className="hud-wave-pill" title={waveTooltip}>
          <span style={{ color: isInfinite ? '#e879f9' : '#fbbf24' }}>{modeBadge}</span>
          {state.activeTrials.length > 0 && (
            <span style={{ color: '#fca5a5' }}>试×{state.activeTrials.length}</span>
          )}
          <span style={{ color: '#64748b' }}>|</span>
          <span style={{ color: isInfinite ? '#f5d0fe' : undefined }}>
            {state.phase === 'countdown'
              ? `备战 ${Math.ceil(state.countdownTimer)}s`
              : state.phase === 'plaza'
              ? '🏛广场'
              : isInfinite
              ? `无穷 W${state.wave}`
              : `第${state.wave}/${state.maxWaves}波`}
          </span>
          {state.phase === 'playing' && currentWaveDef && (
            <>
              <span className="hud-wave-monster" style={{ color: '#ffffff' }}>
                · {currentWaveDef.name}
              </span>
              <span
                className="wave-buff-tag"
                style={{
                  color: currentWaveDef.buff.color,
                  borderColor: `${currentWaveDef.buff.color}99`,
                }}
              >
                [{currentWaveDef.buff.tag}]
              </span>
            </>
          )}
          {state.phase === 'playing' && state.wave < state.maxWaves && (
            <span style={{ color: '#cbd5e1', fontWeight: 700 }}>
              {formatTime(state.waveTimer)}
            </span>
          )}
        </div>

        {state.phase === 'plaza' && onEnterInfiniteAbyss && (
          <button
            type="button"
            className="hud-btn-mini abyss-portal-pill"
            onClick={onEnterInfiniteAbyss}
            title="保留全部满阶神装，直接踏入第41波→∞无穷深渊冲击SQLite积分榜！"
          >
            🌌 踏入无穷深渊(W41→∞)
          </button>
        )}

        <div className="hud-hp-pill" title="基地生命（漏小怪-1，阶段BOSS-10，终极BOSS满血）">
          <span>❤</span>
          <span>
            {state.baseHp}/{state.maxBaseHp}
          </span>
        </div>

        <button
          type="button"
          className="hud-score-pill"
          onClick={onOpenLeaderboard}
          title="实时深渊积分 · 点击打开内置 SQLite 排行榜提交成绩！"
        >
          <span>🏆</span>
          <span>
            {isDesktopStage ? `积分:${formatNumber(state.infiniteScore)}` : formatNumber(state.infiniteScore)}
          </span>
          {state.abyss.lastSubmittedRank !== null && (
            <span className="hud-rank-tag">#{state.abyss.lastSubmittedRank}</span>
          )}
        </button>
      </div>

      {/* Center: 5 Core Currencies in Crisp Horizontal Bar */}
      <div className="hud-currencies">
        <div
          className="currency-chip gold-chip"
          style={{ transform: `scale(${goldScale.toFixed(3)})` }}
          title="金币"
        >
          <GameIcon name="gold" size="var(--icon-xs)" />
          <span className="currency-val" style={{ color: '#fef08a' }}>
            {formatNumber(state.gold)}
          </span>
        </div>

        <div className="currency-chip" title="木材（小偷F进化唯一材料）">
          <GameIcon name="wood" size="var(--icon-xs)" />
          <span className="currency-val" style={{ color: '#4ade80' }}>
            {formatNumber(state.wood)}
          </span>
        </div>

        <div className="currency-chip" title="杀敌数（资源科技货币）">
          <GameIcon name="kills" size="var(--icon-xs)" />
          <span className="currency-val" style={{ color: '#fca5a5' }}>
            {formatNumber(state.kills)}
          </span>
        </div>

        <div className="currency-chip" title="人口（可用 / 已获上限60）">
          <GameIcon name="pop" size="var(--icon-xs)" />
          <span className="currency-val" style={{ color: '#93c5fd' }}>
            {state.pop}/{state.maxPop}
          </span>
        </div>

        <div className="currency-chip" title="天书水晶（第2排精英/BOSS/水晶法杖产出）">
          <GameIcon name="crystal" size="var(--icon-xs)" />
          <span className="currency-val" style={{ color: '#e9d5ff' }}>
            {formatNumber(state.crystals)}
          </span>
        </div>
      </div>

      {/* Right: Speed, Pause, Font Size A+, Guide, TAB, F4, Settings */}
      <div className="hud-controls">
        <button
          type="button"
          className="hud-btn-mini"
          onClick={onCycleSpeed}
          title="切换战斗倍速 (1x/2x/3x)"
        >
          {state.speed}x
        </button>
        <button
          type="button"
          className={`hud-btn-mini ${state.paused ? 'active-btn' : ''}`}
          onClick={onTogglePause}
          title="暂停 / 继续 (Space)"
        >
          {state.paused ? '▶' : '⏸'}
        </button>
        <button
          type="button"
          className={`hud-btn-mini ${!state.settings.bgmMuted ? 'hud-btn-bgm-on' : ''}`}
          onClick={onToggleBgm}
          title="开关暗黑奇幻动态背景音乐 (普通/BOSS双曲风)"
        >
          {isDesktopStage ? (
            <span className="hud-desktop-only">
              {state.settings.bgmMuted ? '🔇' : '🎵'}
            </span>
          ) : (
            <span className="hud-mobile-only">
              {state.settings.bgmMuted ? '🔇' : '🎵'}
            </span>
          )}
        </button>
        <button
          type="button"
          className="hud-btn-mini hud-btn-font"
          onClick={onCycleFontSize}
          title="切换界面字号：标准 / 大 / 特大"
        >
          {isDesktopStage ? (
            <span className="hud-desktop-only">A+{FONT_LABELS[fontSizeMode]}</span>
          ) : (
            <span className="hud-mobile-only">字:{FONT_LABELS[fontSizeMode]}</span>
          )}
        </button>
        <button
          type="button"
          className="hud-btn-mini"
          onClick={onOpenGuide}
          title="新手指引与核心技巧"
        >
          指引
        </button>
        <button
          type="button"
          className="hud-btn-mini"
          onClick={onOpenHiddenStats}
          title="隐藏属性与独立乘区明细 (快捷键 TAB)"
        >
          属性
        </button>
        <button
          type="button"
          className="hud-btn-mini hud-btn-lb"
          onClick={onOpenLeaderboard}
          title="🏆 无穷深渊 · 内置 SQLite 荣耀积分榜"
        >
          {isDesktopStage ? (
            <span className="hud-desktop-only">🏆 排行</span>
          ) : (
            <span className="hud-mobile-only">🏆</span>
          )}
        </button>
        <button
          type="button"
          className="hud-btn-mini hud-btn-f4"
          onClick={onOpenArchive}
          title="F4 局外存档 / 抽卡 / 任务通行证 / 礼包码"
        >
          {isDesktopStage ? (
            <span className="hud-desktop-only">F4存档</span>
          ) : (
            <span className="hud-mobile-only">F4</span>
          )}
          {f4BadgeCount > 0 && (
            <span className="hud-badge-pill">{f4BadgeCount > 9 ? '9+' : f4BadgeCount}</span>
          )}
        </button>
        <button
          type="button"
          className="hud-btn-mini"
          onClick={onOpenSettings}
          aria-label="设置"
          title="设置与难度/试炼/无尽模式"
        >
          <GameIcon name="settings" size="var(--icon-xs)" />
        </button>
      </div>
    </header>
  );
};
