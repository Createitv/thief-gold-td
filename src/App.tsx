import React, { useEffect, useRef, useState } from 'react';
import { WORLD_HEIGHT, WORLD_WIDTH } from './core/constants';
import { GameEngine } from './core/engine';
import { formatExactCost } from './core/format';
import { getEvoCost, getGodhoodCost } from './core/formulas';
import { getHeroDef } from './core/heroCatalog';
import { getSavedPlayerName, leaderboardService } from './core/leaderboardService';
import { computeDockBadges } from './core/notifications';
import type { BottomTab } from './core/types';
import { BattlefieldRenderer } from './render/BattlefieldRenderer';
import { AmpTianShuPanel } from './ui/AmpTianShuPanel';
import { ArchiveModal } from './ui/ArchiveModal';
import { BattlefieldOverlay } from './ui/BattlefieldOverlay';
import { ChallengePanel } from './ui/ChallengePanel';
import { DefensePanel } from './ui/DefensePanel';
import { EquipmentPanel } from './ui/EquipmentPanel';
import { GameIcon } from './ui/GameIcon';
import { GuideModal } from './ui/GuideModal';
import { HeroSelectModal } from './ui/HeroSelectModal';
import { HiddenStatsModal } from './ui/HiddenStatsModal';
import { LeaderboardModal } from './ui/LeaderboardModal';
import { MilestoneBar } from './ui/MilestoneBar';
import { QuestsPanel } from './ui/QuestsPanel';
import { RoguelikeModals } from './ui/RoguelikeModals';
import { RoguelikePanel } from './ui/RoguelikePanel';
import { SettingsModal } from './ui/SettingsModal';
import { TechHubPanel, type TechSubTab } from './ui/TechHubPanel';
import { ThiefPanel } from './ui/ThiefPanel';
import { TopHud, type UiFontSizeMode } from './ui/TopHud';
import { ZeroScrollFitBox } from './ui/ZeroScrollFitBox';

const FONT_MODE_STORAGE_KEY = 'thief_gold_td_font_mode_v1';
const BASE_DESIGN_H = 780;
const MIN_DESIGN_W = 1280;
const MAX_DESIGN_W = 1760;
const MAX_DESIGN_H = 960;

