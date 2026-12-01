import React, { useEffect, useRef, useState } from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatTime } from '../core/format';
import { EQUIP_DEFS, EQUIP_TIERS, LUCKY_STAT_DEFS, TALENT_POOL } from '../core/stage2Data';

interface Props {
  engine: GameEngine;
}

const HoldAllInButton: React.FC<{
  label: string;
  amountText: string;
  accent: string;
  disabled: boolean;
  onTrigger: () => void;
}> = ({ label, amountText, accent, disabled, onTrigger }) => {
  const [progress, setProgress] = useState(0);
  const holdingRef = useRef(false);
  const startRef = useRef(0);
  const rafRef = useRef(0);
  const firedRef = useRef(false);

  const stopHold = () => {
    holdingRef.current = false;
    cancelAnimationFrame(rafRef.current);
    setProgress(0);
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const startHold = () => {
    if (disabled) return;
    holdingRef.current = true;
    firedRef.current = false;
    startRef.current = performance.now();

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / 1000); // Exact 1.0s press-and-hold!
      setProgress(pct);
      if (pct >= 1 && !firedRef.current) {
        firedRef.current = true;
        holdingRef.current = false;
        setProgress(0);
        onTrigger();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onContextMenu={(e) => e.preventDefault()}
      className={`df-card clickable ${disabled ? 'disabled' : 'affordable'}`}
      style={{
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'left',
        borderColor: `${accent}88`,
        padding: '7px 8px',
        touchAction: 'none',
      }}
    >
      {/* 1.0s Press-and-Hold Progress Bar Fill */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: `${Math.round(progress * 100)}%`,
          background: `linear-gradient(90deg, ${accent}44, ${accent}aa)`,
          pointerEvents: 'none',
          transition: progress === 0 ? 'width 0.1s ease-out' : 'none',
        }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, fontWeight: 900, color: accent }}>{label}</span>
          <span className="badge-mini" style={{ background: 'rgba(127,29,29,0.6)', color: '#fecaca' }}>
            {progress > 0 ? `${Math.round(progress * 100)}%` : '长按1秒'}
          </span>
        </div>
        <div style={{ fontSize: 9.5, color: '#cbd5e1', marginTop: 2 }}>
          50% 瞬间×2 · 50% 归零
        </div>
        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fef08a', marginTop: 1 }}>
          当前: {amountText}
        </div>
      </div>
    </button>
  );
};

