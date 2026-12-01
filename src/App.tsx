import React, { useEffect, useRef, useState } from 'react';
import { WORLD_HEIGHT, WORLD_WIDTH } from './core/constants';
import { GameEngine } from './core/engine';
import { getEvoCost } from './core/formulas';
import type { BottomTab } from './core/types';
import { BattlefieldRenderer } from './render/BattlefieldRenderer';
import { AttrTechPanel } from './ui/AttrTechPanel';
import { BattlefieldOverlay } from './ui/BattlefieldOverlay';
import { ChallengePanel } from './ui/ChallengePanel';
import { DefensePanel } from './ui/DefensePanel';
import { GameIcon } from './ui/GameIcon';
import { ResShopPanel } from './ui/ResShopPanel';
import { SettingsModal } from './ui/SettingsModal';
import { ThiefPanel } from './ui/ThiefPanel';
import { TopHud } from './ui/TopHud';

const TAB_TITLES: Record<BottomTab, string> = {
  thief: '小偷面板 · 进化与赌词条',
  challenge: '【挑战中心】12格 · 金猪暴富',
  attr: '【属性科技】四档攻击与价格断崖',
  resource: '【资源科技】&【高级商店】',
  defense: '【可升级金矿】&【防御箭塔】',
};

export const App: React.FC = () => {
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<BattlefieldRenderer | null>(null);
  if (!engineRef.current) engineRef.current = new GameEngine(1);
  if (!rendererRef.current) rendererRef.current = new BattlefieldRenderer();

  const engine = engineRef.current;
  const renderer = rendererRef.current;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasTransformRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });

  const [activeTab, setActiveTab] = useState<BottomTab>('thief');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [, setUiTick] = useState(0);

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

      // Render Battlefield Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.round(rect.width * dpr));
        const targetH = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.fillStyle = '#0b0e14';
          ctx.fillRect(0, 0, targetW, targetH);

          // Fit logical WORLD_WIDTH x WORLD_HEIGHT crisply inside canvas
          const scale = Math.min(targetW / WORLD_WIDTH, targetH / WORLD_HEIGHT);
          const offsetX = (targetW - WORLD_WIDTH * scale) * 0.5;
          const offsetY = (targetH - WORLD_HEIGHT * scale) * 0.5;
          canvasTransformRef.current = { scale: scale / dpr, offsetX: offsetX / dpr, offsetY: offsetY / dpr };

          ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
          renderer.render(ctx, engine, dt);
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

  // Classic KK Hotkeys (desktop convenience, never blocks touch)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      if (k === 'f') engine.evolveThief();
      else if (k === 'z') {
        if (activeTab === 'challenge') engine.triggerGoldPig();
        else engine.castStomp();
      } else if (k === 'x') engine.toggleAutoChallenge(1);
      else if (k === 'a') engine.upgradeCombatUtility('attackSpeed');
      else if (k === 't') engine.toggleBulkMode();
      else if (k === '1') setActiveTab('thief');
      else if (k === '2') setActiveTab('challenge');
      else if (k === '3') setActiveTab('attr');
      else if (k === '4') setActiveTab('resource');
      else if (k === '5') setActiveTab('defense');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, activeTab]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;
    const { scale, offsetX, offsetY } = canvasTransformRef.current;
    const worldX = (cssX - offsetX) / scale;
    const worldY = (cssY - offsetY) / scale;
    engine.handleCanvasTap(worldX, worldY);
  };

  const { state } = engine;
  const nextEvo = getEvoCost(state.thief.evoLevel + 1);
  const canEvoNotify =
    state.thief.evoLevel < 51 && state.wood >= nextEvo.wood && state.gold >= nextEvo.gold;
  const pigReadyNotify = state.challenges.pigCharges > 0;

  return (
    <div className="app-viewport">
      <div className="phone-shell">
        {/* Top Currency & Wave Status HUD */}
        <TopHud
          state={state}
          onCycleSpeed={() => engine.cycleSpeed()}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Upper Half: 60fps Dark-Fantasy Interactive Battlefield */}
        <div className="battlefield-wrap">
          <canvas
            ref={canvasRef}
            className="battlefield-canvas"
            onPointerDown={handlePointerDown}
          />
          <BattlefieldOverlay engine={engine} />
        </div>

        {/* Lower Half: Single-Handed Module Drawer */}
        <section className="drawer-area">
          <div className="drawer-header">
            <span className="drawer-title">{TAB_TITLES[activeTab]}</span>
            <button
              type="button"
              className={`bulk-pill ${state.bulkMode === 10 ? 'active-10' : ''}`}
              onClick={() => engine.toggleBulkMode()}
              title="切换单次/十连批量升级 (快捷键 T)"
            >
              <span>十连(T):</span>
              <span>×{state.bulkMode}</span>
            </button>
          </div>

          <div className="drawer-scroll">
            {activeTab === 'thief' && <ThiefPanel engine={engine} />}
            {activeTab === 'challenge' && <ChallengePanel engine={engine} />}
            {activeTab === 'attr' && <AttrTechPanel engine={engine} />}
            {activeTab === 'resource' && <ResShopPanel engine={engine} />}
            {activeTab === 'defense' && <DefensePanel engine={engine} />}
          </div>
        </section>

        {/* Bottom 5-Tab Navigation Bar */}
        <nav className="bottom-nav">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'thief' ? 'active' : ''}`}
            onClick={() => setActiveTab('thief')}
          >
            {canEvoNotify && <span className="nav-dot" />}
            <GameIcon name={state.thief.evoLevel >= 6 ? 'thief_evolved' : 'thief_base'} size={20} />
            <span>小偷</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'challenge' ? 'active' : ''}`}
            onClick={() => setActiveTab('challenge')}
          >
            {pigReadyNotify && <span className="nav-dot" />}
            <GameIcon name="gold_pig" size={20} />
            <span>挑战</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'attr' ? 'active' : ''}`}
            onClick={() => setActiveTab('attr')}
          >
            <GameIcon name="sword_divine" size={20} />
            <span>属性</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'resource' ? 'active' : ''}`}
            onClick={() => setActiveTab('resource')}
          >
            <GameIcon name="orb_verdant" size={20} />
            <span>资源</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'defense' ? 'active' : ''}`}
            onClick={() => setActiveTab('defense')}
          >
            <GameIcon name="gold_mine" size={20} />
            <span>防线</span>
          </button>
        </nav>

        {/* Settings & Difficulty Modal */}
        {settingsOpen && <SettingsModal engine={engine} onClose={() => setSettingsOpen(false)} />}
      </div>
    </div>
  );
};
