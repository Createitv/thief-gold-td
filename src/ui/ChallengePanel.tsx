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
    const cdMax = Math.max(1, meta.cooldown);
    const cdPct = popFull ? 100 : ready ? 100 : Math.max(0, Math.min(100, (1 - cd / cdMax) * 100));
    const crystalAmt =
      meta.row === 2
        ? computeEliteCrystalReward(meta.crystalsBase, waveRef, state.difficulty, state.archiveHook.crystalBonus)
        : 0;

    return (
      <button
        key={key}
        type="button"
        className={`df-card clickable bento-challenge-card ${ready ? 'affordable' : 'disabled'}`}
        onClick={() => engine.triggerChallenge(key)}
        style={{
          alignItems: 'center',
          textAlign: 'center',
          borderColor: ready ? `${entry.themeColor}88` : undefined,
        }}
        title={`${entry.name} · ${entry.shortDesc}${entry.traitTag ? ` · ${entry.traitTag}` : ''}`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 7,
              border: `1.5px solid ${entry.themeColor}aa`,
              background: 'radial-gradient(circle, rgba(35, 32, 58, 0.92), rgba(10, 11, 20, 0.96))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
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
              <GameIcon name={entry.sprite} size={30} />
            </div>
          </div>

          <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
            <div
              className="card-title"
              style={{
                color: meta.row === 2 ? entry.accentColor : '#f8fafc',
                fontSize: 'var(--fs-sm)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {entry.name}
            </div>
            <div
              className="card-sub"
              style={{
                color: meta.row === 2 ? '#e9d5ff' : '#cbd5e1',
                fontSize: 'calc(10.5px * var(--ui-scale))',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {entry.shortDesc}
            </div>
          </div>
        </div>

        {/* Trait / Crystal / Abyss Tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 3, width: '100%' }}>
          {entry.traitTag && (
            <span
              className="badge-mini"
              style={{
                background: 'rgba(88, 28, 135, 0.65)',
                color: '#f5d0fe',
                border: `1px solid ${entry.themeColor}88`,
                fontSize: 'calc(9.5px * var(--ui-scale))',
                padding: '1px 5px',
              }}
            >
              {entry.traitTag}
            </span>
          )}
          {meta.row === 2 && (
            <span className="cost-pill bento-pill-xs crystal">
              +{formatNumber(crystalAmt)}晶{epoch.equipDropChance > 0 ? '+箱' : ''}
            </span>
          )}
          {epoch.abyssScoreBonus > 0 && (
            <span
              className="badge-mini"
              style={{
                background: 'rgba(136, 19, 55, 0.72)',
                color: '#fda4af',
                border: '1px solid #fb7185',
                fontSize: 'calc(9.5px * var(--ui-scale))',
                padding: '1px 4px',
              }}
            >
              +深渊分
            </span>
          )}
        </div>

        {/* Cooldown Status + Progress Bar */}
        <div style={{ width: '100%', marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span
            className={`cost-pill bento-pill-xs ${popFull ? 'cyan' : ready ? 'wood' : 'insufficient'}`}
            style={{ width: '100%' }}
          >
            {popFull ? '已满60' : ready ? '⚡ 可挑战' : `冷却 ${Math.ceil(cd)}s`}
          </span>
          <div className="cd-mini-track">
            <div
              className="cd-mini-fill"
              style={{
                width: `${cdPct}%`,
                background: popFull ? '#38bdf8' : ready ? '#4ade80' : entry.themeColor,
              }}
            />
          </div>
        </div>
      </button>
    );
  };

  const pigReady = challenges.pigCharges > 0;

  return (
    <div className="panel-stack bento-tight">
      {/* Compact 1-Row Epoch Header Strip */}
      <div
        className="df-card bento-epoch-bar"
        style={{
          borderColor: epoch.borderColor,
          background: epoch.bgGradient,
        }}
      >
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
        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 900, color: epoch.themeColor, whiteSpace: 'nowrap' }}>
          {epoch.title}({epoch.waveRangeText})
        </span>
        <span
          style={{
            fontSize: 'var(--fs-xs)',
            color: '#f1f5f9',
            fontWeight: 700,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
          }}
          title={epoch.summaryTag}
        >
          {epoch.summaryTag}
        </span>
        <span
          className="badge-mini"
          style={{
            background: 'rgba(15, 23, 42, 0.85)',
            color: nextEpochInfo ? '#bae6fd' : '#fda4af',
            border: `1px solid ${nextEpochInfo ? '#38bdf8' : '#fb7185'}`,
          }}
        >
          {nextEpochInfo ? `下纪元还差${nextEpochInfo.wavesLeft}波` : '🌌 终极深渊'}
        </span>
      </div>

      {/* Central Archive Plaza: Compact Phantom Beast Bar (only after Wave 40!) */}
      {state.phase === 'plaza' && (
        <div
          className="df-card bento-card-compact"
          style={{
            borderColor: '#38bdf8',
            background: 'linear-gradient(180deg, rgba(12,74,110,0.52) 0%, #14172b 100%)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 900, color: '#7dd3fc' }}>
              🏛 中央广场 · 幻兽BOSS (每日8次)
            </span>
            <div style={{ display: 'flex', gap: 5 }}>
              <button
                type="button"
                className="df-btn df-btn-primary bento-btn-xs"
                onClick={() => engine.enterInfiniteAbyssFromPlaza()}
                style={{ borderColor: '#e879f9', background: 'linear-gradient(135deg, #7e22ce, #db2777)' }}
              >
                🌌 踏入无穷深渊(W41→∞)
              </button>
              <button type="button" className="df-btn bento-btn-xs" onClick={() => engine.restart(state.difficulty)}>
                开新局
              </button>
            </div>
          </div>
          <div className="grid-5" style={{ gap: 5 }}>
            {PHANTOM_BEASTS.map((b) => {
              const rec = metaStore.data.beasts[b.id];
              const capped = rec.todayKills >= b.dailyCap;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`df-card clickable bento-card-compact ${capped ? 'disabled' : 'affordable'}`}
                  onClick={() => engine.summonPhantomBeast(b.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '4px 5px' }}
                  title={b.bonusDesc}
                >
                  <GameIcon name={b.sprite} size="20px" />
                  <span style={{ fontSize: 'calc(11px * var(--ui-scale))', fontWeight: 800 }}>{b.name.slice(0, 3)}</span>
                  <span style={{ fontSize: 'calc(10px * var(--ui-scale))', color: capped ? '#fca5a5' : '#86efac', fontWeight: 900 }}>
                    {rec.todayKills}/{b.dailyCap}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 1 (4 Columns): Gold / Wood / Kill / Pop Challenges */}
      <div className="section-label bento-label">
        <span>第1排 · 纪元{epoch.roman}基础悬赏（自动挑战1）</span>
        <span style={{ color: '#93c5fd', fontSize: 'var(--fs-xs)' }}>
          人口 {state.popTotalEarned}/{state.maxPop} · 金木×{epoch.row1ResMult}
        </span>
      </div>
      <div className="grid-4" style={{ gap: 6 }}>{ROW1_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 2 (4 Columns): Elite Lords 1..4 */}
      <div className="section-label bento-label">
        <span>第2排 · 纪元{epoch.roman}精英领主（稳定掉水晶）</span>
        <span style={{ color: '#e9d5ff', fontSize: 'var(--fs-xs)' }}>
          {epoch.equipDropChance > 0
            ? `✨ ${Math.round(epoch.equipDropChance * 100)}%掉高阶装备箱`
            : state.archiveHook.hasCrystalWand
            ? '✦水晶法杖+35'
            : '随波进化形态与爆率'}
        </span>
      </div>
      <div className="grid-4" style={{ gap: 6 }}>{ROW2_CHALLENGES.map(renderChallengeCard)}</div>

      {/* Row 3 (3 Columns): Wide Golden Pig (Z) | Auto 1 Toggle | Auto 2 Toggle */}
      <div className="section-label bento-label">
        <span>第3排 · 进化金猪爆发 & 自动挑战开关</span>
        <span style={{ color: pigEvo.badgeColor, fontSize: 'var(--fs-xs)' }}>
          {pigEvo.name} ({derived.pigStealMult}×) {pigEvo.nextHint ? `· ${pigEvo.nextHint}` : '· 终极天猪皇!'}
        </span>
      </div>
      <div className="bento-challenge-row3">
        <button
          type="button"
          className={`df-card clickable pig-card bento-card-compact ${pigReady ? '' : 'disabled'}`}
          onClick={() => engine.triggerGoldPig()}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            textAlign: 'left',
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
              flexShrink: 0,
            }}
          >
            <GameIcon name={pigEvo.sprite} size={42} />
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
              <span className="card-title" style={{ color: pigEvo.badgeColor, fontSize: 'var(--fs-md)' }}>
                🐷 {pigEvo.name} (Z)
              </span>
              <span
                className="badge-mini"
                style={{
                  background: pigReady ? '#ca8a04' : '#334155',
                  color: '#fffbeb',
                }}
              >
                {challenges.pigCharges}/{GOLD_PIG_MAX_CHARGES}次
              </span>
            </div>
            <div className="card-sub" style={{ color: '#fde68a', fontWeight: 800 }}>
              {derived.pigStealMult}倍暴富偷金 · {pigEvo.bonusDropTag}
            </div>
            <div style={{ fontSize: 'calc(10.5px * var(--ui-scale))', color: '#fcd34d', fontWeight: 700 }}>
              {challenges.pigCharges >= GOLD_PIG_MAX_CHARGES
                ? '✨ 已存满3次 · 点击立即召唤！'
                : `充能中 ${formatTime(challenges.pigRechargeTimer)} · 受击爆木/水晶`}
            </div>
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable bento-card-compact ${challenges.autoChallenge1 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleAutoChallenge(1)}
          style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <GameIcon name="auto" size="20px" />
            <span className="card-title" style={{ fontSize: 'var(--fs-sm)' }}>自动挑战 1</span>
          </div>
          <div className="card-sub">循环第1排(X)</div>
          <span
            className={`cost-pill bento-pill-xs ${challenges.autoChallenge1 ? 'wood' : ''}`}
            style={{
              background: challenges.autoChallenge1 ? '#15803d' : '#334155',
              borderColor: challenges.autoChallenge1 ? '#4ade80' : '#64748b',
              color: '#ffffff',
            }}
          >
            {challenges.autoChallenge1 ? '✓ 已开启' : '已关闭'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable bento-card-compact ${challenges.autoChallenge2 ? 'active-toggle' : ''}`}
          onClick={() => engine.toggleAutoChallenge(2)}
          style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <GameIcon name="auto" size="20px" />
            <span className="card-title" style={{ fontSize: 'var(--fs-sm)' }}>自动挑战 2</span>
          </div>
          <div className="card-sub">循环精英排</div>
          <span
            className={`cost-pill bento-pill-xs ${challenges.autoChallenge2 ? 'wood' : ''}`}
            style={{
              background: challenges.autoChallenge2 ? '#15803d' : '#334155',
              borderColor: challenges.autoChallenge2 ? '#4ade80' : '#64748b',
              color: '#ffffff',
            }}
          >
            {challenges.autoChallenge2 ? '✓ 已开启' : '已关闭'}
          </span>
        </button>
      </div>
    </div>
  );
};