export const RoguelikePanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const rl = state.roguelike;
  const talent = rl.talentId ? TALENT_POOL.find((t) => t.id === rl.talentId) : null;
  const leapCost = 2_000_000 * (1 + Math.floor(state.wave / 5));
  const nextTreasureLeft = Math.max(0, rl.nextTreasureTime - state.elapsedTime);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* Active Start-of-Run Talent + 12:00 Treasure Reroll Strip */}
      <div className="grid-2">
        <div
          className={`df-card ${!talent ? 'clickable affordable' : ''}`}
          onClick={() => {
            if (!talent) engine.openTalentModal();
          }}
          style={{ borderColor: talent ? `${talent.color}66` : '#fde047' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: talent ? talent.color : '#fde047' }}>
              {talent ? `★ ${talent.name}` : '⚡ 点击选择开局天赋'}
            </span>
            {talent && (
              <span className="badge-mini" style={{ background: '#422006', color: '#fef08a' }}>
                {talent.tier}
              </span>
            )}
          </div>
          <div style={{ fontSize: 9.5, color: '#cbd5e1', lineHeight: 1.3 }}>
            {talent ? talent.desc : '含T0神级天赋【窃锋渐长】'}
          </div>
          {rl.talentId === 'qiefeng' && (
            <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>
              已叠 {derived.qiefengStacks} 层 (+{derived.qiefengStacks * 2}%偷金/全伤)
            </div>
          )}
        </div>

        <div className="df-card" style={{ borderColor: 'rgba(250,204,21,0.4)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#fef08a' }}>🎁 12分钟宝物</span>
            <span className="badge-mini" style={{ background: '#3b2d16', color: '#fde047' }}>
              重Roll: {rl.treasureRerolls}
            </span>
          </div>
          <div style={{ fontSize: 9.5, color: '#cbd5e1' }}>
            {rl.goldBuffTimer > 0
              ? `🔥 金币×${rl.goldBuffMult} 生效中 (${formatTime(rl.goldBuffTimer)})`
              : `下次宝物: ${formatTime(nextTreasureLeft)} / 16波`}
          </div>
          {rl.treasureRerolls > 0 && (
            <button
              type="button"
              className="df-btn df-btn-primary"
              onClick={() => engine.rerollTreasureChoices()}
              style={{ fontSize: 9.5, padding: '2px 6px', marginTop: 2 }}
            >
              消耗1次重Roll立即抽宝物
            </button>
          )}
        </div>
      </div>

      {/* 3:00 Investment Shop & 4-in-1 Leap Draw */}
      <div className="section-label" style={{ marginTop: 1 }}>
        <span>3分钟投资商店 & 四合一抽奖</span>
        <span style={{ color: rl.investCooldown <= 0 ? '#4ade80' : '#94a3b8' }}>
          {rl.investCooldown <= 0 ? '投资窗口已开放' : `冷却 ${formatTime(rl.investCooldown)}`}
        </span>
      </div>

      <div className="grid-3">
        <button
          type="button"
          className={`df-card clickable ${
            rl.investCooldown <= 0 && state.gold >= 20_000 ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.investGold('safe')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: '#4ade80' }}>稳健投资</div>
          <div style={{ fontSize: 9.2, color: '#cbd5e1' }}>投50%金，180s后必返180%</div>
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>
            {rl.activeInvestment
              ? `返${formatNumber(rl.activeInvestment.payoutGold)} (${formatTime(rl.activeInvestment.remainingTimer)})`
              : rl.investCooldown > 0
              ? formatTime(rl.investCooldown)
              : `投 ${formatNumber(state.gold * 0.5)}`}
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            rl.investCooldown <= 0 && state.gold >= 20_000 ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.investGold('risky')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: '#fb923c' }}>风险风投</div>
          <div style={{ fontSize: 9.2, color: '#cbd5e1' }}>50%立得250%，50%血本无归</div>
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>
            {rl.investCooldown > 0 ? formatTime(rl.investCooldown) : '即时开奖'}
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            rl.leapDrawCooldown <= 0 && state.gold >= leapCost ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.triggerLeapDraw()}
          style={{ textAlign: 'left' }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: '#c084fc' }}>四合一抽奖</div>
          <div style={{ fontSize: 9.2, color: '#cbd5e1' }}>直出SR~UR(高波出X/Y装)</div>
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>
            {rl.leapDrawCooldown > 0 ? formatTime(rl.leapDrawCooldown) : formatExactCost(leapCost)}
          </div>
        </button>
      </div>

      {rl.lastLeapDrawItem && (() => {
        const d = EQUIP_DEFS.find((x) => x.kind === rl.lastLeapDrawItem!.kind);
        const t = EQUIP_TIERS[rl.lastLeapDrawItem!.tierIndex];
        return (
          <div style={{ fontSize: 9.5, color: t.color, textAlign: 'right' }}>
            上次四合一跃迁获得：[{t.code}] {d?.name}
          </div>
        );
      })()}

      {/* Hold-to-All-In Gamble (1.0s防误触长按梭哈) */}
      <div className="section-label" style={{ marginTop: 1 }}>
        <span>赌徒梭哈（长按 1.0 秒防误触）</span>
      </div>
      <div className="grid-2">
        <HoldAllInButton
          label="💰 金币一键梭哈"
          amountText={`${formatNumber(state.gold)} 金`}
          accent="#fbbf24"
          disabled={state.gold < 100}
          onTrigger={() => engine.executeAllIn('gold')}
        />
        <HoldAllInButton
          label="🪵 木材一键梭哈"
          amountText={`${formatNumber(state.wood)} 木`}
          accent="#4ade80"
          disabled={state.wood < 100}
          onTrigger={() => engine.executeAllIn('wood')}
        />
      </div>

      {/* Lucky Stats (幸运属性) */}
      <div className="section-label" style={{ marginTop: 1 }}>
        <span>幸运属性（每2波/每250杀敌+1点）</span>
        <span style={{ color: '#fde047' }}>可用幸运点: {rl.luckyPoints}</span>
      </div>
      <div className="grid-2">
        {LUCKY_STAT_DEFS.map((ls) => {
          const lv = rl.luckyStats[ls.key];
          return (
            <button
              key={ls.key}
              type="button"
              className={`df-card clickable ${rl.luckyPoints > 0 ? 'affordable' : 'disabled'}`}
              onClick={() => engine.spendLuckyPoint(ls.key)}
              style={{ textAlign: 'left', padding: '5px 7px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: ls.color }}>{ls.name}</span>
                <span className="badge-mini" style={{ background: 'rgba(15,23,42,0.85)', color: '#fef08a' }}>
                  {ls.priority} · Lv.{lv}
                </span>
              </div>
              <div style={{ fontSize: 9.5, color: '#cbd5e1' }}>{ls.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
