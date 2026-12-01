import React from 'react';
import { DIFFICULTY_PRESETS } from '../core/constants';
import type { GameEngine } from '../core/engine';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({ engine, onClose }) => {
  const { state } = engine;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 900, color: '#fef08a' }}>⚙ 设置与难度</span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 16, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* Toggles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
          <label
            className="df-card"
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
          >
            <span style={{ fontSize: 12, fontWeight: 700 }}>静音音效 (WebAudio SFX)</span>
            <input
              type="checkbox"
              checked={state.settings.muted}
              onChange={(e) => engine.setMuted(e.target.checked)}
              style={{ accentColor: '#fbbf24' }}
            />
          </label>

          <label
            className="df-card"
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
          >
            <span style={{ fontSize: 12, fontWeight: 700 }}>自动潜能进化 (满足木金即升)</span>
            <input
              type="checkbox"
              checked={state.settings.autoEvolve}
              onChange={(e) => engine.setAutoEvolve(e.target.checked)}
              style={{ accentColor: '#fbbf24' }}
            />
          </label>

          <label
            className="df-card"
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
          >
            <span style={{ fontSize: 12, fontWeight: 700 }}>显示小偷攻击范围圈</span>
            <input
              type="checkbox"
              checked={state.settings.showRangeRing}
              onChange={(e) => engine.setShowRangeRing(e.target.checked)}
              style={{ accentColor: '#fbbf24' }}
            />
          </label>
        </div>

        {/* Difficulty Selector */}
        <div className="section-label">
          <span>选择难度（备战倒计时可无损切换，局内切换将重开）</span>
        </div>
        <div className="grid-2" style={{ marginBottom: 12 }}>
          {DIFFICULTY_PRESETS.map((preset) => {
            const active = state.difficulty === preset.n;
            return (
              <button
                key={preset.n}
                type="button"
                className={`df-card clickable ${active ? 'affordable' : ''}`}
                onClick={() => {
                  engine.setDifficulty(preset.n);
                  onClose();
                }}
                style={{ textAlign: 'left', padding: '6px 8px' }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 800, color: active ? '#fef08a' : '#f8fafc' }}>
                  {preset.label}
                </div>
                <div style={{ fontSize: 9.5, color: '#94a3b8' }}>{preset.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Concise Mechanics Reference */}
        <div
          style={{
            background: 'rgba(10, 9, 18, 0.72)',
            border: '1px solid rgba(148,163,184,0.18)',
            borderRadius: 10,
            padding: '8px 10px',
            fontSize: 10.5,
            color: '#cbd5e1',
            lineHeight: 1.5,
            marginBottom: 12,
          }}
        >
          <div>• <b>点击地图</b>：0帧瞬移（带0.15s后摇），站「★黄金站位角」可同时覆盖跑道与金矿。</div>
          <div>• <b>基地32血策略</b>：阶段BOSS漏掉扣10血，满血可战略放跑第25/30/35波BOSS（剩2血不败），第40波终极BOSS不可放跑！</div>
          <div>• <b>护甲无视</b>：护甲仅减免白字普攻，敏捷物理波与智力法术波 <b>100%无视护甲</b>！</div>
        </div>

        <button
          type="button"
          className="df-btn"
          style={{ width: '100%', borderColor: '#f87171', color: '#fecaca' }}
          onClick={() => {
            engine.restart(state.difficulty);
            onClose();
          }}
        >
          重新开始当前难度 (N{state.difficulty})
        </button>
      </div>
    </div>
  );
};
