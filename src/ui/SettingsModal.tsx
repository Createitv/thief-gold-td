import React, { useState } from 'react';
import type { GameEngine } from '../core/engine';
import { HERO_CATALOG } from '../core/heroCatalog';
import { TRIAL_MUTATORS } from '../core/stage2Data';
import type { GameMode, HeroId, TierMultiplier, TrialId } from '../core/types';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({ engine, onClose }) => {
  const { state } = engine;
  const [pickHero, setPickHero] = useState<HeroId | 'ask'>(state.heroId);
  const [pickMode, setPickMode] = useState<GameMode>(state.mode === 'casual' ? 'casual' : 'main');
  const [pickN, setPickN] = useState<number>(state.difficulty);
  const [pickTier, setPickTier] = useState<TierMultiplier>(state.tierMult);
  const [pickTrials, setPickTrials] = useState<TrialId[]>([...state.activeTrials]);

  const toggleTrial = (id: TrialId) => {
    setPickTrials((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a' }}>⚙ 游戏设置与模式选择</span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#cbd5e1', fontSize: 'var(--fs-xl)', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>

        <div className="modal-split-2">
          {/* Left Column: 6 Switches + Mode + Difficulty Slider */}
          <div className="panel-stack">
            <div className="section-label">
              <span>6 项官方游戏开关</span>
            </div>
            <div className="grid-2">
              {(
                [
                  ['muted', '静音音效 (SFX)'],
                  ['bgmMuted', '静音背景音乐 (BGM)'],
                  ['autoEvolve', '自动潜能进化'],
                  ['autoMergeEquip', '自动装备3合1'],
                  ['showRangeRing', '显示攻击范围圈'],
                  ['hideFloatingText', '隐藏普通飘字'],
                  ['hapticsEnabled', 'iOS 震动触感'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="df-card"
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800 }}>{label}</span>
                  <input
                    type="checkbox"
                    checked={state.settings[key]}
                    onChange={(e) => engine.updateSetting(key, e.target.checked)}
                    style={{ accentColor: '#fbbf24', width: 17, height: 17 }}
                  />
                </label>
              ))}
            </div>

            <div className="section-label">
              <span>玩法模式选择</span>
            </div>
            <div className="grid-2">
              {(
                [
                  ['casual', '休闲挂机', '48血·舒缓成长'],
                  ['main', '标准主线', 'N1~N41×T1~4 · 40波通关解锁无穷深渊'],
                ] as const
              ).map(([m, name, sub]) => (
                <button
                  key={m}
                  type="button"
                  className={`df-card clickable ${pickMode === m ? 'affordable' : ''}`}
                  onClick={() => setPickMode(m)}
                  style={{ alignItems: 'center', textAlign: 'center' }}
                >
                  <div className="card-title" style={{ color: pickMode === m ? '#fef08a' : '#ffffff' }}>
                    {name}
                  </div>
                  <div className="card-sub">{sub}</div>
                </button>
              ))}
            </div>
            <div
              className="df-card"
              style={{
                borderColor: 'rgba(192, 132, 252, 0.55)',
                background: 'linear-gradient(135deg, rgba(88, 28, 135, 0.34), rgba(15, 11, 28, 0.94))',
                padding: '6px 10px',
              }}
            >
              <div style={{ fontSize: 'var(--fs-xs)', color: '#e9d5ff', fontWeight: 800, lineHeight: 1.45 }}>
                🌌 <b>无穷深渊 (第41波→∞)</b>：仅限在单局中击败<b>第 40 波终极魔王</b>后，携带本局全套神装从中央广场/通关门户踏入冲榜！无捷径直通！
              </div>
            </div>

            {pickMode !== 'casual' && (
              <div className="df-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span className="card-title" style={{ color: '#fef08a' }}>
                    难度：N{pickN} {pickN >= 25 ? '(Y箱解锁)' : pickN >= 6 ? '(水晶)' : ''}
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {([1, 2, 3, 4] as TierMultiplier[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="hud-btn-mini"
                        style={{
                          background: pickTier === t ? '#ca8a04' : '#25203b',
                          color: pickTier === t ? '#fffbeb' : '#cbd5e1',
                        }}
                        onClick={() => setPickTier(t)}
                      >
                        T{t}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="range"
                  min={1}
                  max={41}
                  value={pickN}
                  onChange={(e) => setPickN(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#fbbf24', marginTop: 4 }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', color: '#cbd5e1' }}>
                  <span>N1</span>
                  <span>N6天书</span>
                  <span>N15猛犸</span>
                  <span>N25Y装</span>
                  <span>N41</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: 6 Trial Mutators + CTA */}
          <div className="panel-stack">
            <div className="section-label">
              <span>6 大试炼词条（勾选通关永久点亮对应【圣器】）</span>
            </div>
            <div className="grid-2">
              {TRIAL_MUTATORS.map((t) => {
                const checked = pickTrials.includes(t.id);
                return (
                  <label
                    key={t.id}
                    className={`df-card clickable ${checked ? 'cliff-warn' : ''}`}
                    style={{ cursor: 'pointer', gap: 3 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span className="card-title" style={{ color: checked ? '#fef08a' : '#ffffff' }}>
                        {t.name}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTrial(t.id)}
                        style={{ accentColor: '#ef4444', width: 17, height: 17 }}
                      />
                    </div>
                    <div className="card-sub" style={{ color: '#fca5a5' }}>{t.effect}</div>
                    <div className="card-sub" style={{ color: '#86efac' }}>圣器「{t.relicName}」: {t.relicBonus}</div>
                  </label>
                );
              })}
            </div>

            <div className="section-label">
              <span>新对局出战传奇英雄</span>
            </div>
            <div className="grid-2" style={{ gap: 6 }}>
              {HERO_CATALOG.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={`df-card clickable ${pickHero === h.id ? 'affordable' : ''}`}
                  onClick={() => setPickHero(h.id)}
                  style={{
                    padding: '6px 8px',
                    borderColor: pickHero === h.id ? h.borderColor : undefined,
                  }}
                >
                  <div className="card-title" style={{ color: pickHero === h.id ? '#fef08a' : '#ffffff', fontSize: 'var(--fs-sm)' }}>
                    {h.emoji} {h.shortClass}
                  </div>
                  <div className="card-sub">{h.ultIcon} {h.ultName}</div>
                </button>
              ))}
            </div>

            <div className="grid-2" style={{ marginTop: 'auto', gap: 8 }}>
              <button
                type="button"
                className="df-btn df-btn-frost"
                style={{ width: '100%', padding: '10px 10px', fontSize: 'var(--fs-sm)' }}
                onClick={() => {
                  engine.startNewRun({
                    mode: pickMode,
                    difficulty: pickMode === 'casual' ? 1 : pickN,
                    tierMult: pickMode === 'casual' ? 1 : pickTier,
                    activeTrials: pickTrials,
                    skipHeroSelect: false,
                  });
                  onClose();
                }}
              >
                ⚔️ 新开一局 (重选英雄)
              </button>
              <button
                type="button"
                className="df-btn df-btn-primary"
                style={{ width: '100%', padding: '10px 10px', fontSize: 'var(--fs-sm)' }}
                onClick={() => {
                  engine.startNewRun({
                    mode: pickMode,
                    difficulty: pickMode === 'casual' ? 1 : pickN,
                    tierMult: pickMode === 'casual' ? 1 : pickTier,
                    activeTrials: pickTrials,
                    heroId: pickHero === 'ask' ? state.heroId : pickHero,
                    skipHeroSelect: pickHero !== 'ask',
                  });
                  onClose();
                }}
              >
                立即以所选配置开局
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
