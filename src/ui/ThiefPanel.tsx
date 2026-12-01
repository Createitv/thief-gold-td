import React from 'react';
import { GAMBLE_COSTS, THIEF_MAX_EVO, getEvoTitle } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatRate, formatTime } from '../core/format';
import { getEvoCost } from '../core/formulas';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

export const ThiefPanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const { thief } = state;
  const titleTier = getEvoTitle(thief.evoLevel);
  const isMaxEvo = thief.evoLevel >= THIEF_MAX_EVO;
  const nextEvo = getEvoCost(thief.evoLevel + 1);
  const canEvolve = !isMaxEvo && state.wood >= nextEvo.wood && state.gold >= nextEvo.gold;

  const agiCost =
    thief.agiGambleLevel === 0
      ? GAMBLE_COSTS[0]
      : thief.agiGambleLevel === 1
      ? GAMBLE_COSTS[1]
      : null;
  const intCost =
    thief.intGambleLevel === 0
      ? GAMBLE_COSTS[0]
      : thief.intGambleLevel === 1
      ? GAMBLE_COSTS[1]
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {/* Hero Identity + Core Combat Metrics */}
      <div className="df-card" style={{ borderColor: 'rgba(251, 191, 36, 0.35)', padding: '5px 7px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 9,
              background: 'radial-gradient(circle, rgba(251,191,36,0.22), rgba(15,12,24,0.9))',
              border: `1.5px solid ${titleTier.glow}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <GameIcon
              name={thief.evoLevel >= 6 || state.archiveHook.activeMaskSkin ? 'thief_evolved' : 'thief_base'}
              size={34}
            />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: titleTier.color }}>
                  {titleTier.title}
                </span>
                <span className="badge-mini" style={{ background: 'rgba(251,191,36,0.18)', color: '#fde047' }}>
                  {thief.evoLevel}/{THIEF_MAX_EVO}阶
                </span>
              </div>
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fb923c' }}>
                战力 {formatNumber(derived.combatPower)}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '2px 8px',
                marginTop: 2,
                fontSize: 10,
                color: '#cbd5e1',
              }}
            >
              <span>
                攻 <b style={{ color: '#fff' }}>{formatNumber(derived.totalAtk)}</b>
              </span>
              <span>
                速 <b style={{ color: '#fde047' }}>{derived.attacksPerSec.toFixed(2)}/s</b>
              </span>
              <span>
                多重 <b style={{ color: '#fda4af' }}>{derived.multishotTargets}</b>
              </span>
              <span>
                射程 <b style={{ color: '#6ee7b7' }}>{derived.attackRange}</b>
              </span>
            </div>

            <div style={{ fontSize: 9.5, color: '#fde047', marginTop: 1 }}>
              偷金: 怪<b>{formatNumber(derived.goldStealCreep)}</b> · 矿<b>{formatNumber(derived.goldStealMine)}</b> · 猪
              <b style={{ color: '#fef08a' }}>{formatNumber(derived.goldStealPig)}</b>
            </div>
          </div>
        </div>

        {/* 3-Column STR / AGI / INT Tri-Stat Strip */}
        <div className="grid-3" style={{ marginTop: 4, gap: 4 }}>
          <div
            style={{
              background: 'rgba(120, 53, 15, 0.25)',
              border: '1px solid rgba(251, 191, 36, 0.28)',
              borderRadius: 6,
              padding: '3px 5px',
            }}
          >
            <div style={{ fontSize: 9, color: '#fbbf24', fontWeight: 700 }}>力量 (打钱+攻)</div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fef08a' }}>
              {formatNumber(derived.totalStr)}
            </div>
            <div style={{ fontSize: 8.5, color: '#94a3b8' }}>
              +{formatRate(derived.secStrRate)}/s · +{formatRate(derived.killStrGain)}/杀
            </div>
          </div>

          <div
            style={{
              background: 'rgba(136, 19, 55, 0.25)',
              border: '1px solid rgba(251, 113, 133, 0.3)',
              borderRadius: 6,
              padding: '3px 5px',
            }}
          >
            <div style={{ fontSize: 9, color: '#fb7185', fontWeight: 700 }}>敏捷 (物理波)</div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fecdd3' }}>
              {formatNumber(derived.totalAgi)}
            </div>
            <div style={{ fontSize: 8.5, color: '#94a3b8' }}>
              波{formatNumber(derived.agiWaveDamage)} · 暴{Math.round(derived.physCritChance * 100)}%
            </div>
          </div>

          <div
            style={{
              background: 'rgba(12, 74, 110, 0.28)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              borderRadius: 6,
              padding: '3px 5px',
            }}
          >
            <div style={{ fontSize: 9, color: '#38bdf8', fontWeight: 700 }}>智力 (法术波)</div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#e0f2fe' }}>
              {formatNumber(derived.totalInt)}
            </div>
            <div style={{ fontSize: 8.5, color: '#94a3b8' }}>
              波{formatNumber(derived.intWaveDamage)} · 暴{Math.round(derived.magicCritChance * 100)}%
            </div>
          </div>
        </div>
      </div>

      {/* Warcraft 3 Style 2x2 Command Skill & Affix Grid */}
      <div className="section-label" style={{ margin: '1px 0 0' }}>
        <span>主角技能栏 & 赌词条强化</span>
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#cbd5e1' }}>
          <input
            type="checkbox"
            checked={state.settings.autoEvolve}
            onChange={(e) => engine.setAutoEvolve(e.target.checked)}
            style={{ accentColor: '#fbbf24' }}
          />
          自动进化
        </label>
      </div>

      <div className="grid-2" style={{ gap: 5 }}>
        <button
          type="button"
          className={`df-card clickable ${canEvolve ? 'affordable' : 'disabled'}`}
          onClick={() => engine.evolveThief()}
          style={{ textAlign: 'left', padding: '5px 6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <GameIcon name="evolve" size={18} />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#fef08a' }}>F · 潜能进化</span>
            </div>
            <span className="badge-mini" style={{ background: '#422006', color: '#fde047' }}>
              ×{derived.evoStealMult.toFixed(1)}
            </span>
          </div>
          {isMaxEvo ? (
            <div style={{ fontSize: 9.5, color: '#4ade80', fontWeight: 700 }}>已满 51 阶 · 出神入化</div>
          ) : (
            <div style={{ display: 'flex', gap: 6, fontSize: 9.8, fontWeight: 800, marginTop: 1 }}>
              <span style={{ color: state.wood >= nextEvo.wood ? '#4ade80' : '#f87171' }}>
                {formatExactCost(nextEvo.wood)}木
              </span>
              <span style={{ color: state.gold >= nextEvo.gold ? '#fde047' : '#f87171' }}>
                {formatExactCost(nextEvo.gold)}金
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          className={`df-card clickable ${thief.stompCooldown <= 0 ? 'affordable' : 'disabled'}`}
          onClick={() => engine.castStomp()}
          style={{ textAlign: 'left', padding: '5px 6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <GameIcon name="stomp" size={18} />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#fed7aa' }}>Z · 震地眩晕</span>
            </div>
            <span
              className="badge-mini"
              style={{
                background: thief.stompCooldown <= 0 ? '#14532d' : '#334155',
                color: thief.stompCooldown <= 0 ? '#86efac' : '#cbd5e1',
              }}
            >
              {thief.stompCooldown <= 0 ? '就绪' : formatTime(thief.stompCooldown)}
            </span>
          </div>
          <div style={{ fontSize: 9.2, color: '#cbd5e1', marginTop: 1 }}>眩晕5s · 控无敌金猪/BOSS</div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${agiCost !== null && state.gold >= agiCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.gambleAffix('agi')}
          style={{ textAlign: 'left', padding: '5px 6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <GameIcon name="ring_agi" size={16} />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#fda4af' }}>敏捷强化</span>
            </div>
            <span className="badge-mini" style={{ background: '#4c0519', color: '#fda4af' }}>
              Lv.{thief.agiGambleLevel}/2
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 1 }}>
            <span style={{ fontSize: 8.8, color: '#94a3b8' }}>抽打金/木/敏词条</span>
            <span style={{ fontSize: 9.8, fontWeight: 800, color: agiCost === null ? '#4ade80' : '#fde047' }}>
              {agiCost === null ? '满级' : formatExactCost(agiCost)}
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${intCost !== null && state.gold >= intCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.gambleAffix('int')}
          style={{ textAlign: 'left', padding: '5px 6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <GameIcon name="ring_int" size={16} />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc' }}>智慧强化</span>
            </div>
            <span className="badge-mini" style={{ background: '#0c4a6e', color: '#bae6fd' }}>
              Lv.{thief.intGambleLevel}/2
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 1 }}>
            <span style={{ fontSize: 8.8, color: '#94a3b8' }}>抽资源/秒金/智词条</span>
            <span style={{ fontSize: 9.8, fontWeight: 800, color: intCost === null ? '#4ade80' : '#fde047' }}>
              {intCost === null ? '满级' : formatExactCost(intCost)}
            </span>
          </div>
        </button>
      </div>

      {thief.affixes.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {thief.affixes.map((af) => (
            <span
              key={af.id}
              className="badge-mini"
              style={{
                background: af.source === 'agi' ? 'rgba(190,18,60,0.28)' : 'rgba(2,132,199,0.28)',
                border: `1px solid ${af.source === 'agi' ? '#fb7185' : '#38bdf8'}`,
                color: '#f8fafc',
                padding: '2px 5px',
                fontSize: 9.5,
              }}
            >
              ★ {af.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
