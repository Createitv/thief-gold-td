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
      const pct = Math.min(1, elapsed / 1000);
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
        borderColor: `${accent}aa`,
        touchAction: 'none',
      }}
    >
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
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span className="card-title" style={{ color: accent }}>{label}</span>
          <span className="badge-mini" style={{ background: 'rgba(127,29,29,0.75)', color: '#fecaca' }}>
            {progress > 0 ? `${Math.round(progress * 100)}%` : '长按1秒'}
          </span>
        </div>
        <div className="card-desc">50% 瞬间×2 · 50% 归零</div>
        <span className="cost-pill" style={{ width: 'fit-content' }}>
          当前: {amountText}
        </span>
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
    <div className="panel-stack">
      {/* Active Start-of-Run Talent + 12:00 Treasure Reroll Strip */}
      <div className="grid-2">
        <div
          className={`df-card ${!talent ? 'clickable affordable' : ''}`}
          onClick={() => {
            if (!talent) engine.openTalentModal();
          }}
          style={{ borderColor: talent ? `${talent.color}99` : '#fde047' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span className="card-title" style={{ color: talent ? talent.color : '#fde047' }}>
              {talent ? `★ ${talent.name}` : '⚡ 点击选择开局天赋'}
            </span>
            {talent && (
              <span className="badge-mini" style={{ background: '#422006', color: '#fef08a' }}>
                {talent.tier}
              </span>
            )}
          </div>
          <div className="card-desc">
            {talent ? talent.desc : '含T0神级天赋【窃锋渐长】'}
          </div>
          {rl.talentId === 'qiefeng' && (
            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, color: '#fde047' }}>
              已叠 {derived.qiefengStacks} 层 (+{derived.qiefengStacks * 2}%偷金/全伤)
            </div>
          )}
        </div>

        <div className="df-card" style={{ borderColor: 'rgba(250,204,21,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span className="card-title" style={{ color: '#fef08a' }}>🎁 12分钟宝物</span>
            <span className="badge-mini" style={{ background: '#3b2d16', color: '#fde047' }}>
              重Roll: {rl.treasureRerolls}
            </span>
          </div>
          <div className="card-desc">
            {rl.goldBuffTimer > 0
              ? `🔥 金币×${rl.goldBuffMult} 生效中 (${formatTime(rl.goldBuffTimer)})`
              : `下次宝物: ${formatTime(nextTreasureLeft)} / 16波`}
          </div>
          {rl.treasureRerolls > 0 && (
            <button
              type="button"
              className="df-btn df-btn-primary"
              onClick={() => engine.rerollTreasureChoices()}
              style={{ marginTop: 2 }}
            >
              消耗1次重Roll立即抽宝物
            </button>
          )}
        </div>
      </div>

      {/* 3:00 Investment Shop & 4-in-1 Leap Draw */}
      <div className="section-label">
        <span>3分钟投资商店 & 四合一抽奖</span>
        <span style={{ color: rl.investCooldown <= 0 ? '#4ade80' : '#cbd5e1' }}>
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
          <div className="card-title" style={{ color: '#4ade80' }}>稳健投资</div>
          <div className="card-desc">投50%金，180s后必返180%</div>
          <span
            className={`cost-pill ${rl.investCooldown <= 0 && state.gold >= 20_000 ? 'wood' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {rl.activeInvestment
              ? `返${formatNumber(rl.activeInvestment.payoutGold)} (${formatTime(rl.activeInvestment.remainingTimer)})`
              : rl.investCooldown > 0
              ? formatTime(rl.investCooldown)
              : `投 ${formatNumber(state.gold * 0.5)}`}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            rl.investCooldown <= 0 && state.gold >= 20_000 ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.investGold('risky')}
          style={{ textAlign: 'left' }}
        >
          <div className="card-title" style={{ color: '#fdba74' }}>风险风投</div>
          <div className="card-desc">50%立得250%，50%血本无归</div>
          <span
            className={`cost-pill ${rl.investCooldown <= 0 && state.gold >= 20_000 ? '' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {rl.investCooldown > 0 ? formatTime(rl.investCooldown) : '即时开奖'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            rl.leapDrawCooldown <= 0 && state.gold >= leapCost ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.triggerLeapDraw()}
          style={{ textAlign: 'left' }}
        >
          <div className="card-title" style={{ color: '#d8b4fe' }}>四合一抽奖</div>
          <div className="card-desc">直出SR~UR(高波出X/Y装)</div>
          <span
            className={`cost-pill ${rl.leapDrawCooldown <= 0 && state.gold >= leapCost ? 'crystal' : 'insufficient'}`}
            style={{ width: 'fit-content', marginTop: 'auto' }}
          >
            {rl.leapDrawCooldown > 0 ? formatTime(rl.leapDrawCooldown) : formatExactCost(leapCost)}
          </span>
        </button>
      </div>

      {rl.lastLeapDrawItem && (() => {
        const d = EQUIP_DEFS.find((x) => x.kind === rl.lastLeapDrawItem!.kind);
        const t = EQUIP_TIERS[rl.lastLeapDrawItem!.tierIndex];
        return (
          <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, color: t.color, textAlign: 'right' }}>
            上次四合一跃迁获得：[{t.code}] {d?.name}
          </div>
        );
      })()}

      {/* Hold-to-All-In Gamble */}
      <div className="section-label">
        <span>赌徒梭哈（长按 1.0 秒防误触）</span>
      </div>
      <div className="grid-2">
        <HoldAllInButton
          label="💰 金币一键梭哈"
          amountText={`${formatNumber(state.gold)} 金`}
          accent="#fde047"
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

      {/* Lucky Stats */}
      <div className="section-label">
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
              style={{ textAlign: 'left' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="card-title" style={{ color: ls.color }}>{ls.name}</span>
                <span className="badge-mini" style={{ background: 'rgba(15,23,42,0.9)', color: '#fef08a' }}>
                  {ls.priority} · Lv.{lv}
                </span>
              </div>
              <div className="card-desc">{ls.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
