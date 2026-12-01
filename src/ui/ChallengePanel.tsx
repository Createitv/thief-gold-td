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
        style={{ alignItems: 'center', textAlign: 'center', padding: '6px 4px' }}
      >
        <GameIcon name={CHALLENGE_ICON[key]} size={24} />
        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f8fafc', lineHeight: 1.15 }}>
          {meta.name}
        </div>
        <div style={{ fontSize: 9, color: meta.row === 2 ? '#d8b4fe' : '#cbd5e1', lineHeight: 1.15 }}>
          {meta.shortDesc}
        </div>
        {meta.row === 2 && (
          <span
            className="badge-mini"
            style={{
              background: 'rgba(147, 51, 234, 0.35)',
              color: '#e9d5ff',
            }}
          >
            +{crystalAmt}水晶
          </span>
        )}
        <div
          style={{
            marginTop: 'auto',
            fontSize: 9.5,
            fontWeight: 800,
            color: popFull ? '#60a5fa' : ready ? '#4ade80' : '#f87171',
          }}
        >
          {popFull ? '已满60' : ready ? '可挑战' : `${Math.ceil(cd)}s`}
        </div>
      </button>
    );
  };

  const pigReady = challenges.pigCharges > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {/* Central Archive Plaza: Phantom Beast Summon Bar (unlocked after Wave 40!) */}
      {state.phase === 'plaza' && (
        <div
          className="df-card"
          style={{
            borderColor: '#38bdf8',
            background: 'linear-gradient(180deg, rgba(12,74,110,0.45) 0%, #111324 100%)',
            padding: '7px 8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <span style={{ fontSize: 11.5, fontWeight: 900, color: '#7dd3fc' }}>
              🏛 中央存档广场 · 幻兽BOSS挑战 (每日上限8次)
            </span>
            <button
              type="button"
              className="df-btn"
              style={{ fontSize: 9.5, padding: '2px 7px' }}
              onClick={() => engine.restart(state.difficulty)}
            >
              开新局
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 4 }}>
            {PHANTOM_BEASTS.map((b) => {
              const rec = metaStore.data.beasts[b.id];
              const capped = rec.todayKills >= b.dailyCap;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`df-card clickable ${capped ? 'disabled' : 'affordable'}`}
                  onClick={() => engine.summonPhantomBeast(b.id)}
                  style={{ padding: '4px 3px', alignItems: 'center', textAlign: 'center' }}
                  title={b.bonusDesc}
                >
                  <GameIcon name={b.sprite} size={22} />
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#f8fafc', lineHeight: 1.1 }}>
                    {b.name.slice(0, 4)}
                  </div>
                  <div style={{ fontSize: 8.5, color: capped ? '#f87171' : '#4ade80', fontWeight: 800 }}>
                    {rec.todayKills}/{b.dailyCap}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 1: Basic Resource Challenges */}
      <div className="section-label" style={{ marginTop: 0 }}>
        <span>第1排 · 基础资源挑战（自动挑战1）</span>
        <span style={{ color: '#93c5fd' }}>
          已获人口 {state.popTotalEarned}/{state.maxPop}
        </span>
      </div>
      <div className="grid-4">{ROW1_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 2: Elite Challenges */}
      <div className="section-label">
        <span>第2排 · 高阶精英挑战（稳定掉落天书水晶）</span>
        <span style={{ color: '#d8b4fe' }}>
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
          style={{ alignItems: 'center', textAlign: 'center', padding: '6px 4px' }}
        >
          <GameIcon name="gold_pig" size={28} />
          <div style={{ fontSize: 10.5, fontWeight: 900, color: '#fef08a' }}>金猪挑战 (Z)</div>
          <div style={{ fontSize: 9, color: '#fde68a' }}>30秒无敌 · {derived.pigStealMult}倍金</div>
          <span
            className="badge-mini"
            style={{
              background: pigReady ? '#ca8a04' : '#334155',
              color: '#fffbeb',
              marginTop: 2,
            }}
          >
            次数 {challenges.pigCharges}/{GOLD_PIG_MAX_CHARGES}
          </span>
          <div style={{ fontSize: 8.5, color: '#fcd34d' }}>
            {challenges.pigCharges >= GOLD_PIG_MAX_CHARGES
              ? '已存满3次'
              : `充能 ${formatTime(challenges.pigRechargeTimer)}`}
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${challenges.autoChallenge1 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleAutoChallenge(1)}
          style={{ alignItems: 'center', textAlign: 'center', padding: '6px 4px' }}
        >
          <GameIcon name="auto" size={24} />
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f8fafc' }}>自动挑战 1</div>
          <div style={{ fontSize: 9, color: '#94a3b8' }}>自动循环第1排</div>
          <span
            className="badge-mini"
            style={{
              marginTop: 'auto',
              background: challenges.autoChallenge1 ? '#16a34a' : '#334155',
              color: '#fff',
              padding: '2px 7px',
            }}
          >
            {challenges.autoChallenge1 ? '已开启' : '已关闭'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${challenges.autoChallenge2 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleAutoChallenge(2)}
          style={{ alignItems: 'center', textAlign: 'center', padding: '6px 4px' }}
        >
          <GameIcon name="auto" size={24} />
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f8fafc' }}>自动挑战 2</div>
          <div style={{ fontSize: 9, color: '#94a3b8' }}>自动循环精英排</div>
          <span
            className="badge-mini"
            style={{
              marginTop: 'auto',
              background: challenges.autoChallenge2 ? '#16a34a' : '#334155',
              color: '#fff',
              padding: '2px 7px',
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
            padding: '5px 4px',
            background: 'rgba(15, 23, 42, 0.5)',
          }}
        >
          <GameIcon name="stomp" size={20} />
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>三猪爆发</div>
          <div style={{ fontSize: 8.5, color: '#94a3b8', lineHeight: 1.3 }}>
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
