import React, { useState } from 'react';
import { formatNumber, formatRate, formatTime } from '../core/format';
import type { DerivedStats, GameState } from '../core/types';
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
  derived: DerivedStats;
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
  onQuickEnableAutoChallenge1?: () => void;
  onQuickJumpWoodTech?: () => void;
}

export const TopHud: React.FC<Props> = ({
  state,
  derived,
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
  onQuickEnableAutoChallenge1,
  onQuickJumpWoodTech,
}) => {
  const [woodPopoverOpen, setWoodPopoverOpen] = useState(false);
  const goldScale = 1 + state.goldHudPulse * 0.14;
  const woodPerHitEff = Math.round(derived.woodPerHit * (1 + derived.woodBonusPct));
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
            title="保留全部满阶神装，直接踏入第41波→∞无穷深渊冲击排名！"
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
          title="实时深渊积分 · 点击打开排名提交成绩！"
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

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="currency-chip"
            onClick={() => setWoodPopoverOpen((v) => !v)}
            title="点击查看【🌲 灵木获取途径与实时产率】"
            style={{
              cursor: 'pointer',
              borderColor: woodPopoverOpen ? '#4ade80' : 'rgba(74, 222, 128, 0.5)',
              background: woodPopoverOpen ? 'rgba(20, 83, 45, 0.65)' : undefined,
              gap: 4,
            }}
          >
            <GameIcon name="wood" size="var(--icon-xs)" />
            <span className="currency-val" style={{ color: '#4ade80' }}>
              {formatNumber(state.wood)}
            </span>
            <span
              style={{
                fontSize: 'calc(10px * var(--ui-scale))',
                fontWeight: 800,
                color: '#86efac',
                whiteSpace: 'nowrap',
              }}
            >
              +{formatNumber(derived.passiveWoodPerSec)}/秒
            </span>
          </button>

          {woodPopoverOpen && (
            <div
              role="dialog"
              aria-label="灵木获取途径与实时产率"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 350,
                maxWidth: '90%',
                background: 'linear-gradient(160deg, rgba(14, 24, 32, 0.98) 0%, rgba(12, 11, 24, 0.98) 100%)',
                border: '1.5px solid #4ade80',
                borderRadius: 12,
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.78), 0 0 18px rgba(74, 222, 128, 0.25)',
                padding: '10px 12px',
                zIndex: 1200,
                color: '#e2e8f0',
                fontSize: 'var(--fs-xs)',
                lineHeight: 1.48,
                textAlign: 'left',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                  paddingBottom: 5,
                  borderBottom: '1px solid rgba(74, 222, 128, 0.28)',
                }}
              >
                <span style={{ fontWeight: 900, fontSize: 'var(--fs-sm)', color: '#86efac' }}>
                  🌲 灵木获取途径与实时产率
                </span>
                <button
                  type="button"
                  onClick={() => setWoodPopoverOpen(false)}
                  style={{
                    background: 'rgba(30, 41, 59, 0.85)',
                    border: '1px solid rgba(148, 163, 184, 0.4)',
                    borderRadius: 6,
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    padding: '1px 7px',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div>
                  <b style={{ color: '#4ade80' }}>• 普攻窃木：</b>
                  <b style={{ color: '#fef08a' }}>+{formatNumber(woodPerHitEff)} / 刀</b>
                  <span style={{ color: '#cbd5e1' }}>
                    （多重箭每目标独立触发，含打金矿金木双偷）
                  </span>
                </div>
                <div>
                  <b style={{ color: '#4ade80' }}>• 自动产木：</b>
                  <b style={{ color: '#86efac' }}>+{formatRate(derived.passiveWoodPerSec)} / 秒</b>
                  <div style={{ color: '#94a3b8', paddingLeft: 10 }}>
                    基础 +{formatRate(derived.basePassiveWoodPerSec)} · 金矿 +{formatRate(derived.mineWoodPerSec)} · 秒木科技 +{formatRate(derived.resTechWoodPerSec)} · 人口研木 +{formatRate(derived.highShopWoodPerSec)}
                    {derived.equipArchiveWoodPerSec > 0
                      ? ` · 绿荫/存档 +${formatRate(derived.equipArchiveWoodPerSec)}`
                      : ''}
                  </div>
                </div>
                <div>
                  <b style={{ color: '#4ade80' }}>• 跑道杀怪：</b>
                  <span>击杀每只波次怪必掉木材（随波数成长）</span>
                </div>
                <div>
                  <b style={{ color: '#4ade80' }}>• 挑战悬赏：</b>
                  <span>木材挑战（450起随纪元暴涨）/ 精英首领 / 金猪受击溅射</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 9 }}>
                <button
                  type="button"
                  className="df-btn df-btn-primary"
                  style={{ padding: '6px 8px', fontSize: 'var(--fs-xs)' }}
                  onClick={() => {
                    setWoodPopoverOpen(false);
                    onQuickEnableAutoChallenge1?.();
                  }}
                >
                  {state.challenges.autoChallenge1 ? '⚔ 前往挑战殿堂' : '⚔ 去开启自动挑战1'}
                </button>
                <button
                  type="button"
                  className="df-btn df-btn-frost"
                  style={{ padding: '6px 8px', fontSize: 'var(--fs-xs)' }}
                  onClick={() => {
                    setWoodPopoverOpen(false);
                    onQuickJumpWoodTech?.();
                  }}
                >
                  🌲 去点秒木科技
                </button>
              </div>
            </div>
          )}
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
          title="🏆 无穷深渊 · 排名"
        >
          {isDesktopStage ? (
            <span className="hud-desktop-only">🏆 排名</span>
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
