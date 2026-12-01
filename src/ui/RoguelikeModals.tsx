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
        <div className="modal-card">
          <div style={{ textAlign: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#fef08a' }}>
              ✨ 开局天赋三选一
            </div>
            <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
              本局永久生效 · T0神级天赋【窃锋渐长】可无限叠加
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                    padding: '9px 10px',
                    borderColor: def.tier === 'T0' ? '#facc15' : 'rgba(148,163,184,0.35)',
                    background:
                      def.tier === 'T0'
                        ? 'linear-gradient(135deg, rgba(133,77,14,0.45), rgba(24,18,38,0.95))'
                        : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, fontWeight: 900, color: def.color }}>{def.name}</span>
                    <span
                      className="badge-mini"
                      style={{
                        background: def.tier === 'T0' ? '#ca8a04' : '#334155',
                        color: def.tier === 'T0' ? '#fffbeb' : '#e2e8f0',
                      }}
                    >
                      {def.tier} 天赋
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#e2e8f0', marginTop: 3, lineHeight: 1.4 }}>
                    {def.desc}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="df-btn"
            onClick={() => engine.dismissTalentModal()}
            style={{ width: '100%', marginTop: 10, fontSize: 11, opacity: 0.8 }}
          >
            稍后在【博弈】面板选择
          </button>
        </div>
      </div>
    );
  }

  // 2. 12:00 Treasure 3-Pick Modal (with 放弃并+1重Roll次数!)
  if (rl.treasureModalOpen) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card">
          <div style={{ textAlign: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#fef08a' }}>
              🎁 12分钟宝物三选一
            </div>
            <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
              策略核心：没出「1分钟3倍金」或「金猪」可放弃攒重Roll，留到三猪齐发！
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                    padding: '9px 10px',
                    borderColor: def.tier === 'T0' ? '#facc15' : 'rgba(148,163,184,0.35)',
                    background:
                      def.tier === 'T0'
                        ? 'linear-gradient(135deg, rgba(161,98,7,0.45), rgba(20,16,32,0.95))'
                        : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, fontWeight: 900, color: def.color }}>{def.name}</span>
                    <span
                      className="badge-mini"
                      style={{
                        background: def.tier === 'T0' ? '#d97706' : '#334155',
                        color: '#fffbeb',
                      }}
                    >
                      {def.tier} 大奖
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#e2e8f0', marginTop: 3 }}>{def.desc}</div>
                </button>
              );
            })}
          </div>

          <div className="grid-2" style={{ marginTop: 10 }}>
            <button
              type="button"
              className="df-btn df-btn-frost"
              onClick={() => engine.skipTreasureForReroll()}
              style={{ fontSize: 11, padding: '8px 6px' }}
            >
              放弃并 +1 重Roll次数
            </button>

            <button
              type="button"
              className="df-btn df-btn-primary"
              disabled={rl.treasureRerolls <= 0}
              onClick={() => engine.rerollTreasureChoices()}
              style={{ fontSize: 11, padding: '8px 6px' }}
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