function readInitialFontMode(): UiFontSizeMode {
  try {
    const saved = localStorage.getItem(FONT_MODE_STORAGE_KEY);
    if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'large';
}

const TAB_TITLES: Record<BottomTab, string> = {
  thief: '小偷面板 · 常驻光环 / 进化 / 词条',
  equip: '装备商店 · 11阶黄砖3合1 · 点圣吞噬',
  challenge: '挑战中心 · 12格精英与无敌金猪',
  tech: '科技中心 · 属性 / 资源商店 / 增幅专精',
  tianshu: '天书修士 · 4槽水晶被动法术',
  gamble: '肉鸽博弈 · 天赋 / 投资 / 梭哈 / 幸运',
  defense: '城防设施 · 3系战术专精塔 & 基地守门圣盾',
  quests: '任务中心 · 引导 / 签到 / 日常 / 通行证',
};

function readViewportSize() {
  const vv = window.visualViewport;
  return {
    w: Math.max(1, Math.round(vv?.width ?? window.innerWidth)),
    h: Math.max(1, Math.round(vv?.height ?? window.innerHeight)),
  };
}

function computeStageMetrics(vpW: number, vpH: number) {
  const isAutoRotated = vpW < vpH;
  const availW = Math.max(1, isAutoRotated ? vpH : vpW);
  const availH = Math.max(1, isAutoRotated ? vpW : vpH);
  const aspect = availW / availH;

  let designW: number;
  let designH: number;
  if (aspect >= MIN_DESIGN_W / BASE_DESIGN_H) {
    designH = BASE_DESIGN_H;
    designW = Math.min(MAX_DESIGN_W, Math.max(MIN_DESIGN_W, Math.round(BASE_DESIGN_H * aspect)));
  } else {
    designW = MIN_DESIGN_W;
    designH = Math.min(MAX_DESIGN_H, Math.max(BASE_DESIGN_H, Math.round(MIN_DESIGN_W / Math.max(0.5, aspect))));
  }

  const stageScale = Math.min(availW / designW, availH / designH);
  return {
    isAutoRotated,
    availW,
    availH,
    designW,
    designH,
    stageScale,
  };
}

export const App: React.FC = () => {
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<BattlefieldRenderer | null>(null);
  if (!engineRef.current) engineRef.current = new GameEngine(1);
  if (!rendererRef.current) rendererRef.current = new BattlefieldRenderer();

  const engine = engineRef.current;
  if (import.meta.env.DEV) {
    (window as unknown as { __thiefEngine?: GameEngine }).__thiefEngine = engine;
  }
  const renderer = rendererRef.current;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasTransformRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const orientationLockTriedRef = useRef(false);

  const [viewport, setViewport] = useState(readViewportSize);
  const stageMetrics = computeStageMetrics(viewport.w, viewport.h);
  const { isAutoRotated, designW, designH, stageScale } = stageMetrics;
  const isAutoRotatedRef = useRef(isAutoRotated);
  isAutoRotatedRef.current = isAutoRotated;
  const stageScaleRef = useRef(stageScale);
  stageScaleRef.current = stageScale;

  const [fontSizeMode, setFontSizeMode] = useState<UiFontSizeMode>(readInitialFontMode);
  const cycleFontSize = () => {
    setFontSizeMode((prev) => {
      const next: UiFontSizeMode =
        prev === 'normal' ? 'large' : prev === 'large' ? 'xlarge' : 'normal';
      try {
        localStorage.setItem(FONT_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  // Virtual Landscape Stage always provides a full desktop-width canvas (>=1280x780),
  // scaled uniformly to fill 100% of any viewport with 0px scroll.
  const isDesktopStage = true;
  const uiScale =
    fontSizeMode === 'normal' ? 0.92 : fontSizeMode === 'xlarge' ? 1.1 : 1.0;

  const [activeTab, setActiveTab] = useState<BottomTab>('thief');
  const [techSubTab, setTechSubTab] = useState<TechSubTab>('attr');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [hiddenStatsOpen, setHiddenStatsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const autoSubmitBusyRef = useRef(false);
  const [, setUiTick] = useState(0);

  // Track viewport orientation & resize for forced default-landscape stage
  useEffect(() => {
    const syncViewport = () => setViewport(readViewportSize());
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
    };
  }, []);

  // Attempt native Screen Orientation landscape lock on first user interaction
  const tryLockLandscape = () => {
    if (orientationLockTriedRef.current) return;
    orientationLockTriedRef.current = true;
    try {
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      orient?.lock?.('landscape')?.catch(() => {
        // Unsupported in mobile Safari; CSS +90deg stage handles portrait seamlessly
      });
    } catch {
      // Ignore unsupported environments
    }
  };

  // 60fps Game Loop + Throttled 15fps React HUD Sync + Immediate Action Sync
  useEffect(() => {
    const unsub = engine.subscribe(() => setUiTick((t) => (t + 1) & 0x3fffffff));

    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      engine.update(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        // IMPORTANT: Use clientWidth/clientHeight (true un-rotated logical CSS dimensions),
        // NOT getBoundingClientRect() which swaps width & height when CSS-rotated +90deg!
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (cw > 0 && ch > 0) {
          // Account for virtual stageScale so 1920x1080 / 2560x1440 stay razor-sharp!
          const effectiveDpr = Math.min(
            2.5,
            (window.devicePixelRatio || 1) * Math.max(1, stageScaleRef.current)
          );
          const targetW = Math.max(1, Math.round(cw * effectiveDpr));
          const targetH = Math.max(1, Math.round(ch * effectiveDpr));
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = '#0b0e14';
            ctx.fillRect(0, 0, targetW, targetH);

            // Uniform scale preserves 1:1 sprite aspect ratio & circular range rings!
            const scale = Math.min(targetW / WORLD_WIDTH, targetH / WORLD_HEIGHT);
            const offsetX = (targetW - WORLD_WIDTH * scale) * 0.5;
            const offsetY = (targetH - WORLD_HEIGHT * scale) * 0.5;
            canvasTransformRef.current = {
              scale: scale / effectiveDpr,
              offsetX: offsetX / effectiveDpr,
              offsetY: offsetY / effectiveDpr,
            };

            ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
            renderer.render(ctx, engine, dt);
          }
        }
      }

      uiAccum += dt;
      if (uiAccum >= 0.066) {
        uiAccum = 0;
        setUiTick((t) => (t + 1) & 0x3fffffff);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      unsub();
    };
  }, [engine, renderer]);

  // Classic KK Hotkeys (F, Z, X, A, T, G, Space, TAB, F4, 1..8)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        setHiddenStatsOpen((v) => !v);
        return;
      }
      if (e.key === 'F4') {
        e.preventDefault();
        setArchiveOpen((v) => !v);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        engine.togglePause();
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'f') engine.evolveThief();
      else if (k === 'z') {
        if (activeTab === 'challenge') engine.triggerGoldPig();
        else engine.castStomp();
      } else if (k === 'x') engine.toggleAutoChallenge(1);
      else if (k === 'a') engine.upgradeCombatUtility('attackSpeed');
      else if (k === 't') engine.toggleBulkMode();
      else if (k === 'g') engine.mergeAllEquip();
      else if (k === '1') setActiveTab('thief');
      else if (k === '2') setActiveTab('equip');
      else if (k === '3') setActiveTab('challenge');
      else if (k === '4') setActiveTab('tech');
      else if (k === '5') setActiveTab('tianshu');
      else if (k === '6') setActiveTab('gamble');
      else if (k === '7') setActiveTab('defense');
      else if (k === '8') setActiveTab('quests');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, activeTab]);

  // Exact pointer-to-world coordinate mapping for BOTH native landscape (0deg)
  // and auto-rotated portrait (+90deg clockwise via translateX(100vw) rotate(90deg))!
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    tryLockLandscape();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(1, canvas.clientWidth);
    const ch = Math.max(1, canvas.clientHeight);

    let localX: number;
    let localY: number;
    if (isAutoRotatedRef.current) {
      // +90deg clockwise: local +x runs down (+clientY), local +y runs left (-clientX from rect.right)
      localX = ((e.clientY - rect.top) / Math.max(1, rect.height)) * cw;
      localY = ((rect.right - e.clientX) / Math.max(1, rect.width)) * ch;
    } else {
      localX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * cw;
      localY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * ch;
    }

    const { scale, offsetX, offsetY } = canvasTransformRef.current;
    const worldX = (localX - offsetX) / scale;
    const worldY = (localY - offsetY) / scale;
    engine.handleCanvasTap(worldX, worldY);
  };

  const { state } = engine;
  const activeHero = getHeroDef(state.heroId);

  // Automatically persist finalized Infinite Abyss runs (Cash-Out or Defeat) to SQLite Leaderboard!
  useEffect(() => {
    if (!state.abyss.autoSubmitPending || autoSubmitBusyRef.current) return;
    autoSubmitBusyRef.current = true;
    const payload = engine.getLeaderboardSubmitPayload(getSavedPlayerName());
    void leaderboardService
      .submitScore(payload)
      .then((res) => {
        if (res.ok) {
          engine.recordLeaderboardSubmitted(res.rank, payload.score);
          engine.showToast(
            `🏆 已自动记录排名！当前排名第 #${res.rank} 名（${payload.score.toLocaleString()}分）`
          );
        }
      })
      .catch(() => {
        engine.state.abyss.autoSubmitPending = false;
      })
      .finally(() => {
        autoSubmitBusyRef.current = false;
      });
  }, [engine, state.abyss.autoSubmitPending]);

  const isMaxEvo = state.thief.evoLevel >= 51;
  const nextEvo = getEvoCost(state.thief.evoLevel + 1);
  const nextGod = getGodhoodCost(state.thief.godhoodLevel + 1);
  const canEvoNotify = isMaxEvo
    ? state.wood >= nextGod.wood && state.gold >= nextGod.gold
    : state.wood >= nextEvo.wood && state.gold >= nextEvo.gold;
  const pigReadyNotify = state.challenges.pigCharges > 0;
  const badges = computeDockBadges(engine);

  const nBoxCost = engine.getEquipBoxCost('N');
  const rBoxCost = engine.getEquipBoxCost('R');
  const canBuyN = state.gold >= nBoxCost;
  const canBuyR = state.gold >= rBoxCost;

  const renderTabBadge = (count: number) =>
    count > 0 ? <span className="tab-badge">{count > 9 ? '9+' : count}</span> : null;

  const stageTransform = isAutoRotated
    ? `translate(-50%, -50%) rotate(90deg) scale(${stageScale.toFixed(5)})`
    : `translate(-50%, -50%) scale(${stageScale.toFixed(5)})`;

  return (
    <div className="app-viewport" onPointerDown={tryLockLandscape}>
      <div
        className={`app-landscape-stage ${isAutoRotated ? 'auto-rotated' : ''}`}
        data-landscape-rotated={isAutoRotated ? 'true' : 'false'}
        data-stage-size="desktop"
        data-stage-scale={stageScale.toFixed(4)}
        data-font-mode={fontSizeMode}
        style={
          {
            '--ui-scale': uiScale,
            width: `${designW}px`,
            height: `${designH}px`,
            transform: stageTransform,
          } as React.CSSProperties
        }
      >
        {/* Top Single-Row Landscape HUD */}
        <TopHud
          state={state}
          derived={engine.derived}
          isDesktopStage={isDesktopStage}
          f4BadgeCount={badges.f4Count}
          fontSizeMode={fontSizeMode}
          onCycleFontSize={cycleFontSize}
          onToggleBgm={() => engine.toggleBgm()}
          onCycleSpeed={() => engine.cycleSpeed()}
          onTogglePause={() => engine.togglePause()}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenArchive={() => setArchiveOpen(true)}
          onOpenHiddenStats={() => setHiddenStatsOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onEnterInfiniteAbyss={() => engine.enterInfiniteAbyssFromPlaza()}
          onQuickEnableAutoChallenge1={() => {
            if (!engine.state.challenges.autoChallenge1) {
              engine.toggleAutoChallenge(1);
            }
            setActiveTab('challenge');
          }}
          onQuickJumpWoodTech={() => {
            setTechSubTab('resource');
            setActiveTab('tech');
          }}
        />

        {/* Main Landscape Split: Left Battlefield (50-51%) | Right Command Dock (49-50%) */}
        <div className="landscape-body">
          {/* Left-Center Widescreen Battlefield Pane */}
          <section className="battlefield-pane">
            <div className="battlefield-wrap">
              <canvas
                ref={canvasRef}
                className="battlefield-canvas"
                data-thief-pos={`${Math.round(state.thief.x)},${Math.round(state.thief.y)}`}
                onPointerDown={handlePointerDown}
              />
              <BattlefieldOverlay
                engine={engine}
                onEnterPlazaTab={() => setActiveTab('challenge')}
                onJumpDefense={() => setActiveTab('defense')}
                onOpenLeaderboard={() => setLeaderboardOpen(true)}
              />
            </div>

            {/* Quick-Action Hotbar Anchored Cleanly Below Canvas (Never Covers Track or Hero) */}
            <div className="battlefield-hotbar">
              <button
                type="button"
                className={`hotbar-btn ${pigReadyNotify ? 'hotbar-pig-ready' : ''}`}
                onClick={() => engine.triggerGoldPig()}
                title="召唤无敌金猪 · 30秒30倍偷金"
              >
                <GameIcon name="gold_pig" size="var(--icon-xs)" />
                {isDesktopStage ? (
                  <span className="hud-desktop-only">金猪({state.challenges.pigCharges}/3)</span>
                ) : (
                  <span className="hud-mobile-only">猪{state.challenges.pigCharges}</span>
                )}
              </button>

              <button
                type="button"
                className={`hotbar-btn ${canEvoNotify ? 'hotbar-ready' : ''}`}
                onClick={() => engine.evolveThief()}
                title={isMaxEvo ? '✨ 神格飞升 (F) · 无上限破界增伤与偷金' : '潜能进化 (F) · 消耗木材+金币'}
              >
                <GameIcon name="evolve" size="var(--icon-xs)" />
                {isDesktopStage ? (
                  <span className="hud-desktop-only">
                    {isMaxEvo ? `✨神格${state.thief.godhoodLevel}重` : `进化Lv.${state.thief.evoLevel}`}
                  </span>
                ) : (
                  <span className="hud-mobile-only">
                    {isMaxEvo ? `神${state.thief.godhoodLevel}` : `进${state.thief.evoLevel}`}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`hotbar-btn ${
                  state.gateDangerActive && state.thief.stompCooldown <= 0
                    ? 'hotbar-danger-pulse'
                    : state.thief.stompCooldown <= 0
                    ? 'hotbar-ready'
                    : ''
                }`}
                onClick={() => engine.castHeroUltimate()}
                title={`Z · ${activeHero.ultName} (${activeHero.ultCd}s) — ${activeHero.ultDesc}`}
              >
                {isDesktopStage ? (
                  <span className="hud-desktop-only">
                    {state.thief.stompCooldown > 0
                      ? `${activeHero.ultIcon}${activeHero.ultShortLabel} ${Math.ceil(state.thief.stompCooldown)}s`
                      : `${activeHero.ultIcon}${activeHero.ultShortLabel}(Z)`}
                  </span>
                ) : (
                  <span className="hud-mobile-only">
                    {state.thief.stompCooldown > 0
                      ? `${Math.ceil(state.thief.stompCooldown)}s`
                      : `${activeHero.ultIcon}Z`}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`hotbar-btn ${
                  state.gateDangerActive && state.gateAegis.cooldown <= 0
                    ? 'hotbar-danger-pulse'
                    : state.gateAegis.cooldown <= 0
                    ? 'hotbar-ready'
                    : ''
                }`}
                onClick={() => engine.castGateAegis(false)}
                title="🏰 基地守门圣盾 · 击退大门附近敌人15%并眩晕"
              >
                {isDesktopStage ? (
                  <span className="hud-desktop-only">
                    {state.gateAegis.cooldown > 0
                      ? `🏰圣盾 ${Math.ceil(state.gateAegis.cooldown)}s`
                      : '🏰守门圣盾'}
                  </span>
                ) : (
                  <span className="hud-mobile-only">
                    {state.gateAegis.cooldown > 0 ? `${Math.ceil(state.gateAegis.cooldown)}s` : '🏰盾'}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`hotbar-btn ${canBuyN || canBuyR ? 'hotbar-ready' : ''}`}
                onClick={() => engine.buyEquipBox(canBuyR ? 'R' : 'N')}
                title={`一键抽装 (${canBuyR ? `R箱 ${formatExactCost(rBoxCost)}金` : `N箱 ${formatExactCost(nBoxCost)}金`})`}
              >
                <GameIcon name={canBuyR ? 'orb_omni' : 'orb_verdant'} size="var(--icon-xs)" />
                {isDesktopStage ? (
                  <span className="hud-desktop-only">
                    {canBuyR ? `R箱${formatExactCost(rBoxCost)}` : `N箱${formatExactCost(nBoxCost)}`}
                  </span>
                ) : (
                  <span className="hud-mobile-only">{canBuyR ? 'R箱' : 'N箱'}</span>
                )}
              </button>

              <button
                type="button"
                className="hotbar-btn"
                onClick={() => engine.quickSwapLoadout()}
                title="一键换装 (打钱套 ↔ 爆发套)"
              >
                <span>⇄ {state.equipment.activeSetLabel}</span>
              </button>

              <button
                type="button"
                className={`hotbar-btn ${badges.hasBagMerge ? 'hotbar-ready' : ''}`}
                onClick={() => engine.mergeAllEquip()}
                title="全装一键3合1 (快捷键 G · 支持已穿戴原地跨栏合成!)"
              >
                {isDesktopStage ? (
                  <span className="hud-desktop-only">⚒全合(G)</span>
                ) : (
                  <span className="hud-mobile-only">⚒合</span>
                )}
              </button>
            </div>
          </section>

          {/* Right Landscape Command Dock (49-50%) */}
          <aside className="command-dock">
            {/* Live "🎯 下一暴爽突破" One-Click Milestone Bar */}
            <MilestoneBar
              engine={engine}
              onJump={(tab, sub) => {
                if (sub) setTechSubTab(sub);
                setActiveTab(tab);
              }}
            />

            {/* 8-Tab Navigation Bar with Live Actionable Count Badges */}
            <nav className="dock-tabs">
              <button
                type="button"
                className={`dock-tab ${activeTab === 'thief' ? 'active' : ''}`}
                onClick={() => setActiveTab('thief')}
              >
                {renderTabBadge(badges.tabs.thief)}
                <GameIcon
                  name={state.thief.evoLevel >= 6 || state.archiveHook.activeMaskSkin ? 'thief_evolved' : 'thief_base'}
                  size="var(--icon-sm)"
                />
                <span>小偷</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'equip' ? 'active' : ''}`}
                onClick={() => setActiveTab('equip')}
              >
                {renderTabBadge(badges.tabs.equip)}
                <GameIcon name="orb_omni" size="var(--icon-sm)" />
                <span>装备</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'challenge' ? 'active' : ''}`}
                onClick={() => setActiveTab('challenge')}
              >
                {renderTabBadge(badges.tabs.challenge)}
                <GameIcon name="gold_pig" size="var(--icon-sm)" />
                <span>挑战</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'tech' ? 'active' : ''}`}
                onClick={() => setActiveTab('tech')}
              >
                {renderTabBadge(badges.tabs.tech)}
                <GameIcon name="sword_divine" size="var(--icon-sm)" />
                <span>科技</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'tianshu' ? 'active' : ''}`}
                onClick={() => setActiveTab('tianshu')}
              >
                {renderTabBadge(badges.tabs.tianshu)}
                <GameIcon name="crystal" size="var(--icon-sm)" />
                <span>天书</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'gamble' ? 'active' : ''}`}
                onClick={() => setActiveTab('gamble')}
              >
                {renderTabBadge(badges.tabs.gamble)}
                <GameIcon name="crimson_gem" size="var(--icon-sm)" />
                <span>肉鸽</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'defense' ? 'active' : ''} ${
                  state.gateDangerActive ? 'tab-danger-pulse' : ''
                }`}
                onClick={() => setActiveTab('defense')}
              >
                {renderTabBadge(badges.tabs.defense)}
                <GameIcon name="gold_mine" size="var(--icon-sm)" />
                <span>城防</span>
              </button>

              <button
                type="button"
                className={`dock-tab ${activeTab === 'quests' ? 'active' : ''}`}
                onClick={() => setActiveTab('quests')}
              >
                {renderTabBadge(badges.tabs.quests)}
                <GameIcon name="evolve" size="var(--icon-sm)" />
                <span>任务</span>
              </button>
            </nav>

            <div className="drawer-header">
              <span className="drawer-title">{TAB_TITLES[activeTab]}</span>
              <button
                type="button"
                className={`bulk-pill ${state.bulkMode === 10 ? 'active-10' : ''}`}
                onClick={() => engine.toggleBulkMode()}
                title="切换单次/十连批量升级 (快捷键 T)"
              >
                <span>十连(T)</span>
                <span>×{state.bulkMode}</span>
              </button>
            </div>

            <ZeroScrollFitBox resetKey={`${activeTab}-${techSubTab}-${fontSizeMode}-${designW}x${designH}`}>
              {activeTab === 'thief' && (
                <ThiefPanel
                  engine={engine}
                  onQuickJump={(tab, sub) => {
                    if (sub) setTechSubTab(sub);
                    setActiveTab(tab);
                  }}
                />
              )}
              {activeTab === 'equip' && <EquipmentPanel engine={engine} />}
              {activeTab === 'challenge' && <ChallengePanel engine={engine} />}
              {activeTab === 'tech' && (
                <TechHubPanel
                  engine={engine}
                  activeSub={techSubTab}
                  onChangeSub={setTechSubTab}
                />
              )}
              {activeTab === 'tianshu' && (
                <AmpTianShuPanel
                  engine={engine}
                  onJumpAmpTech={() => {
                    setTechSubTab('amp');
                    setActiveTab('tech');
                  }}
                />
              )}
              {activeTab === 'gamble' && <RoguelikePanel engine={engine} />}
              {activeTab === 'defense' && (
                <DefensePanel
                  engine={engine}
                  onQuickJump={(tab, sub) => {
                    if (sub) setTechSubTab(sub);
                    setActiveTab(tab);
                  }}
                />
              )}
              {activeTab === 'quests' && <QuestsPanel engine={engine} />}
            </ZeroScrollFitBox>
          </aside>
        </div>

        {/* Modals: Inside .app-landscape-stage so they auto-rotate & stay constrained to 100% stage bounds */}
        <HeroSelectModal engine={engine} />
        <RoguelikeModals engine={engine} onOpenLeaderboard={() => setLeaderboardOpen(true)} />
        {leaderboardOpen && (
          <LeaderboardModal engine={engine} onClose={() => setLeaderboardOpen(false)} />
        )}
        {guideOpen && <GuideModal engine={engine} onClose={() => setGuideOpen(false)} />}
        {settingsOpen && <SettingsModal engine={engine} onClose={() => setSettingsOpen(false)} />}
        {archiveOpen && <ArchiveModal engine={engine} onClose={() => setArchiveOpen(false)} />}
        {hiddenStatsOpen && (
          <HiddenStatsModal engine={engine} onClose={() => setHiddenStatsOpen(false)} />
        )}
      </div>
    </div>
  );
};
