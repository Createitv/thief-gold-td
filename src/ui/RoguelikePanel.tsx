import React, { useEffect, useRef, useState } from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatTime } from '../core/format';
import { BOSS_PERK_POOL, EQUIP_DEFS, EQUIP_TIERS, LUCKY_STAT_DEFS, TALENT_POOL } from '../core/stage2Data';

type GambleSubTab = 'invest' | 'treasure';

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
      className={`df-card clickable bento-card-compact ${disabled ? 'disabled' : 'affordable'}`}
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
          <span className="card-title" style={{ color: accent, fontSize: 'var(--fs-sm)' }}>{label}</span>
          <span className="badge-mini" style={{ background: 'rgba(127,29,29,0.75)', color: '#fecaca' }}>
            {progress > 0 ? `${Math.round(progress * 100)}%` : '长按1秒'}
          </span>
        </div>
        <div className="card-sub" style={{ color: '#e2e8f0' }}>50% 瞬间翻倍×2 · 50% 归零</div>
        <span className="cost-pill bento-pill-sm" style={{ width: 'fit-content' }}>
          当前: {amountText}
        </span>
      </div>
    </button>
  );
};

export const RoguelikePanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const rl = state.roguelike;
  const [sub, setSub] = useState<GambleSubTab>('invest');

  const talent = rl.talentId ? TALENT_POOL.find((t) => t.id === rl.talentId) : null;
  const leapCost = 2_000_000 * (1 + Math.floor(state.wave / 5));
  const nextTreasureLeft = Math.max(0, rl.nextTreasureTime - state.elapsedTime);

  const investBadge =
    (rl.investCooldown <= 0 && !rl.activeInvestment && state.gold >= 20_000 ? 1 : 0) +
    (rl.leapDrawCooldown <= 0 && state.gold >= leapCost ? 1 : 0);
  const treasureBadge =
    rl.bossDraftQueue.length +
    (!rl.talentId ? 1 : 0) +
    rl.luckyPoints +
    (rl.treasureRerolls > 0 ? 1 : 0);

  return (
    <div className="panel-stack bento-tight">
      {/* 2 Instant Sub-Tabs */}
      <div className="subtab-bar bento-subtab-row">
        <button
          type="button"
          className={`subtab-pill ${sub === 'invest' ? 'active' : ''}`}
          data-gamble-subtab="invest"
          onClick={() => setSub('invest')}
        >
          <span>🎲 博弈 & 投资梭哈</span>
          {investBadge > 0 && <span className="subtab-badge">{investBadge}</span>}
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'treasure' ? 'active' : ''}`}
          data-gamble-subtab="treasure"
          onClick={() => setSub('treasure')}
        >
          <span>🏺 宝物 · 天赋 · 幸运</span>
          {treasureBadge > 0 && (
            <span className="subtab-badge">{treasureBadge > 9 ? '9+' : treasureBadge}</span>
          )}
        </button>
      </div>

      {/* Always-Visible Alert Strip if Boss Draft or Talent is Pending */}
      {(rl.bossDraftQueue.length > 0 || !talent) && (
        <div
          className="df-card bento-card-compact"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            borderColor: '#facc15',
            background: 'linear-gradient(135deg, rgba(161,98,7,0.42), rgba(22,16,36,0.96))',
            padding: '6px 10px',
          }}
        >
          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 900, color: '#fef08a' }}>
            {rl.bossDraftQueue.length > 0
              ? `🎁 待领首领神赐三选一 (${rl.bossDraftQueue.length}份)`
              : '⚡ 开局神级天赋尚未选择（含T0窃锋渐长）'}
          </span>
          <button
            type="button"
            className="df-btn df-btn-primary bento-btn-xs"
            onClick={() =>
              rl.bossDraftQueue.length > 0 ? engine.openBossDraftModal() : engine.openTalentModal()
            }
          >
            {rl.bossDraftQueue.length > 0 ? '✨ 立即选流派' : '⚡ 立即选天赋'}
          </button>
        </div>
      )}

      {sub === 'invest' ? (
        <>
          {/* 3:00 Investment Shop & 4-in-1 Leap Draw */}
          <div className="section-label bento-label">
            <span>3分钟投资商店 & 四合一跃迁抽奖</span>
            <span style={{ color: rl.investCooldown <= 0 ? '#4ade80' : '#cbd5e1', fontSize: 'var(--fs-xs)' }}>
              {rl.investCooldown <= 0 ? '投资窗口已开放' : `冷却 ${formatTime(rl.investCooldown)}`}
            </span>
          </div>

          <div className="grid-3-always" style={{ gap: 7 }}>
            <button
              type="button"
              className={`df-card clickable bento-card-compact ${
                rl.investCooldown <= 0 && state.gold >= 20_000 ? 'affordable' : 'disabled'
              }`}
              onClick={() => engine.investGold('safe')}
              style={{ textAlign: 'left' }}
            >
              <div className="card-title" style={{ color: '#4ade80', fontSize: 'var(--fs-sm)' }}>📈 稳健投资</div>
              <div className="card-sub" style={{ color: '#e2e8f0' }}>投50%金，180s后必返180%</div>
              <span
                className={`cost-pill bento-pill-sm ${rl.investCooldown <= 0 && state.gold >= 20_000 ? 'wood' : 'insufficient'}`}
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
              className={`df-card clickable bento-card-compact ${
                rl.investCooldown <= 0 && state.gold >= 20_000 ? 'affordable' : 'disabled'
              }`}
              onClick={() => engine.investGold('risky')}
              style={{ textAlign: 'left' }}
            >
              <div className="card-title" style={{ color: '#fdba74', fontSize: 'var(--fs-sm)' }}>🔥 风险风投</div>
              <div className="card-sub" style={{ color: '#e2e8f0' }}>50%立得250%，50%血本无归</div>
              <span
                className={`cost-pill bento-pill-sm ${rl.investCooldown <= 0 && state.gold >= 20_000 ? '' : 'insufficient'}`}
                style={{ width: 'fit-content', marginTop: 'auto' }}
              >
                {rl.investCooldown > 0 ? formatTime(rl.investCooldown) : '即时开奖'}
              </span>
            </button>

            <button
              type="button"
              className={`df-card clickable bento-card-compact ${
                rl.leapDrawCooldown <= 0 && state.gold >= leapCost ? 'affordable' : 'disabled'
              }`}
              onClick={() => engine.triggerLeapDraw()}
              style={{ textAlign: 'left' }}
            >
              <div className="card-title" style={{ color: '#d8b4fe', fontSize: 'var(--fs-sm)' }}>🎰 四合一抽奖</div>
              <div className="card-sub" style={{ color: '#e2e8f0' }}>直出SR~UR(高波出X/Y神装)</div>
              <span
                className={`cost-pill bento-pill-sm ${rl.leapDrawCooldown <= 0 && state.gold >= leapCost ? 'crystal' : 'insufficient'}`}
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
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 800, color: t.color, textAlign: 'right' }}>
                上次四合一跃迁获得：[{t.code}] {d?.name}
              </div>
            );
          })()}

          {/* Hold-to-All-In Gamble */}
          <div className="section-label bento-label">
            <span>命运梭哈（长按 1.0 秒防误触 · 高风险高回报）</span>
          </div>
          <div className="grid-2" style={{ gap: 8 }}>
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

          {/* Active Abyss Blood-Pact Status Strip (if Endless W41+) */}
          {state.abyss.active && (
            <div
              className="df-card bento-card-compact"
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderColor: '#f43f5e',
                background: 'rgba(136, 19, 55, 0.34)',
                fontSize: 'var(--fs-xs)',
                color: '#ffe4e6',
                padding: '6px 10px',
              }}
            >
              <span>🩸 无穷深渊血契：×{state.abyss.bloodPactStacks} 层（倍率 ×{derived.bloodPactMult.toFixed(2)}）</span>
              <span style={{ color: '#fef08a', fontWeight: 800 }}>每10波降临血契祭坛</span>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Start Talent & 12:00 Treasure Cards */}
          <div className="grid-2" style={{ gap: 7 }}>
            <div
              className={`df-card bento-card-compact ${!talent ? 'clickable affordable' : ''}`}
              onClick={() => {
                if (!talent) engine.openTalentModal();
              }}
              style={{ borderColor: talent ? `${talent.color}99` : '#fde047' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5 }}>
                <span className="card-title" style={{ color: talent ? talent.color : '#fde047', fontSize: 'var(--fs-sm)' }}>
                  {talent ? `★ ${talent.name}` : '⚡ 点击选择开局天赋'}
                </span>
                {talent && (
                  <span className="badge-mini" style={{ background: '#422006', color: '#fef08a' }}>
                    {talent.tier}
                  </span>
                )}
              </div>
              <div className="card-sub" style={{ color: '#e2e8f0' }}>
                {talent ? talent.desc : '含T0神级天赋【窃锋渐长】'}
              </div>
              {rl.talentId === 'qiefeng' && (
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 800, color: '#fde047' }}>
                  已叠 {derived.qiefengStacks} 层 (+{derived.qiefengStacks * 2}%偷金/全伤)
                </div>
              )}
            </div>

            <div className="df-card bento-card-compact" style={{ borderColor: 'rgba(250,204,21,0.5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5 }}>
                <span className="card-title" style={{ color: '#fef08a', fontSize: 'var(--fs-sm)' }}>🎁 12分钟秘境宝物</span>
                <span className="badge-mini" style={{ background: '#3b2d16', color: '#fde047' }}>
                  重Roll: {rl.treasureRerolls}
                </span>
              </div>
              <div className="card-sub" style={{ color: '#e2e8f0' }}>
                {rl.goldBuffTimer > 0
                  ? `🔥 金币×${rl.goldBuffMult} 生效中 (${formatTime(rl.goldBuffTimer)})`
                  : `下次宝物: ${formatTime(nextTreasureLeft)} / 16波`}
              </div>
              {rl.treasureRerolls > 0 && (
                <button
                  type="button"
                  className="df-btn df-btn-primary bento-btn-xs"
                  onClick={() => engine.rerollTreasureChoices()}
                  style={{ marginTop: 2 }}
                >
                  消耗1次重Roll立即抽宝物
                </button>
              )}
            </div>
          </div>

          {/* Collected Boss Perks Showcase */}
          {rl.bossPerks.length > 0 && (
            <div
              className="df-card bento-card-compact"
              style={{
                borderColor: 'rgba(192,132,252,0.55)',
                background: 'linear-gradient(135deg, rgba(88,28,135,0.3), rgba(18,14,32,0.95))',
              }}
            >
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 900, color: '#fef08a' }}>
                🎁 已觉醒首领神赐流派 ({rl.bossPerks.length})
              </div>
              <div className="synergy-badge-list">
                {rl.bossPerks.map((pid) => {
                  const def = BOSS_PERK_POOL.find((p) => p.id === pid);
                  if (!def) return null;
                  return (
                    <span
                      key={pid}
                      className="synergy-badge"
                      title={def.desc}
                      style={{
                        borderColor: def.borderColor,
                        color: def.color,
                        background: `${def.borderColor}24`,
                        padding: '2px 7px',
                      }}
                    >
                      <span>{def.emoji}</span>
                      <span>{def.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Lucky Goddess Stats (2x2 Grid) */}
          <div className="section-label bento-label">
            <span>🍀 幸运女神属性（每2波/每250杀敌+1点）</span>
            <span style={{ color: '#fde047', fontSize: 'var(--fs-xs)' }}>可用幸运点: {rl.luckyPoints}</span>
          </div>
          <div className="grid-2" style={{ gap: 6 }}>
            {LUCKY_STAT_DEFS.map((ls) => {
              const lv = rl.luckyStats[ls.key];
              return (
                <button
                  key={ls.key}
                  type="button"
                  className={`df-card clickable bento-card-compact ${rl.luckyPoints > 0 ? 'affordable' : 'disabled'}`}
                  onClick={() => engine.spendLuckyPoint(ls.key)}
                  style={{ textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5 }}>
                    <span className="card-title" style={{ color: ls.color, fontSize: 'var(--fs-sm)' }}>{ls.name}</span>
                    <span className="badge-mini" style={{ background: 'rgba(15,23,42,0.9)', color: '#fef08a' }}>
                      {ls.priority} · Lv.{lv}
                    </span>
                  </div>
                  <div className="card-sub" style={{ color: '#e2e8f0' }}>{ls.desc}</div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
