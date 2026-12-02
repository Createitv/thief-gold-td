import React, { useState } from 'react';
import { sfx } from '../audio/sfx';
import type { GameEngine } from '../core/engine';
import { metaStore } from '../core/metaStore';
import { SIGN_IN_REWARDS } from '../core/stage2Data';

type QuestSubTab = 'bounty' | 'pass';

interface Props {
  engine: GameEngine;
}

export const QuestsPanel: React.FC<Props> = ({ engine }) => {
  const [sub, setSub] = useState<QuestSubTab>('bounty');
  const [, setLocalTick] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => setLocalTick((t) => t + 1);

  metaStore.ensurePeriodicResets();
  const meta = metaStore.data;
  const bg = meta.beginner;
  const bpLv = metaStore.getBpLevel();

  const beginnerSteps: ReadonlyArray<{
    step: 1 | 2 | 3 | 4;
    title: string;
    reward: string;
    done: boolean;
    claimed: boolean;
  }> = [
    { step: 1, title: '① 点击战场闪烁瞬移', reward: '4万金币', done: bg.step1Done, claimed: bg.step1Claimed },
    { step: 2, title: '② 开自动1 & 升攻速', reward: '200木材', done: bg.step2Done, claimed: bg.step2Claimed },
    { step: 3, title: '③ 完成1阶进化(F)', reward: '普通券×2', done: bg.step3Done, claimed: bg.step3Claimed },
    { step: 4, title: '④ 召金猪并抵第5波', reward: '普通券×8', done: bg.step4Done, claimed: bg.step4Claimed },
  ];

  const dailyList = [
    ['login', '每日登录签到', '普券×2', true, meta.daily.loginClaimed],
    ['game1', `完成对局 (${meta.daily.gamesCompleted}/1)`, '普券×3+50荣', meta.daily.gamesCompleted >= 1, meta.daily.game1Claimed],
    ['game3', `完成对局 (${meta.daily.gamesCompleted}/3)`, '普券×3+50荣', meta.daily.gamesCompleted >= 3, meta.daily.game3Claimed],
    ['pigs', `召唤金猪 (${meta.daily.pigsSummoned}/5)`, '普券×2', meta.daily.pigsSummoned >= 5, meta.daily.pigsClaimed],
    ['beasts', `击败幻兽 (${meta.daily.beastsDefeated}/3)`, '普券×3+红碎', meta.daily.beastsDefeated >= 3, meta.daily.beastsClaimed],
  ] as const;

  const weeklyList = [
    ['clear10', `本周通关 (${meta.weekly.clears}/10)`, '红券×2+普×10', meta.weekly.clears >= 10, meta.weekly.clear10Claimed],
    ['trial3', `试炼通关 (${meta.weekly.trialClears}/3)`, '红券×3+300荣', meta.weekly.trialClears >= 3, meta.weekly.trial3Claimed],
  ] as const;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const canSignInToday = meta.signInDay < 6 && meta.lastSignInDate !== todayKey;

  const bountyClaimable =
    beginnerSteps.filter((s) => s.done && !s.claimed).length +
    dailyList.filter(([, , , ready, claimed]) => ready && !claimed).length +
    weeklyList.filter(([, , , ready, claimed]) => ready && !claimed).length;

  let bpClaimable = 0;
  for (let lv = 1; lv <= bpLv; lv++) {
    if (!meta.bpClaimedLevels.includes(lv)) bpClaimable++;
  }
  const passClaimable = (canSignInToday ? 1 : 0) + bpClaimable;
  const totalClaimable = bountyClaimable + passClaimable;

  const handleClaimAll = () => {
    let count = 0;
    for (const s of beginnerSteps) {
      if (s.done && !s.claimed) {
        engine.claimBeginnerStep(s.step);
        count++;
      }
    }
    for (const [id, , , ready, claimed] of dailyList) {
      if (ready && !claimed && metaStore.claimDaily(id).ok) count++;
    }
    for (const [id, , , ready, claimed] of weeklyList) {
      if (ready && !claimed && metaStore.claimWeekly(id).ok) count++;
    }
    if (canSignInToday && metaStore.claimSignIn().ok) count++;
    for (let lv = 1; lv <= bpLv; lv++) {
      if (!meta.bpClaimedLevels.includes(lv) && metaStore.claimBpLevel(lv).ok) {
        count++;
        engine.syncArchiveBonuses();
      }
    }
    if (count > 0) {
      sfx.playEvolution();
      setMsg(`✨ 一键全领成功！共领取 ${count} 项悬赏/签到/通行证奖励！`);
    } else {
      setMsg('当前暂无可领取奖励，完成更多挑战与波次吧！');
    }
    refresh();
  };

  return (
    <div className="panel-stack bento-tight">
      {/* Top Sub-Tab Switcher + Claim All */}
      <div className="subtab-bar bento-subtab-row">
        <button
          type="button"
          className={`subtab-pill ${sub === 'bounty' ? 'active' : ''}`}
          data-quest-subtab="bounty"
          onClick={() => setSub('bounty')}
        >
          <span>📋 悬赏任务</span>
          {bountyClaimable > 0 && (
            <span className="subtab-badge">{bountyClaimable > 9 ? '9+' : bountyClaimable}</span>
          )}
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'pass' ? 'active' : ''}`}
          data-quest-subtab="pass"
          onClick={() => setSub('pass')}
        >
          <span>📅 签到 & 通行证</span>
          {passClaimable > 0 && (
            <span className="subtab-badge">{passClaimable > 9 ? '9+' : passClaimable}</span>
          )}
        </button>
        <button
          type="button"
          className={`df-btn bento-btn-xs ${totalClaimable > 0 ? 'df-btn-primary' : ''}`}
          onClick={handleClaimAll}
          disabled={totalClaimable === 0}
          style={{ borderRadius: 8, padding: '5px 10px' }}
        >
          ✨ 一键全领{totalClaimable > 0 ? `(${totalClaimable})` : ''}
        </button>
      </div>

      {msg && (
        <div
          style={{
            background: 'rgba(133,77,14,0.45)',
            border: '1px solid rgba(250,204,21,0.7)',
            color: '#fef08a',
            borderRadius: 7,
            padding: '4px 9px',
            fontSize: 'var(--fs-xs)',
            fontWeight: 800,
          }}
        >
          {msg}
        </div>
      )}

      {sub === 'bounty' ? (
        <>
          {/* Beginner 4-Step Guide (2x2 Grid) */}
          <div className="section-label bento-label">
            <span>新手四步引导（凑齐首抽十连必SSR）</span>
            <span style={{ color: '#7dd3fc', fontSize: 'var(--fs-xs)' }}>
              普券 {meta.normalTickets} · 红券 {meta.redTickets}
            </span>
          </div>
          <div className="grid-2" style={{ gap: 6 }}>
            {beginnerSteps.map((s) => (
              <div
                key={s.step}
                className="df-card bento-card-compact"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  borderColor: s.done && !s.claimed ? '#4ade80' : undefined,
                  opacity: s.claimed ? 0.65 : 1,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="card-title" style={{ fontSize: 'var(--fs-xs)' }}>{s.title}</div>
                  <div style={{ fontSize: 'calc(11px * var(--ui-scale))', color: '#fde047', fontWeight: 700 }}>
                    奖: {s.reward}
                  </div>
                </div>
                <button
                  type="button"
                  className={`df-btn bento-btn-xs ${s.done && !s.claimed ? 'df-btn-primary' : ''}`}
                  disabled={!s.done || s.claimed}
                  style={{ flexShrink: 0 }}
                  onClick={() => {
                    engine.claimBeginnerStep(s.step);
                    setMsg(`已领取引导奖励: ${s.reward}`);
                    refresh();
                  }}
                >
                  {s.claimed ? '已领' : s.done ? '领取' : '待完成'}
                </button>
              </div>
            ))}
          </div>

          {/* Daily & Weekly Quests (2-Column Compact Grid) */}
          <div className="section-label bento-label">
            <span>每日 / 每周悬赏（白嫖十连 & UR红券）</span>
          </div>
          <div className="grid-2" style={{ gap: 6 }}>
            {dailyList.map(([id, title, reward, ready, claimed]) => (
              <div
                key={id}
                className="df-card bento-card-compact"
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                  borderColor: ready && !claimed ? '#facc15' : undefined,
                  opacity: claimed ? 0.65 : 1,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="card-title" style={{ fontSize: 'var(--fs-xs)' }}>{title}</div>
                  <div style={{ fontSize: 'calc(11px * var(--ui-scale))', color: '#fde047', fontWeight: 700 }}>{reward}</div>
                </div>
                <button
                  type="button"
                  className={`df-btn bento-btn-xs ${ready && !claimed ? 'df-btn-primary' : ''}`}
                  disabled={!ready || claimed}
                  style={{ flexShrink: 0 }}
                  onClick={() => {
                    const res = metaStore.claimDaily(id);
                    setMsg(res.msg);
                    if (res.ok) sfx.playUpgrade();
                    refresh();
                  }}
                >
                  {claimed ? '已领' : ready ? '领取' : '未满'}
                </button>
              </div>
            ))}
            {weeklyList.map(([id, title, reward, ready, claimed]) => (
              <div
                key={id}
                className="df-card bento-card-compact"
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                  borderColor: ready && !claimed ? '#f87171' : 'rgba(248,113,113,0.45)',
                  opacity: claimed ? 0.65 : 1,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="card-title" style={{ color: '#fecaca', fontSize: 'var(--fs-xs)' }}>{title}</div>
                  <div style={{ fontSize: 'calc(11px * var(--ui-scale))', color: '#fca5a5', fontWeight: 700 }}>{reward}</div>
                </div>
                <button
                  type="button"
                  className={`df-btn bento-btn-xs ${ready && !claimed ? 'df-btn-primary' : ''}`}
                  disabled={!ready || claimed}
                  style={{ flexShrink: 0 }}
                  onClick={() => {
                    const res = metaStore.claimWeekly(id);
                    setMsg(res.msg);
                    if (res.ok) sfx.playEvolution();
                    refresh();
                  }}
                >
                  {claimed ? '已领' : ready ? '领取' : '周常'}
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {/* 6-Day Welcome Sign-In */}
          <div className="section-label bento-label">
            <span>6日迎新签到 (共40普券+5红券)</span>
            <button
              type="button"
              className={`df-btn bento-btn-xs ${canSignInToday ? 'df-btn-primary' : ''}`}
              style={{ borderRadius: 999 }}
              onClick={() => {
                const res = metaStore.claimSignIn();
                setMsg(res.msg);
                if (res.ok) sfx.playEvolution();
                refresh();
              }}
            >
              立即签到 ({meta.signInDay}/6)
            </button>
          </div>
          <div className="grid-6-cards" style={{ gap: 5 }}>
            {SIGN_IN_REWARDS.map((sr) => {
              const claimed = meta.signInDay >= sr.day;
              return (
                <div
                  key={sr.day}
                  className="df-card bento-card-compact"
                  style={{
                    alignItems: 'center',
                    textAlign: 'center',
                    borderColor: claimed ? '#4ade80' : 'rgba(250,204,21,0.45)',
                    opacity: claimed ? 0.72 : 1,
                    gap: 2,
                    padding: '5px 4px',
                  }}
                >
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 900, color: '#fde047' }}>第{sr.day}天</span>
                  <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', fontWeight: 800, color: '#7dd3fc' }}>普×{sr.normalTickets}</span>
                  {sr.redTickets > 0 && (
                    <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', fontWeight: 800, color: '#fca5a5' }}>红×{sr.redTickets}</span>
                  )}
                  <span style={{ fontSize: 'calc(10px * var(--ui-scale))', fontWeight: 800, color: claimed ? '#4ade80' : '#cbd5e1' }}>
                    {claimed ? '✓已领' : '待领'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* S1 Battle Pass 6x5 Grid (All 30 Levels Zero-Scroll!) */}
          <div className="section-label bento-label">
            <span>S1 赛季通行证 (Lv.{bpLv}/30 · XP {meta.bpXp % 100}/100)</span>
            <span style={{ color: '#4ade80', fontSize: 'var(--fs-xs)' }}>Lv.10得木+1 · Lv.15假面 · Lv.30绝版环</span>
          </div>
          <div className="grid-bp-6x5">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((lv) => {
              const reached = bpLv >= lv;
              const claimed = meta.bpClaimedLevels.includes(lv);
              const milestone =
                lv === 10 ? '得木+1' : lv === 15 ? '假面皮' : lv === 30 ? '绝版环' : lv % 5 === 0 ? '红×1' : '普×2';
              return (
                <button
                  key={lv}
                  type="button"
                  className={`df-card clickable bento-bp-cell ${reached && !claimed ? 'affordable' : ''}`}
                  disabled={!reached || claimed}
                  onClick={() => {
                    const res = metaStore.claimBpLevel(lv);
                    setMsg(res.msg);
                    if (res.ok) {
                      sfx.playEvolution();
                      engine.syncArchiveBonuses();
                    }
                    refresh();
                  }}
                  style={{
                    opacity: claimed ? 0.56 : reached ? 1 : 0.72,
                    borderColor: lv === 10 || lv === 15 || lv === 30 ? '#facc15' : undefined,
                  }}
                >
                  <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', fontWeight: 900, color: '#fef08a' }}>Lv.{lv}</span>
                  <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', fontWeight: 700, color: lv % 5 === 0 ? '#fca5a5' : '#7dd3fc' }}>
                    {claimed ? '✓' : milestone}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
