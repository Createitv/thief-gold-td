import React, { useState } from 'react';
import { sfx } from '../audio/sfx';
import type { GameEngine } from '../core/engine';
import { metaStore } from '../core/metaStore';
import { SIGN_IN_REWARDS } from '../core/stage2Data';

interface Props {
  engine: GameEngine;
}

export const QuestsPanel: React.FC<Props> = ({ engine }) => {
  const [, setLocalTick] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => setLocalTick((t) => t + 1);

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
    { step: 1, title: '① 点击战场测试闪烁瞬移', reward: '4万金币', done: bg.step1Done, claimed: bg.step1Claimed },
    { step: 2, title: '② 开自动挑战1 & 升1级攻速', reward: '200木材', done: bg.step2Done, claimed: bg.step2Claimed },
    { step: 3, title: '③ 完成小偷1阶进化(F)', reward: '普通券×2', done: bg.step3Done, claimed: bg.step3Claimed },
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {msg && (
        <div
          style={{
            background: 'rgba(133,77,14,0.35)',
            border: '1px solid rgba(250,204,21,0.55)',
            color: '#fef08a',
            borderRadius: 7,
            padding: '3px 7px',
            fontSize: 10,
            fontWeight: 700,
          }}
        >
          {msg}
        </div>
      )}

      {/* 4-Step Beginner Guide */}
      <div className="section-label" style={{ marginTop: 0 }}>
        <span>新手四步引导（凑齐首抽十连必SSR）</span>
        <span style={{ color: '#7dd3fc' }}>
          普券 {meta.normalTickets} · 红券 {meta.redTickets}
        </span>
      </div>
      <div className="grid-2">
        {beginnerSteps.map((s) => (
          <div
            key={s.step}
            className="df-card"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 6px',
              borderColor: s.done && !s.claimed ? '#4ade80' : undefined,
              opacity: s.claimed ? 0.55 : 1,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {s.title}
              </div>
              <div style={{ fontSize: 9, color: '#fde047' }}>奖: {s.reward}</div>
            </div>
            <button
              type="button"
              className={`df-btn ${s.done && !s.claimed ? 'df-btn-primary' : ''}`}
              disabled={!s.done || s.claimed}
              style={{ fontSize: 9.5, padding: '2px 6px', flexShrink: 0 }}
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

      {/* 6-Day Welcome Sign-In */}
      <div className="section-label">
        <span>6日迎新签到 (共40普券+5红券)</span>
        <button
          type="button"
          className="df-btn df-btn-primary"
          style={{ fontSize: 9.5, padding: '2px 7px', borderRadius: 999 }}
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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 3 }}>
        {SIGN_IN_REWARDS.map((sr) => {
          const claimed = meta.signInDay >= sr.day;
          return (
            <div
              key={sr.day}
              className="df-card"
              style={{
                padding: '3px 2px',
                alignItems: 'center',
                borderColor: claimed ? '#4ade80' : 'rgba(250,204,21,0.35)',
                opacity: claimed ? 0.6 : 1,
                gap: 1,
              }}
            >
              <span style={{ fontSize: 8.5, fontWeight: 800, color: '#fde047' }}>D{sr.day}</span>
              <span style={{ fontSize: 8, color: '#7dd3fc' }}>普×{sr.normalTickets}</span>
              {sr.redTickets > 0 && <span style={{ fontSize: 8, color: '#fca5a5' }}>红×{sr.redTickets}</span>}
              <span style={{ fontSize: 7.5, color: claimed ? '#4ade80' : '#94a3b8' }}>
                {claimed ? '✓' : '待领'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Daily & Weekly Quests */}
      <div className="section-label">
        <span>每日 / 每周任务（白嫖十连 & UR红券）</span>
      </div>
      <div className="grid-2">
        {dailyList.map(([id, title, reward, ready, claimed]) => (
          <div
            key={id}
            className="df-card"
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '4px 6px',
              opacity: claimed ? 0.55 : 1,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 9.8, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {title}
              </div>
              <div style={{ fontSize: 8.8, color: '#fde047' }}>{reward}</div>
            </div>
            <button
              type="button"
              className={`df-btn ${ready && !claimed ? 'df-btn-primary' : ''}`}
              disabled={!ready || claimed}
              style={{ fontSize: 9, padding: '2px 6px', flexShrink: 0 }}
              onClick={() => {
                const res = metaStore.claimDaily(id);
                setMsg(res.msg);
                if (res.ok) sfx.playUpgrade();
                refresh();
              }}
            >
              {claimed ? '已领' : ready ? '领' : '未满'}
            </button>
          </div>
        ))}
        {weeklyList.map(([id, title, reward, ready, claimed]) => (
          <div
            key={id}
            className="df-card"
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '4px 6px',
              borderColor: 'rgba(248,113,113,0.35)',
              opacity: claimed ? 0.55 : 1,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 9.8, fontWeight: 800, color: '#fecaca', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {title}
              </div>
              <div style={{ fontSize: 8.8, color: '#fca5a5' }}>{reward}</div>
            </div>
            <button
              type="button"
              className={`df-btn ${ready && !claimed ? 'df-btn-primary' : ''}`}
              disabled={!ready || claimed}
              style={{ fontSize: 9, padding: '2px 6px', flexShrink: 0 }}
              onClick={() => {
                const res = metaStore.claimWeekly(id);
                setMsg(res.msg);
                if (res.ok) sfx.playEvolution();
                refresh();
              }}
            >
              {claimed ? '已领' : ready ? '领' : '周常'}
            </button>
          </div>
        ))}
      </div>

      {/* S1 Battle Pass Compact Strip */}
      <div className="section-label">
        <span>S1 赛季通行证 (Lv.{bpLv}/30 · XP {meta.bpXp % 100}/100)</span>
        <span style={{ color: '#4ade80' }}>Lv.10得木+1 · Lv.15假面</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 3 }}>
        {Array.from({ length: 30 }, (_, i) => i + 1).map((lv) => {
          const reached = bpLv >= lv;
          const claimed = meta.bpClaimedLevels.includes(lv);
          const milestone =
            lv === 10 ? '得木+1' : lv === 15 ? '假面皮' : lv === 30 ? '绝版环' : lv % 5 === 0 ? '红×1' : '普×2';
          return (
            <button
              key={lv}
              type="button"
              className={`df-card clickable ${reached && !claimed ? 'affordable' : ''}`}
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
                padding: '2px 2px',
                alignItems: 'center',
                gap: 0,
                opacity: claimed ? 0.42 : reached ? 1 : 0.4,
                borderColor: lv === 10 || lv === 15 || lv === 30 ? '#facc15' : undefined,
              }}
            >
              <span style={{ fontSize: 8, fontWeight: 800, color: '#fef08a' }}>Lv.{lv}</span>
              <span style={{ fontSize: 7.5, color: lv % 5 === 0 ? '#fca5a5' : '#7dd3fc' }}>{milestone}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
