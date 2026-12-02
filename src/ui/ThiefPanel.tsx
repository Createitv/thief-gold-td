import React from 'react';
import { COMBAT_AURAS, GAMBLE_COSTS, MAX_AURA_LV, THIEF_MAX_EVO, getEvoTitle } from '../core/constants';
import type { GameEngine } from '../core/engine';
import { getEvoAppearance } from '../core/evoAppearance';
import { formatExactCost, formatNumber, formatRate, formatTime } from '../core/format';
import { getAuraUpgradeCost, getEvoCost } from '../core/formulas';
import { BOSS_PERK_POOL } from '../core/stage2Data';
import { GameIcon } from './GameIcon';
import { ThiefEvoPortrait } from './ThiefEvoPortrait';

interface Props {
  engine: GameEngine;
}

export const ThiefPanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const { thief } = state;
  const titleTier = getEvoTitle(thief.evoLevel);
  const appearance = getEvoAppearance(thief.evoLevel);
  const isMaxEvo = thief.evoLevel >= THIEF_MAX_EVO;
  const nextAppearance = !isMaxEvo ? getEvoAppearance(thief.evoLevel + 1) : null;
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
    <div className="panel-stack">
      {/* Hero Identity + Core Combat Metrics */}
      <div className="df-card" style={{ borderColor: `${appearance.palette.glowColor}88` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ThiefEvoPortrait
            evoLevel={thief.evoLevel}
            equipMaskSkin={state.archiveHook.activeMaskSkin}
            size={68}
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: appearance.palette.nameColor }}>
                  {appearance.formName}
                </span>
                <span
                  className="badge-mini"
                  style={{
                    background: `${appearance.palette.armorDark}cc`,
                    color: appearance.palette.nameColor,
                    border: `1px solid ${appearance.palette.glowColor}`,
                  }}
                >
                  {thief.evoLevel}/{THIEF_MAX_EVO}阶 · {titleTier.title}
                </span>
              </div>
              <span style={{ fontSize: 'var(--fs-md)', fontWeight: 900, color: '#fdba74' }}>
                战力 {formatNumber(derived.combatPower)}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '4px 12px',
                marginTop: 4,
                fontSize: 'var(--fs-sm)',
                color: '#e2e8f0',
              }}
            >
              <span>
                攻 <b style={{ color: '#ffffff' }}>{formatNumber(derived.totalAtk)}</b>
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

            <div style={{ fontSize: 'var(--fs-sm)', color: '#fde047', marginTop: 3, fontWeight: 700 }}>
              偷金: 怪<b style={{ color: '#fff' }}>{formatNumber(derived.goldStealCreep)}</b> · 矿
              <b style={{ color: '#fff' }}>{formatNumber(derived.goldStealMine)}</b> · 猪
              <b style={{ color: '#fef08a' }}>{formatNumber(derived.goldStealPig)}</b>
              {derived.woodPerHit > 0 && (
                <span style={{ color: '#4ade80', marginLeft: 8 }}>
                  · 窃木 <b style={{ color: '#bbf7d0' }}>+{Math.round(derived.woodPerHit * (1 + derived.woodBonusPct))}/击</b>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3-Column STR / AGI / INT Tri-Stat Strip */}
        <div className="grid-3-always" style={{ marginTop: 6 }}>
          <div
            style={{
              background: 'rgba(120, 53, 15, 0.34)',
              border: '1px solid rgba(251, 191, 36, 0.42)',
              borderRadius: 8,
              padding: '6px 8px',
            }}
          >
            <div style={{ fontSize: 'var(--fs-xs)', color: '#fde047', fontWeight: 800 }}>力量 (打钱+攻)</div>
            <div className="card-value" style={{ color: '#fef08a', marginTop: 2 }}>
              {formatNumber(derived.totalStr)}
            </div>
            <div className="card-sub" style={{ marginTop: 2 }}>
              +{formatRate(derived.secStrRate)}/s · +{formatRate(derived.killStrGain)}/杀
            </div>
          </div>

          <div
            style={{
              background: 'rgba(136, 19, 55, 0.34)',
              border: '1px solid rgba(251, 113, 133, 0.42)',
              borderRadius: 8,
              padding: '6px 8px',
            }}
          >
            <div style={{ fontSize: 'var(--fs-xs)', color: '#fda4af', fontWeight: 800 }}>敏捷 (物理波)</div>
            <div className="card-value" style={{ color: '#ffe4e6', marginTop: 2 }}>
              {formatNumber(derived.totalAgi)}
            </div>
            <div className="card-sub" style={{ marginTop: 2 }}>
              波{formatNumber(derived.agiWaveDamage)} · 暴{Math.round(derived.physCritChance * 100)}%
            </div>
          </div>

          <div
            style={{
              background: 'rgba(12, 74, 110, 0.38)',
              border: '1px solid rgba(56, 189, 248, 0.42)',
              borderRadius: 8,
              padding: '6px 8px',
            }}
          >
            <div style={{ fontSize: 'var(--fs-xs)', color: '#7dd3fc', fontWeight: 800 }}>智力 (法术波)</div>
            <div className="card-value" style={{ color: '#e0f2fe', marginTop: 2 }}>
              {formatNumber(derived.totalInt)}
            </div>
            <div className="card-sub" style={{ marginTop: 2 }}>
              波{formatNumber(derived.intWaveDamage)} · 暴{Math.round(derived.magicCritChance * 100)}%
            </div>
          </div>
        </div>
        {/* Collected Boss-Kill Synergy Badges */}
        {state.roguelike.bossPerks.length > 0 && (
          <div style={{ marginTop: 7, paddingTop: 6, borderTop: '1px solid rgba(250,204,21,0.22)' }}>
            <div style={{ fontSize: 'var(--fs-xs)', color: '#fef08a', fontWeight: 800, marginBottom: 4 }}>
              🎁 首领神赐流派 ({state.roguelike.bossPerks.length})
            </div>
            <div className="synergy-badge-list">
              {state.roguelike.bossPerks.map((pid) => {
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
                      background: `${def.borderColor}26`,
                      boxShadow: `0 0 8px ${def.borderColor}30`,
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
      </div>

      {/* 4 Always-Visible Combat Auras: Instant Free Switch + Upgrade */}
      <div className="section-label">
        <span style={{ color: '#fef08a' }}>✦ 主角光环 · 常驻切换与升级</span>
        <span style={{ color: '#cbd5e1' }}>已解锁光环免费秒切</span>
      </div>

      <div className="grid-2">
        {COMBAT_AURAS.map((aura) => {
          const lv = thief.auras.levels[aura.id];
          const unlocked = lv >= 1;
          const isActive = thief.auras.active === aura.id && unlocked;
          const isMax = lv >= MAX_AURA_LV;
          const nextCost = getAuraUpgradeCost(lv + 1);
          const canAffordNext =
            !isMax && state.gold >= nextCost.gold && state.wood >= nextCost.wood;

          return (
            <div
              key={aura.id}
              className={`df-card aura-card ${isActive ? 'aura-active' : ''} ${
                !unlocked && canAffordNext ? 'affordable' : ''
              }`}
              onClick={() => engine.selectOrUnlockAura(aura.id)}
              style={{
                cursor: 'pointer',
                borderColor: isActive
                  ? aura.borderColor
                  : unlocked
                  ? `${aura.borderColor}88`
                  : undefined,
                background: isActive ? aura.bgTint : undefined,
                boxShadow: isActive ? `0 0 14px ${aura.borderColor}44` : undefined,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
                <span className="card-title" style={{ color: aura.color }}>
                  {aura.emoji} {aura.shortName}
                </span>
                <span
                  className="badge-mini"
                  style={{
                    background: isActive ? aura.borderColor : unlocked ? '#1e293b' : '#334155',
                    color: isActive ? '#09080f' : unlocked ? aura.color : '#e2e8f0',
                  }}
                >
                  {isActive ? `生效 Lv.${lv}` : unlocked ? `Lv.${lv}` : '未解锁'}
                </span>
              </div>

              <div className="card-desc">{aura.getDesc(lv)}</div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 'auto',
                  paddingTop: 3,
                  gap: 6,
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    fontSize: 'var(--fs-xs)',
                    color: isActive ? '#fef08a' : unlocked ? '#86efac' : '#cbd5e1',
                    fontWeight: 800,
                  }}
                >
                  {isActive ? '● 脚下生效中' : unlocked ? '点此免费切换' : `解锁 ${formatExactCost(nextCost.gold)}金`}
                </span>
                {unlocked && !isMax && (
                  <button
                    type="button"
                    className={`df-btn ${canAffordNext ? 'df-btn-primary' : ''}`}
                    disabled={!canAffordNext}
                    onClick={(e) => {
                      e.stopPropagation();
                      engine.upgradeAura(aura.id);
                    }}
                    style={{ padding: '4px 9px' }}
                  >
                    升Lv.{lv + 1} · {formatExactCost(nextCost.gold)}金
                    {nextCost.wood > 0 ? `+${formatExactCost(nextCost.wood)}木` : ''}
                  </button>
                )}
                {!unlocked && (
                  <button
                    type="button"
                    className={`df-btn ${canAffordNext ? 'df-btn-primary' : ''}`}
                    disabled={!canAffordNext}
                    onClick={(e) => {
                      e.stopPropagation();
                      engine.selectOrUnlockAura(aura.id);
                    }}
                    style={{ padding: '4px 10px' }}
                  >
                    解锁
                  </button>
                )}
                {isMax && (
                  <span className="cost-pill maxed">已满级</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Warcraft 3 Style 2x2 Command Skill & Affix Grid */}
      <div className="section-label">
        <span>主角技能栏 & 赌词条强化</span>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: '#f1f5f9' }}>
          <input
            type="checkbox"
            checked={state.settings.autoEvolve}
            onChange={(e) => engine.setAutoEvolve(e.target.checked)}
            style={{ accentColor: '#fbbf24', width: 16, height: 16 }}
          />
          自动进化
        </label>
      </div>

      <div className="grid-2">
        <button
          type="button"
          className={`df-card clickable ${canEvolve ? 'affordable' : 'disabled'}`}
          onClick={() => engine.evolveThief()}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <GameIcon name="evolve" size="var(--icon-md)" />
              <span className="card-title" style={{ color: '#fef08a' }}>F · 潜能进化</span>
            </div>
            <span className="badge-mini" style={{ background: '#422006', color: '#fde047', border: '1px solid #eab308' }}>
              ×{derived.evoStealMult.toFixed(1)}
            </span>
          </div>
          {isMaxEvo ? (
            <span className="cost-pill maxed" style={{ width: 'fit-content', marginTop: 2 }}>已满 51 阶 · 万界财神魔尊</span>
          ) : (
            <>
              {nextAppearance && (
                <div
                  title={`下一阶形象特色：${nextAppearance.featureHint}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 'var(--fs-xs)',
                    color: nextAppearance.palette.nameColor,
                    fontWeight: 800,
                    lineHeight: 1.25,
                    marginTop: 1,
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: nextAppearance.palette.glowColor,
                      boxShadow: `0 0 6px ${nextAppearance.palette.glowColor}`,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    下一阶形象预览: {nextAppearance.formName} · {nextAppearance.featureHint.split(' · ')[0]}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 2 }}>
                <span className={`cost-pill ${state.wood >= nextEvo.wood ? 'wood' : 'insufficient'}`}>
                  {formatExactCost(nextEvo.wood)}木
                </span>
                <span className={`cost-pill ${state.gold >= nextEvo.gold ? '' : 'insufficient'}`}>
                  {formatExactCost(nextEvo.gold)}金
                </span>
              </div>
            </>
          )}
        </button>

        <button
          type="button"
          className={`df-card clickable ${thief.stompCooldown <= 0 ? 'affordable' : 'disabled'}`}
          onClick={() => engine.castStomp()}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <GameIcon name="stomp" size="var(--icon-md)" />
              <span className="card-title" style={{ color: '#fed7aa' }}>Z · 震地眩晕</span>
            </div>
            <span
              className="badge-mini"
              style={{
                background: thief.stompCooldown <= 0 ? '#14532d' : '#334155',
                color: thief.stompCooldown <= 0 ? '#86efac' : '#e2e8f0',
              }}
            >
              {thief.stompCooldown <= 0 ? '就绪' : formatTime(thief.stompCooldown)}
            </span>
          </div>
          <div className="card-desc">眩晕5秒 · 控住无敌金猪与BOSS</div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${agiCost !== null && state.gold >= agiCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.gambleAffix('agi')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <GameIcon name="ring_agi" size="var(--icon-md)" />
              <span className="card-title" style={{ color: '#fda4af' }}>敏捷强化</span>
            </div>
            <span className="badge-mini" style={{ background: '#4c0519', color: '#fecdd3' }}>
              Lv.{thief.agiGambleLevel}/2
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 'auto' }}>
            <span className="card-desc">抽打金/木/敏词条</span>
            <span className={`cost-pill ${agiCost === null ? 'maxed' : state.gold >= agiCost ? '' : 'insufficient'}`}>
              {agiCost === null ? '满级' : formatExactCost(agiCost)}
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`df-card clickable ${intCost !== null && state.gold >= intCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.gambleAffix('int')}
          style={{ textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <GameIcon name="ring_int" size="var(--icon-md)" />
              <span className="card-title" style={{ color: '#7dd3fc' }}>智慧强化</span>
            </div>
            <span className="badge-mini" style={{ background: '#0c4a6e', color: '#bae6fd' }}>
              Lv.{thief.intGambleLevel}/2
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 'auto' }}>
            <span className="card-desc">抽资源/秒金/智词条</span>
            <span className={`cost-pill ${intCost === null ? 'maxed' : state.gold >= intCost ? '' : 'insufficient'}`}>
              {intCost === null ? '满级' : formatExactCost(intCost)}
            </span>
          </div>
        </button>
      </div>

      {thief.affixes.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {thief.affixes.map((af) => (
            <span
              key={af.id}
              className="badge-mini"
              style={{
                background: af.source === 'agi' ? 'rgba(190,18,60,0.38)' : 'rgba(2,132,199,0.38)',
                border: `1.5px solid ${af.source === 'agi' ? '#fb7185' : '#38bdf8'}`,
                color: '#ffffff',
                padding: '4px 9px',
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
