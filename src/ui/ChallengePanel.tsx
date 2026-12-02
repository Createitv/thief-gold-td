import React from 'react';
import {
  computeEliteCrystalReward,
  getChallengeEpoch,
  getChallengeEpochEntry,
  getGoldenPigEvolution,
  getNextChallengeEpoch,
} from '../core/challengeEpochs';
import {
  CHALLENGE_META,
  GOLD_PIG_MAX_CHARGES,
  ROW1_CHALLENGES,
  ROW2_CHALLENGES,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatNumber, formatTime } from '../core/format';
import { metaStore } from '../core/metaStore';
import { PHANTOM_BEASTS } from '../core/stage2Data';
import type { ChallengeKey } from '../core/types';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

export const ChallengePanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const { challenges } = state;
  const waveRef = Math.max(1, state.wave);
  const epoch = getChallengeEpoch(waveRef);
  const nextEpochInfo = getNextChallengeEpoch(waveRef);
  const pigEvo = getGoldenPigEvolution(waveRef);

  const renderChallengeCard = (key: ChallengeKey) => {
    const meta = CHALLENGE_META[key];
    const entry = getChallengeEpochEntry(key, waveRef);
    const cd = challenges.cooldowns[key];
    const popFull = key === 'pop' && state.popTotalEarned >= state.maxPop;
    const ready = cd <= 0 && !popFull;
    const crystalAmt =
      meta.row === 2
        ? computeEliteCrystalReward(meta.crystalsBase, waveRef, state.difficulty, state.archiveHook.crystalBonus)
        : 0;

    return (
      <button
        key={key}
        type="button"
        className={`df-card clickable ${ready ? 'affordable' : 'disabled'}`}
        onClick={() => engine.triggerChallenge(key)}
        style={{
          alignItems: 'center',
          textAlign: 'center',
          borderColor: ready ? `${entry.themeColor}88` : undefined,
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 8,
            border: `1.5px solid ${entry.themeColor}aa`,
            background: 'radial-gradient(circle, rgba(35, 32, 58, 0.92), rgba(10, 11, 20, 0.96))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              filter: entry.hueShift ? `hue-rotate(${entry.hueShift}deg) saturate(112%)` : undefined,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GameIcon name={entry.sprite} size={40} />
          </div>
        </div>

        <div className="card-title" style={{ color: meta.row === 2 ? entry.accentColor : '#f8fafc', fontSize: 'var(--fs-sm)' }}>
          {entry.name}
        </div>
        <div className="card-desc" style={{ color: meta.row === 2 ? '#e9d5ff' : '#cbd5e1', fontSize: 'var(--fs-xs)' }}>
          {entry.shortDesc}
        </div>

        {entry.traitTag && (
          <span
            className="badge-mini"
            style={{
              background: 'rgba(88, 28, 135, 0.65)',
              color: '#f5d0fe',
              border: `1px solid ${entry.themeColor}88`,
              fontSize: 10,
            }}
          >
            {entry.traitTag}
          </span>
        )}

        {meta.row === 2 && (
          <span className="cost-pill crystal">
            +{formatNumber(crystalAmt)}水晶{epoch.equipDropChance > 0 ? ' · 装备箱' : ''}
          </span>
        )}

        {epoch.abyssScoreBonus > 0 && (
          <span
            className="badge-mini"
            style={{
              background: 'rgba(136, 19, 55, 0.72)',
              color: '#fda4af',
              border: '1px solid #fb7185',
              fontSize: 10,
            }}
          >
            +深渊积分
          </span>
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
      {/* 🔥 Wave-Driven 5-Epoch Challenge Evolution Header Card */}
      <div
        className="df-card"
        style={{
          borderColor: epoch.borderColor,
          background: epoch.bgGradient,
          padding: '8px 10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              className="badge-mini"
              style={{
                background: 'rgba(10, 10, 22, 0.88)',
                color: epoch.themeColor,
                border: `1.5px solid ${epoch.themeColor}`,
                fontWeight: 900,
              }}
            >
              纪元 {epoch.roman}
            </span>
            <span style={{ fontSize: 'var(--fs-md)', fontWeight: 900, color: epoch.themeColor }}>
              {epoch.title}（{epoch.waveRangeText}）
            </span>
          </div>

          <span
            className="badge-mini"
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              color: nextEpochInfo ? '#bae6fd' : '#fda4af',
              border: `1px solid ${nextEpochInfo ? '#38bdf8' : '#fb7185'}`,
            }}
          >
            {nextEpochInfo
              ? `距下一纪元【${nextEpochInfo.next.title}】还差 ${nextEpochInfo.wavesLeft} 波`
              : '🌌 已达终极深渊纪元'}
          </span>
        </div>

        <div className="card-desc" style={{ color: '#f1f5f9', marginTop: 4 }}>
          当前纪元加成：<b style={{ color: epoch.themeColor }}>{epoch.summaryTag}</b>
        </div>
      </div>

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

      {/* Row 1: Basic Resource Challenges (Dynamic per Epoch!) */}
      <div className="section-label">
        <span>第1排 · 纪元{epoch.roman}基础悬赏（自动挑战1）</span>
        <span style={{ color: '#93c5fd' }}>
          已获人口 {state.popTotalEarned}/{state.maxPop} · 金木×{epoch.row1ResMult}
        </span>
      </div>
      <div className="grid-4">{ROW1_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 2: Elite Challenges (Dynamic per Epoch!) */}
      <div className="section-label">
        <span>第2排 · 纪元{epoch.roman}精英领主（稳定掉天书水晶）</span>
        <span style={{ color: '#e9d5ff' }}>
          {epoch.equipDropChance > 0
            ? `✨ ${Math.round(epoch.equipDropChance * 100)}%掉高阶装备箱!`
            : state.archiveHook.hasCrystalWand
            ? '✦水晶法杖+35'
            : '随波进化形态与爆率'}
        </span>
      </div>
      <div className="grid-4">{ROW2_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 3: Evolved Golden Pig (Z) + Auto 1 + Auto 2 + Info */}
      <div className="section-label">
        <span>第3排 · 进化金猪爆发与自动化开关</span>
        <span style={{ color: pigEvo.badgeColor }}>当前形态：{pigEvo.name} ({derived.pigStealMult}×)</span>
      </div>
      <div className="grid-4">
        <button
          type="button"
          className={`df-card clickable pig-card ${pigReady ? '' : 'disabled'}`}
          onClick={() => engine.triggerGoldPig()}
          style={{
            alignItems: 'center',
            textAlign: 'center',
            borderColor: pigReady ? pigEvo.haloColor : undefined,
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 9,
              border: `1.5px solid ${pigEvo.haloColor}`,
              background: 'radial-gradient(circle, rgba(120, 53, 15, 0.52), rgba(14, 12, 24, 0.95))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GameIcon name={pigEvo.sprite} size={44} />
          </div>
          <div className="card-title" style={{ color: pigEvo.badgeColor, fontSize: 'var(--fs-sm)' }}>
            {pigEvo.name} (Z)
          </div>
          <div className="card-desc" style={{ color: '#fde68a', fontSize: 'var(--fs-xs)' }}>
            {derived.pigStealMult}倍金 · {pigEvo.bonusDropTag}
          </div>
          <span
            className="badge-mini"
            style={{
              background: pigReady ? '#ca8a04' : '#334155',
              color: '#fffbeb',
            }}
          >
            次数 {challenges.pigCharges}/{GOLD_PIG_MAX_CHARGES}
          </span>
          <div className="card-sub" style={{ color: '#fcd34d', fontWeight: 700, fontSize: 10 }}>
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
          <div className="card-title" style={{ color: '#fde047' }}>金猪进化</div>
          <div className="card-desc" style={{ fontSize: 'var(--fs-xs)' }}>
            {pigEvo.nextHint ? (
              <>
                {pigEvo.nextHint}
                <br />
                <span style={{ color: '#93c5fd' }}>高阶金猪受击额外爆木/水晶!</span>
              </>
            ) : (
              <>
                已觉醒终极天猪皇!
                <br />
                120×偷金+爆木+水晶+深渊分!
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
