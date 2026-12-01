import React, { useState } from 'react';
import type { GameEngine } from '../core/engine';
import { TRIAL_MUTATORS } from '../core/stage2Data';
import type { GameMode, TierMultiplier, TrialId } from '../core/types';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({ engine, onClose }) => {
  const { state } = engine;
  const [pickMode, setPickMode] = useState<GameMode>(state.mode);
  const [pickN, setPickN] = useState<number>(state.difficulty);
  const [pickTier, setPickTier] = useState<TierMultiplier>(state.tierMult);
  const [pickTrials, setPickTrials] = useState<TrialId[]>([...state.activeTrials]);

  const toggleTrial = (id: TrialId) => {
    setPickTrials((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 386, maxHeight: '88%' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 900, color: '#fef08a' }}>⚙ 游戏设置与模式选择</span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 16, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* 6 Official Switches */}
        <div className="section-label" style={{ marginTop: 0 }}>
          <span>6 项官方游戏开关</span>
        </div>
        <div className="grid-2" style={{ marginBottom: 10 }}>
          {(
            [
              ['muted', '静音音效 (SFX)'],
              ['autoEvolve', '自动潜能进化'],
              ['autoMergeEquip', '自动装备3合1'],
              ['showRangeRing', '显示攻击范围圈'],
              ['hideFloatingText', '隐藏普通飘字(省电)'],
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
                padding: '5px 7px',
              }}
            >
              <span style={{ fontSize: 10.5, fontWeight: 700 }}>{label}</span>
              <input
                type="checkbox"
                checked={state.settings[key]}
                onChange={(e) => engine.updateSetting(key, e.target.checked)}
                style={{ accentColor: '#fbbf24' }}
              />
            </label>
          ))}
        </div>

        {/* Mode Picker: Casual / Mainline N1~N41 x T1~T4 / Endless 1~100 */}
        <div className="section-label">
          <span>玩法模式选择</span>
        </div>
        <div className="grid-3" style={{ marginBottom: 8 }}>
          {(
            [
              ['casual', '休闲挂机模式', '48血·舒缓刷钱'],
              ['main', '主线战役', 'N1~N41 × T1~T4'],
              ['endless', '无尽100层', '极限爬塔·开Y箱'],
            ] as const
          ).map(([m, name, sub]) => (
            <button
              key={m}
              type="button"
              className={`df-card clickable ${pickMode === m ? 'affordable' : ''}`}
              onClick={() => setPickMode(m)}
              style={{ padding: '5px 5px', alignItems: 'center', textAlign: 'center' }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, color: pickMode === m ? '#fef08a' : '#f8fafc' }}>
                {name}
              </div>
              <div style={{ fontSize: 9, color: '#94a3b8' }}>{sub}</div>
            </button>
          ))}
        </div>

        {/* N1~N41 Slider + T1~T4 Selector */}
        {pickMode !== 'casual' && (
          <div className="df-card" style={{ marginBottom: 8, padding: '7px 9px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#fef08a' }}>
                难度等级：N{pickN} {pickN >= 25 ? '(直购Y箱解锁)' : pickN >= 6 ? '(高阶水晶)' : ''}
              </span>
              <div style={{ display: 'flex', gap: 3 }}>
                {([1, 2, 3, 4] as TierMultiplier[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`hud-btn-mini ${pickTier === t ? 'active-tier' : ''}`}
                    style={{
                      background: pickTier === t ? '#ca8a04' : '#1e1a2e',
                      color: pickTier === t ? '#fffbeb' : '#94a3b8',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#94a3b8' }}>
              <span>N1 新手</span>
              <span>N6 天书</span>
              <span>N15 猛犸</span>
              <span>N25 Y装</span>
              <span>N41 终极</span>
            </div>
          </div>
        )}

        {/* 6 Trial Mutators Checkboxes (unlocking 6 Sacred Relics!) */}
        <div className="section-label">
          <span>6 大试炼词条（勾选通关永久点亮对应【圣器】）</span>
        </div>
        <div className="grid-2" style={{ marginBottom: 10 }}>
          {TRIAL_MUTATORS.map((t) => {
            const checked = pickTrials.includes(t.id);
            return (
              <label
                key={t.id}
                className={`df-card clickable ${checked ? 'cliff-warn' : ''}`}
                style={{ padding: '5px 7px', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: checked ? '#fef08a' : '#e2e8f0' }}>
                    {t.name}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleTrial(t.id)}
                    style={{ accentColor: '#ef4444' }}
                  />
                </div>
                <div style={{ fontSize: 9, color: '#fca5a5' }}>{t.effect}</div>
                <div style={{ fontSize: 8.8, color: '#4ade80' }}>圣器「{t.relicName}」: {t.relicBonus}</div>
              </label>
            );
          })}
        </div>

        <button
          type="button"
          className="df-btn df-btn-primary"
          style={{ width: '100%', padding: '9px', fontSize: 12.5 }}
          onClick={() => {
            engine.startNewRun({
              mode: pickMode,
              difficulty: pickMode === 'casual' ? 1 : pickN,
              tierMult: pickMode === 'casual' ? 1 : pickTier,
              activeTrials: pickTrials,
            });
            onClose();
          }}
        >
          以所选配置开始新对局
        </button>
      </div>
    </div>
  );
};
