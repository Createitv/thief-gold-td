import React from 'react';
import {
  CHALLENGE_META,
  GOLD_PIG_MAX_CHARGES,
  ROW1_CHALLENGES,
  ROW2_CHALLENGES,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatTime } from '../core/format';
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
  const { state } = engine;
  const { challenges } = state;
  const crystalUnlocked = state.difficulty >= 6;

  const renderChallengeCard = (key: ChallengeKey) => {
    const meta = CHALLENGE_META[key];
    const cd = challenges.cooldowns[key];
    const popFull = key === 'pop' && state.popTotalEarned >= state.maxPop;
    const ready = cd <= 0 && !popFull;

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
              background: crystalUnlocked ? 'rgba(147, 51, 234, 0.35)' : 'rgba(51, 65, 85, 0.5)',
              color: crystalUnlocked ? '#e9d5ff' : '#94a3b8',
            }}
          >
            {crystalUnlocked ? `+${meta.crystalsBase}水晶` : 'N6掉水晶'}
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
        <span>第2排 · 高阶精英挑战（自动挑战2）</span>
        <span style={{ color: crystalUnlocked ? '#d8b4fe' : '#64748b' }}>
          {crystalUnlocked ? '水晶掉落已激活' : 'N6+开放水晶'}
        </span>
      </div>
      <div className="grid-4">{ROW2_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 3: Golden Pig (Z) + Auto 1 + Auto 2 + Info */}
      <div className="section-label">
        <span>第3排 · 核心爆发与自动化开关</span>
      </div>
      <div className="grid-4">
        {/* (3,1) 金猪挑战 (Z) */}
        <button
          type="button"
          className={`df-card clickable pig-card ${pigReady ? '' : 'disabled'}`}
          onClick={() => engine.triggerGoldPig()}
          style={{ alignItems: 'center', textAlign: 'center', padding: '6px 4px' }}
        >
          <GameIcon name="gold_pig" size={28} />
          <div style={{ fontSize: 10.5, fontWeight: 900, color: '#fef08a' }}>金猪挑战 (Z)</div>
          <div style={{ fontSize: 9, color: '#fde68a' }}>30秒无敌 · 30倍金</div>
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

        {/* (3,2) 自动挑战 1 (X) */}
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

        {/* (3,3) 自动挑战 2 */}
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

        {/* (3,4) Tactical Tip & Pig Strategy Card */}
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
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fde047' }}>金猪口诀</div>
          <div style={{ fontSize: 8.5, color: '#94a3b8', lineHeight: 1.3 }}>
            3阶起手开猪
            <br />
            站黄金位+Z晕
            <br />
            240s充能存3只
          </div>
        </div>
      </div>
    </div>
  );
};
