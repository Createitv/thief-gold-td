import React from 'react';
import {
  CHALLENGE_META,
  GOLD_PIG_MAX_CHARGES,
  ROW1_CHALLENGES,
  ROW2_CHALLENGES,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatTime } from '../core/format';
import { metaStore } from '../core/metaStore';
import { PHANTOM_BEASTS } from '../core/stage2Data';
import type { ChallengeKey } from '../core/types';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

const CHALLENGE_ICON: Record<ChallengeKey, string> = {
  gold: 'gold',
  wood: 'wood',
  kill: 'kills',
  pop: 'pop',
  ogre: 'boss_demon',
  warlock: 'arcane_wand',
  dreadlord: 'gale_blade',
  ghoul: 'beast_mammoth',
};

export const ChallengePanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const { challenges } = state;
  const crystalMult = state.difficulty >= 6 ? 2.5 : 1.5;

  const renderChallengeCard = (key: ChallengeKey) => {
    const meta = CHALLENGE_META[key];
    const cd = challenges.cooldowns[key];
    const popFull = key === 'pop' && state.popTotalEarned >= state.maxPop;
    const ready = cd <= 0 && !popFull;
    const crystalAmt = Math.round(meta.crystalsBase * crystalMult) + state.archiveHook.crystalBonus;

    return (
      <button
        key={key}
        type="button"
        className={`df-card clickable ${ready ? 'affordable' : 'disabled'}`}
        onClick={() => engine.triggerChallenge(key)}
        style={{ alignItems: 'center', textAlign: 'center' }}
      >
        <GameIcon name={CHALLENGE_ICON[key]} size="var(--icon-lg)" />
        <div className="card-title">{meta.name}</div>
        <div className="card-desc" style={{ color: meta.row === 2 ? '#e9d5ff' : '#e2e8f0' }}>
          {meta.shortDesc}
        </div>
        {meta.row === 2 && (
          <span className="cost-pill crystal">+{crystalAmt}水晶</span>
        )}
        <span
          className={`cost-pill ${popFull ? 'cyan' : ready ? 'wood' : 'insufficient'}`}
          style={{ marginTop: 'auto' }}
        >
          {popFull ? '已满60' : ready ? '可挑战' : `${Math.ceil(cd)}s`}
        </span>
      </button>
    );
  };

  const pigReady = challenges.pigCharges > 0;

  return (
    <div className="panel-stack">
      {/* Central Archive Plaza: Phantom Beast Summon Bar (unlocked after Wave 40!) */}
      {state.phase === 'plaza' && (
        <div
          className="df-card"
          style={{
            borderColor: '#38bdf8',
            borderWidth: 2,
            background: 'linear-gradient(180deg, rgba(12,74,110,0.52) 0%, #14172b 100%)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className="card-title" style={{ color: '#7dd3fc' }}>
              🏛 中央存档广场 · 幻兽BOSS挑战 (每日上限8次)
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="df-btn df-btn-primary"
                onClick={() => engine.enterInfiniteAbyssFromPlaza()}
                style={{ borderColor: '#e879f9', background: 'linear-gradient(135deg, #7e22ce, #db2777)' }}
              >
                🌌 踏入无穷深渊 (第41波→∞!)
              </button>
              <button
                type="button"
                className="df-btn"
                onClick={() => engine.restart(state.difficulty)}
              >
                开新局
              </button>
            </div>
          </div>
          <div className="grid-5">
            {PHANTOM_BEASTS.map((b) => {
              const rec = metaStore.data.beasts[b.id];
              const capped = rec.todayKills >= b.dailyCap;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`df-card clickable ${capped ? 'disabled' : 'affordable'}`}
                  onClick={() => engine.summonPhantomBeast(b.id)}
                  style={{ alignItems: 'center', textAlign: 'center' }}
                  title={b.bonusDesc}
                >
                  <GameIcon name={b.sprite} size="var(--icon-md)" />
                  <div className="card-title">{b.name.slice(0, 4)}</div>
                  <span className={`cost-pill ${capped ? 'insufficient' : 'wood'}`}>
                    {rec.todayKills}/{b.dailyCap}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 1: Basic Resource Challenges */}
      <div className="section-label">
        <span>第1排 · 基础资源挑战（自动挑战1）</span>
        <span style={{ color: '#93c5fd' }}>
          已获人口 {state.popTotalEarned}/{state.maxPop}
        </span>
      </div>
      <div className="grid-4">{ROW1_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 2: Elite Challenges */}
      <div className="section-label">
        <span>第2排 · 高阶精英挑战（稳定掉落天书水晶）</span>
        <span style={{ color: '#e9d5ff' }}>
          {state.archiveHook.hasCrystalWand ? '✦水晶法杖+35' : '击杀掉水晶'}
        </span>
      </div>
      <div className="grid-4">{ROW2_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 3: Golden Pig (Z) + Auto 1 + Auto 2 + Info */}
      <div className="section-label">
        <span>第3排 · 核心爆发与自动化开关</span>
      </div>
      <div className="grid-4">
        <button
          type="button"
          className={`df-card clickable pig-card ${pigReady ? '' : 'disabled'}`}
          onClick={() => engine.triggerGoldPig()}
          style={{ alignItems: 'center', textAlign: 'center' }}
        >
          <GameIcon name="gold_pig" size="var(--icon-lg)" />
          <div className="card-title" style={{ color: '#fef08a' }}>金猪挑战 (Z)</div>
          <div className="card-desc" style={{ color: '#fde68a' }}>30秒无敌 · {derived.pigStealMult}倍金</div>
          <span
            className="badge-mini"
            style={{
              background: pigReady ? '#ca8a04' : '#334155',
              color: '#fffbeb',
            }}
          >
            次数 {challenges.pigCharges}/{GOLD_PIG_MAX_CHARGES}
          </span>
          <div className="card-sub" style={{ color: '#fcd34d', fontWeight: 700 }}>
            {challenges.pigCharges >= GOLD_PIG_MAX_CHARGES
              ? '已存满3次'
              : `充能 ${formatTime(challenges.pigRechargeTimer)}`}
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${challenges.autoChallenge1 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleAutoChallenge(1)}
          style={{ alignItems: 'center', textAlign: 'center' }}
        >
          <GameIcon name="auto" size="var(--icon-lg)" />
          <div className="card-title">自动挑战 1</div>
          <div className="card-desc">自动循环第1排</div>
          <span
            className={`cost-pill ${challenges.autoChallenge1 ? 'wood' : ''}`}
            style={{
              marginTop: 'auto',
              background: challenges.autoChallenge1 ? '#15803d' : '#334155',
              borderColor: challenges.autoChallenge1 ? '#4ade80' : '#64748b',
              color: '#ffffff',
            }}
          >
            {challenges.autoChallenge1 ? '已开启' : '已关闭'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${challenges.autoChallenge2 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleAutoChallenge(2)}
          style={{ alignItems: 'center', textAlign: 'center' }}
        >
          <GameIcon name="auto" size="var(--icon-lg)" />
          <div className="card-title">自动挑战 2</div>
          <div className="card-desc">自动循环精英排</div>
          <span
            className={`cost-pill ${challenges.autoChallenge2 ? 'wood' : ''}`}
            style={{
              marginTop: 'auto',
              background: challenges.autoChallenge2 ? '#15803d' : '#334155',
              borderColor: challenges.autoChallenge2 ? '#4ade80' : '#64748b',
              color: '#ffffff',
            }}
          >
            {challenges.autoChallenge2 ? '已开启' : '已关闭'}
          </span>
        </button>

        <div
          className="df-card"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            background: 'rgba(20, 26, 48, 0.72)',
          }}
        >
          <GameIcon name="stomp" size="var(--icon-md)" />
          <div className="card-title" style={{ color: '#fde047' }}>三猪爆发</div>
          <div className="card-desc">
            存满3只金猪
            <br />
            重Roll3倍金币
            <br />
            攒1000兆点圣!
          </div>
        </div>
      </div>
    </div>
  );
};
