import React from 'react';
import { BLOOD_PACT_STEP } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatNumber } from '../core/format';
import { BOSS_PERK_POOL, TALENT_POOL, TREASURE_POOL } from '../core/stage2Data';

interface Props {
  engine: GameEngine;
  onOpenLeaderboard?: () => void;
}

export const RoguelikeModals: React.FC<Props> = ({ engine, onOpenLeaderboard }) => {
  const { state, derived } = engine;
  const rl = state.roguelike;
  const { abyss } = state;

  // -1. Every-10-Wave Blood-Pact Altar Modal (W50, W60, W70, W80...): 见好就收提现 vs 血契翻倍!
  if (abyss.altarModalOpen) {
    const nextStacks = abyss.bloodPactStacks + 1;
    const nextMult = Math.pow(BLOOD_PACT_STEP, nextStacks);
    const estCrystals = Math.round(
      abyss.bankedCrystals + abyss.unbankedCrystals * derived.bloodPactMult
    );
    const estRedTickets = Math.max(1, Math.floor(Math.max(10, state.wave - 40) / 10));
    const estNormalTickets = 5 + Math.floor(Math.max(10, state.wave - 40) / 5);

    return (
      <div className="modal-backdrop">
        <div
          className="modal-card modal-wide"
          style={{
            maxWidth: 820,
            borderColor: '#f43f5e',
            borderWidth: 2,
            background: 'linear-gradient(180deg, #251026 0%, #110b19 100%)',
            boxShadow: '0 0 46px rgba(244, 63, 94, 0.42), 0 22px 54px rgba(0,0,0,0.9)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <div
              style={{
                fontSize: 'var(--fs-xl)',
                fontWeight: 900,
                color: '#fda4af',
                textShadow: '0 0 16px rgba(244, 63, 94, 0.7)',
              }}
            >
              🩸 深渊祭坛降临 · 已攻破第 {abyss.altarWave} 波！
            </div>
            <div className="card-desc" style={{ marginTop: 4, color: '#fde68a', fontWeight: 700 }}>
              当前实时深渊总分 <b style={{ color: '#fef08a' }}>{formatNumber(state.infiniteScore)}</b> (
              {state.infiniteScore.toLocaleString()}) · 累计深渊魔晶{' '}
              <b style={{ color: '#e879f9' }}>{estCrystals}</b> · 血契层数{' '}
              <b style={{ color: '#fb7185' }}>×{abyss.bloodPactStacks}</b>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 14 }}>
            <button
              type="button"
              className="df-card clickable affordable"
              onClick={() => {
                engine.cashOutAbyss();
                onOpenLeaderboard?.();
              }}
              style={{
                textAlign: 'left',
                minHeight: 175,
                borderColor: '#facc15',
                borderWidth: 2,
                background: 'linear-gradient(145deg, rgba(161,98,7,0.45), rgba(18,14,30,0.97))',
              }}
            >
              <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: '#fef08a' }}>
                🏆 见好就收 · 荣耀结算上榜
              </div>
              <div className="card-desc" style={{ marginTop: 8, color: '#f8fafc', lineHeight: 1.55 }}>
                立即锁定 <b>100%</b> 深渊总积分（<b>{state.infiniteScore.toLocaleString()}</b>）并写入{' '}
                <b>SQLite 官方荣耀排行榜</b>！
                <br />
                全额带走 <b>+{estCrystals} 深渊魔晶</b>、<b>红券 ×{estRedTickets}</b> 与{' '}
                <b>普通券 ×{estNormalTickets}</b>！
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 10, fontSize: 'var(--fs-md)', fontWeight: 900, color: '#fde047' }}>
                ✨ 立即提现并查看官方排名 →
              </div>
            </button>

            <button
              type="button"
              className="df-card clickable affordable"
              onClick={() => engine.signBloodPact()}
              style={{
                textAlign: 'left',
                minHeight: 175,
                borderColor: '#f43f5e',
                borderWidth: 2,
                background: 'linear-gradient(145deg, rgba(159,18,57,0.52), rgba(18,10,26,0.97))',
                boxShadow: '0 0 20px rgba(244, 63, 94, 0.35)',
              }}
            >
              <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: '#fda4af' }}>
                🔥 签下深渊血契 · 再冲 10 层！
              </div>
              <div className="card-desc" style={{ marginTop: 8, color: '#ffe4e6', lineHeight: 1.55 }}>
                永久锁定当前 <b>{formatNumber(state.infiniteScore)}</b> 底分保底，同时令后续额外积分与魔晶倍率暴涨至{' '}
                <b style={{ color: '#fef08a' }}>×{nextMult.toFixed(2)} (1.6^{nextStacks})</b>！
                <br />
                附赠基地回复 +4 血；若在抵达第 {abyss.altarWave + 10} 波前战败，仅未锁定加成分减半（仍保留 50% 并自动上榜）！
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 10, fontSize: 'var(--fs-md)', fontWeight: 900, color: '#fb7185' }}>
                🩸 签下第 {nextStacks} 重血契 · 进军第 {abyss.altarWave + 1} 波 →
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 0. Epic Boss-Kill Synergy 3-Pick Modal (W5..W35 + W45+ Mythic Infinite Perks!)
  if (rl.bossDraftModalOpen && rl.bossDraftQueue.length > 0) {
    const currentDraft = rl.bossDraftQueue[0];
    return (
      <div className="modal-backdrop">
        <div
          className="modal-card modal-wide"
          style={{
            maxWidth: 860,
            borderColor: '#facc15',
            borderWidth: 2,
            boxShadow: '0 0 42px rgba(250, 204, 21, 0.38), 0 18px 46px rgba(0,0,0,0.85)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a', textShadow: '0 0 14px rgba(250,204,21,0.55)' }}>
              🎁 首领讨伐神赐 · 流派觉醒三选一
            </div>
            <div className="card-desc" style={{ marginTop: 4, color: '#fde68a', fontWeight: 700 }}>
              击败第 {currentDraft.wave} 波【{currentDraft.bossName}】荣获神赐秘宝 · 永久改变战斗流派！
              {rl.bossDraftQueue.length > 1 ? `（队列剩余 ${rl.bossDraftQueue.length} 份神赐）` : ''}
            </div>
          </div>

          <div className="grid-3">
            {currentDraft.choices.map((perkId) => {
              const def = BOSS_PERK_POOL.find((p) => p.id === perkId)!;
              return (
                <button
                  key={perkId}
                  type="button"
                  className="df-card clickable affordable boss-perk-card"
                  onClick={() => engine.pickBossPerk(perkId)}
                  style={{
                    textAlign: 'left',
                    minHeight: 158,
                    borderColor: def.borderColor,
                    borderWidth: 2,
                    background: `linear-gradient(145deg, ${def.borderColor}30 0%, rgba(18,14,32,0.97) 68%)`,
                    boxShadow: `0 0 18px ${def.borderColor}33`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: def.color }}>
                      {def.emoji} {def.name}
                    </span>
                    <span
                      className="badge-mini"
                      style={{
                        background: `${def.borderColor}38`,
                        border: `1px solid ${def.borderColor}`,
                        color: '#ffffff',
                      }}
                    >
                      {def.tag}
                    </span>
                  </div>
                  <div className="card-desc" style={{ marginTop: 8, color: '#f8fafc', lineHeight: 1.48 }}>
                    {def.desc}
                  </div>
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 10,
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 900,
                      color: '#fef08a',
                    }}
                  >
                    ✨ 立即觉醒此流派 →
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
            <button
              type="button"
              className="df-btn"
              onClick={() => engine.minimizeBossDraftModal()}
              style={{ padding: '7px 22px' }}
            >
              收起，稍后在【肉鸽】面板领取
            </button>
          </div>
        </div>
      </div>
    );
  }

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
