import React from 'react';
import type { GameEngine } from '../core/engine';
import { TALENT_POOL, TREASURE_POOL } from '../core/stage2Data';

interface Props {
  engine: GameEngine;
}

export const RoguelikeModals: React.FC<Props> = ({ engine }) => {
  const { state } = engine;
  const rl = state.roguelike;

  // 1. Start-of-Run Talent 3-Pick Modal
  if (rl.talentModalOpen && !rl.talentId) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card modal-wide" style={{ maxWidth: 820 }}>
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a' }}>
              ✨ 开局天赋三选一
            </div>
            <div className="card-desc" style={{ marginTop: 4 }}>
              本局永久生效 · T0神级天赋【窃锋渐长】可随偷金次数无限叠加
            </div>
          </div>

          <div className="grid-3">
            {rl.talentChoices.map((tid) => {
              const def = TALENT_POOL.find((t) => t.id === tid)!;
              return (
                <button
                  key={tid}
                  type="button"
                  className="df-card clickable affordable"
                  onClick={() => engine.pickTalent(tid)}
                  style={{
                    textAlign: 'left',
                    minHeight: 136,
                    borderColor: def.tier === 'T0' ? '#facc15' : 'rgba(148,163,184,0.45)',
                    background:
                      def.tier === 'T0'
                        ? 'linear-gradient(135deg, rgba(133,77,14,0.52), rgba(24,18,38,0.96))'
                        : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: def.color }}>{def.name}</span>
                    <span
                      className="badge-mini"
                      style={{
                        background: def.tier === 'T0' ? '#ca8a04' : '#334155',
                        color: def.tier === 'T0' ? '#fffbeb' : '#e2e8f0',
                      }}
                    >
                      {def.tier}
                    </span>
                  </div>
                  <div className="card-desc" style={{ marginTop: 6 }}>
                    {def.desc}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8, fontSize: 'var(--fs-sm)', fontWeight: 900, color: '#fde047' }}>
                    点击选择 →
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
            <button
              type="button"
              className="df-btn"
              onClick={() => engine.dismissTalentModal()}
              style={{ padding: '7px 22px' }}
            >
              稍后在【肉鸽】面板选择
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. 12:00 Treasure 3-Pick Modal
  if (rl.treasureModalOpen) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card modal-wide" style={{ maxWidth: 820 }}>
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a' }}>
              🎁 12分钟宝物三选一
            </div>
            <div className="card-desc" style={{ marginTop: 4 }}>
              策略核心：没出「1分钟3倍金」或「金猪」可放弃攒重Roll，留到三猪齐发！
            </div>
          </div>

          <div className="grid-3">
            {rl.treasureChoices.map((trId) => {
              const def = TREASURE_POOL.find((t) => t.id === trId)!;
              return (
                <button
                  key={trId}
                  type="button"
                  className="df-card clickable affordable"
                  onClick={() => engine.pickTreasure(trId)}
                  style={{
                    textAlign: 'left',
                    minHeight: 126,
                    borderColor: def.tier === 'T0' ? '#facc15' : 'rgba(148,163,184,0.45)',
                    background:
                      def.tier === 'T0'
                        ? 'linear-gradient(135deg, rgba(161,98,7,0.52), rgba(20,16,32,0.96))'
                        : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: def.color }}>{def.name}</span>
                    <span
                      className="badge-mini"
                      style={{
                        background: def.tier === 'T0' ? '#d97706' : '#334155',
                        color: '#fffbeb',
                      }}
                    >
                      {def.tier}
                    </span>
                  </div>
                  <div className="card-desc" style={{ marginTop: 6 }}>{def.desc}</div>
                </button>
              );
            })}
          </div>

          <div className="grid-2" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="df-btn df-btn-frost"
              onClick={() => engine.skipTreasureForReroll()}
              style={{ padding: '9px 10px', fontSize: 'var(--fs-md)' }}
            >
              放弃并 +1 重Roll次数
            </button>

            <button
              type="button"
              className="df-btn df-btn-primary"
              disabled={rl.treasureRerolls <= 0}
              onClick={() => engine.rerollTreasureChoices()}
              style={{ padding: '9px 10px', fontSize: 'var(--fs-md)' }}
            >
              重Roll (剩余 {rl.treasureRerolls} 次)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
