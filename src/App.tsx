import React, { useEffect, useRef, useState } from 'react';
import { WORLD_HEIGHT, WORLD_WIDTH } from './core/constants';
import { GameEngine } from './core/engine';
import { getEvoCost } from './core/formulas';
import type { BottomTab } from './core/types';
import { BattlefieldRenderer } from './render/BattlefieldRenderer';
import { ArchiveModal } from './ui/ArchiveModal';
import { BattlefieldOverlay } from './ui/BattlefieldOverlay';
import { ChallengePanel } from './ui/ChallengePanel';
import { DefensePanel } from './ui/DefensePanel';
import { EquipmentPanel } from './ui/EquipmentPanel';
import { GameIcon } from './ui/GameIcon';
import { HiddenStatsModal } from './ui/HiddenStatsModal';
import { RoguelikeModals } from './ui/RoguelikeModals';
import { RoguelikePanel } from './ui/RoguelikePanel';
import { SettingsModal } from './ui/SettingsModal';
import { TechHubPanel, type TechSubTab } from './ui/TechHubPanel';
import { ThiefPanel } from './ui/ThiefPanel';
import { TopHud } from './ui/TopHud';

const TAB_TITLES: Record<BottomTab, string> = {
  thief: '小偷面板 · 进化与赌词条',
  challenge: '【挑战中心】12格 · 金猪暴富',
  tech: '【属性 / 资源 / 增幅 / 天书】科技中心',
  equip: '【装备商店】11阶 · 黄砖3合1 · 点圣吞噬',
  gamble: '【博弈肉鸽】投资 · 四合一 · 梭哈 · 幸运',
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
  const [techSubTab, setTechSubTab] = useState<TechSubTab>('attr');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [hiddenStatsOpen, setHiddenStatsOpen] = useState(false);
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

          const scale = Math.min(targetW / WORLD_WIDTH, targetH / WORLD_HEIGHT);
          const offsetX = (targetW - WORLD_WIDTH * scale) * 0.5;
          const offsetY = (targetH - WORLD_HEIGHT * scale) * 0.5;
          canvasTransformRef.current = {
            scale: scale / dpr,
            offsetX: offsetX / dpr,
            offsetY: offsetY / dpr,
          };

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

  // Classic KK Hotkeys (F, Z, X, A, T, G, TAB, F4, 1..6)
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
      else if (k === '2') setActiveTab('challenge');
      else if (k === '3') setActiveTab('tech');
      else if (k === '4') setActiveTab('equip');
      else if (k === '5') setActiveTab('gamble');
      else if (k === '6') setActiveTab('defense');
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
  const luckyNotify = state.roguelike.luckyPoints > 0 || !state.roguelike.talentId;
  const crystalNotify =
    state.crystals >= 100 && state.tianshuSlots.some((s) => s.skillId === null);

  return (
    <div className="app-viewport">
      <div className="phone-shell">
        {/* Top Currency & Wave Status HUD */}
        <TopHud
          state={state}
          onCycleSpeed={() => engine.cycleSpeed()}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenArchive={() => setArchiveOpen(true)}
          onOpenHiddenStats={() => setHiddenStatsOpen(true)}
        />

        {/* Upper Half: 60fps Dark-Fantasy Interactive Battlefield */}
        <div className="battlefield-wrap">
          <canvas
            ref={canvasRef}
            className="battlefield-canvas"
            onPointerDown={handlePointerDown}
          />
          <BattlefieldOverlay
            engine={engine}
            onEnterPlazaTab={() => setActiveTab('challenge')}
          />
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
            {activeTab === 'tech' && (
              <TechHubPanel
                engine={engine}
                activeSub={techSubTab}
                onChangeSub={setTechSubTab}
              />
            )}
            {activeTab === 'equip' && <EquipmentPanel engine={engine} />}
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
          </div>
        </section>

        {/* Bottom 6-Tab Navigation Bar */}
        <nav className="bottom-nav bottom-nav-6">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'thief' ? 'active' : ''}`}
            onClick={() => setActiveTab('thief')}
          >
            {canEvoNotify && <span className="nav-dot" />}
            <GameIcon
              name={state.thief.evoLevel >= 6 || state.archiveHook.activeMaskSkin ? 'thief_evolved' : 'thief_base'}
              size={19}
            />
            <span>小偷</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'challenge' ? 'active' : ''}`}
            onClick={() => setActiveTab('challenge')}
          >
            {pigReadyNotify && <span className="nav-dot" />}
            <GameIcon name="gold_pig" size={19} />
            <span>挑战</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'tech' ? 'active' : ''}`}
            onClick={() => setActiveTab('tech')}
          >
            {crystalNotify && <span className="nav-dot" />}
            <GameIcon name="sword_divine" size={19} />
            <span>科技</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'equip' ? 'active' : ''}`}
            onClick={() => setActiveTab('equip')}
          >
            <GameIcon name="orb_omni" size={19} />
            <span>装备</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'gamble' ? 'active' : ''}`}
            onClick={() => setActiveTab('gamble')}
          >
            {luckyNotify && <span className="nav-dot" />}
            <GameIcon name="crimson_gem" size={19} />
            <span>博弈</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'defense' ? 'active' : ''}`}
            onClick={() => setActiveTab('defense')}
          >
            <GameIcon name="gold_mine" size={19} />
            <span>防线</span>
          </button>
        </nav>

        {/* Modals: Talent/Treasure 3-Pick, Settings/Mode/Trials, F4 Archive, TAB Hidden Stats */}
        <RoguelikeModals engine={engine} />
        {settingsOpen && <SettingsModal engine={engine} onClose={() => setSettingsOpen(false)} />}
        {archiveOpen && <ArchiveModal engine={engine} onClose={() => setArchiveOpen(false)} />}
        {hiddenStatsOpen && (
          <HiddenStatsModal engine={engine} onClose={() => setHiddenStatsOpen(false)} />
        )}
      </div>
    </div>
  );
};
