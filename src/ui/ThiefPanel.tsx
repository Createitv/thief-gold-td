import React from 'react';
import {
  COMBAT_AURAS,
  GAMBLE_COSTS,
  MAX_AURA_LV,
  OMNI_AURA_UNLOCK_COST,
  THIEF_MAX_EVO,
  getEvoTitle,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { getEvoAppearance } from '../core/evoAppearance';
import { formatExactCost, formatNumber, formatRate, formatTime } from '../core/format';
import { getAuraUpgradeCost, getEvoCost, getGodhoodCost } from '../core/formulas';
import { getHeroDef, getHeroFormName } from '../core/heroCatalog';
import { BOSS_PERK_POOL } from '../core/stage2Data';
import type { BottomTab } from '../core/types';
import { GameIcon } from './GameIcon';
import type { TechSubTab } from './TechHubPanel';
import { ThiefEvoPortrait } from './ThiefEvoPortrait';

interface Props {
  engine: GameEngine;
  onQuickJump?: (tab: BottomTab, techSub?: TechSubTab) => void;
}

export const ThiefPanel: React.FC<Props> = ({ engine, onQuickJump }) => {
  const { state, derived } = engine;
  const { thief, heroId } = state;
  const heroDef = getHeroDef(heroId);
  const titleTier = getEvoTitle(thief.evoLevel);
  const appearance = getEvoAppearance(thief.evoLevel);
  const heroFormName = getHeroFormName(heroId, thief.evoLevel);
  const isMaxEvo = thief.evoLevel >= THIEF_MAX_EVO;
  const nextAppearance = !isMaxEvo ? getEvoAppearance(thief.evoLevel + 1) : null;
  const nextHeroFormName = !isMaxEvo ? getHeroFormName(heroId, thief.evoLevel + 1) : null;
  const nextEvo = getEvoCost(thief.evoLevel + 1);
  const nextGodhood = getGodhoodCost(thief.godhoodLevel + 1);
  const canEvolve = !isMaxEvo && state.wood >= nextEvo.wood && state.gold >= nextEvo.gold;
  const canAscendGodhood = isMaxEvo && state.wood >= nextGodhood.wood && state.gold >= nextGodhood.gold;
  const canUnlockOmni = engine.canUnlockOmniAura();
  const canAffordOmni = canUnlockOmni && state.gold >= OMNI_AURA_UNLOCK_COST;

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
      <div className="df-card" style={{ borderColor: `${heroDef.borderColor}aa` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ThiefEvoPortrait
            heroId={heroId}
            evoLevel={thief.evoLevel}
            godhoodLevel={thief.godhoodLevel}
            equipMaskSkin={state.archiveHook.activeMaskSkin}
            size={68}
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: '#fef08a' }}>
                  {heroDef.emoji} {heroFormName}
                </span>
                <span
                  className="badge-mini"
                  style={{
                    background: `${appearance.palette.armorDark}cc`,
                    color: heroDef.accentColor,
                    border: `1px solid ${heroDef.borderColor}`,
                  }}
                >
                  {heroDef.shortClass} · {thief.evoLevel}/{THIEF_MAX_EVO}阶 · {titleTier.title}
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

            {/* Active Hero Class Passive Live Telemetry Strip */}
            <div
              style={{
                marginTop: 4,
                fontSize: 'var(--fs-xs)',
                color: heroDef.accentColor,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>被动 {heroDef.passiveName}:</span>
              {heroId === 'rogue' && (
                <span style={{ color: '#e9d5ff' }}>
                  母钱轮充能 {thief.basicAttackCounter % 5}/5 (6目标150%雷链偷金)
                </span>
              )}
              {heroId === 'gambler' && (
                <span style={{ color: '#fef08a' }}>
                  手牌 {thief.gamblerHand.length}/5
                  {thief.gamblerHand.length > 0
                    ? ` [${thief.gamblerHand.map((s) => (s === 'gold' ? '★金' : s === 'blue' ? '♠蓝' : '♦红')).join('')}]`
                    : ''}{' '}
                  · 777中奖 {thief.gamblerJackpots}次
                </span>
              )}
              {heroId === 'berserker' && (
                <span style={{ color: '#fdba74' }}>
                  {thief.berserkerFrenzyActive ? '🔥狂猎燃火(+35%力/溅射)' : '常驻115px熔火溅射'} · 裂地 {thief.basicAttackCounter % 10}/10
                </span>
              )}
              {heroId === 'necromancer' && (
                <span style={{ color: '#6ee7b7' }}>
                  黄金骸骨死骑 {thief.activeSkeletonCount}/6 · 唤灵计数 {thief.necroKillCounter}/5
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

      {/* 4 Always-Visible Combat Auras: Instant Free Switch + Upgrade + ☯ 四象光环合一 */}
      <div className="section-label">
        <span style={{ color: '#fef08a' }}>✦ 主角光环 · 常驻切换与升级</span>
        {derived.omniAuraActive ? (
          <span className="badge-mini" style={{ background: '#581c87', color: '#fef08a', border: '1px solid #facc15' }}>
            ☯ 四象合一神域 · 全光环100%生效
          </span>
        ) : (
          <button
            type="button"
            className={`df-btn ${canAffordOmni ? 'df-btn-primary' : ''}`}
            disabled={!canAffordOmni}
            onClick={() => engine.unlockOmniAura()}
            style={{ padding: '3px 10px', borderRadius: 999, fontSize: 'var(--fs-xs)' }}
            title="抵达第41波或四大光环均达Lv.5后，消耗2000万金融合四大光环100%同时生效！"
          >
            ☯ 四象光环合一 ({formatExactCost(OMNI_AURA_UNLOCK_COST)}金)
          </button>
        )}
      </div>

      <div className="grid-2">
        {COMBAT_AURAS.map((aura) => {
          const lv = thief.auras.levels[aura.id];
          const unlocked = lv >= 1 || derived.omniAuraActive;
          const isActive = derived.omniAuraActive || (thief.auras.active === aura.id && unlocked);
          const isSecondary = !derived.omniAuraActive && derived.secondaryAura === aura.id;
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
                  : isSecondary
                  ? '#c084fc'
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
                    background: isActive ? aura.borderColor : isSecondary ? '#6b21a8' : unlocked ? '#1e293b' : '#334155',
                    color: isActive ? '#09080f' : isSecondary ? '#f5d0fe' : unlocked ? aura.color : '#e2e8f0',
                  }}
                >
                  {derived.omniAuraActive
                    ? `☯合一 Lv.${Math.max(1, lv)}`
                    : isActive
                    ? `生效 Lv.${lv}`
                    : isSecondary
                    ? `副环 Lv.${lv}`
                    : unlocked
                    ? `Lv.${lv}`
                    : '未解锁'}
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
                  {derived.omniAuraActive
                    ? '☯ 四象合一 100%'
                    : isActive
                    ? '● 脚下生效中'
                    : unlocked
                    ? '点此免费切换'
                    : `解锁 ${formatExactCost(nextCost.gold)}金`}
                </span>
                {!derived.omniAuraActive &&
                  state.archiveHook.twinAuraEff > 0 &&
                  unlocked &&
                  !isActive &&
                  !isSecondary && (
                    <button
                      type="button"
                      className="df-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        engine.setSecondaryAura(aura.id);
                      }}
                      style={{ padding: '3px 7px', fontSize: 'var(--fs-xs)', borderColor: '#c084fc', color: '#e9d5ff' }}
                    >
                      设副环
                    </button>
                  )}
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
          className={`df-card clickable ${
            isMaxEvo ? (canAscendGodhood ? 'affordable' : 'disabled') : canEvolve ? 'affordable' : 'disabled'
          }`}
          onClick={() => (isMaxEvo ? engine.ascendGodhood() : engine.evolveThief())}
          style={{
            textAlign: 'left',
            borderColor: isMaxEvo ? '#c084fc' : undefined,
            background: isMaxEvo
              ? 'linear-gradient(145deg, rgba(107,33,168,0.45), rgba(20,14,34,0.96))'
              : undefined,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <GameIcon name="evolve" size="var(--icon-md)" />
              <span className="card-title" style={{ color: isMaxEvo ? '#f0abfc' : '#fef08a' }}>
                {isMaxEvo ? `✨ 神格飞升 · 第 ${thief.godhoodLevel} 重` : 'F · 潜能进化'}
              </span>
            </div>
            <span
              className="badge-mini"
              style={{
                background: isMaxEvo ? '#581c87' : '#422006',
                color: isMaxEvo ? '#f5d0fe' : '#fde047',
                border: `1px solid ${isMaxEvo ? '#c084fc' : '#eab308'}`,
              }}
            >
              {isMaxEvo ? `终伤×${derived.godhoodDmgMult.toFixed(2)}` : `×${derived.evoStealMult.toFixed(1)}`}
            </span>
          </div>
          {isMaxEvo ? (
            <>
              <div className="card-desc" style={{ color: '#e9d5ff' }}>
                每重终伤 ×1.18 · 偷金木 +22% · 积分 +8,000 (无上限!)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 2 }}>
                <span className={`cost-pill ${state.wood >= nextGodhood.wood ? 'wood' : 'insufficient'}`}>
                  {formatExactCost(nextGodhood.wood)}木
                </span>
                <span className={`cost-pill ${state.gold >= nextGodhood.gold ? '' : 'insufficient'}`}>
                  {formatExactCost(nextGodhood.gold)}金
                </span>
              </div>
            </>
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
                    下一阶形象预览: {nextHeroFormName ?? nextAppearance.formName}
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
          onClick={() => engine.castHeroUltimate()}
          style={{
            textAlign: 'left',
            borderColor: thief.stompCooldown <= 0 ? heroDef.borderColor : undefined,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ fontSize: 'var(--fs-lg)' }}>{heroDef.ultIcon}</span>
              <span className="card-title" style={{ color: '#fef08a' }}>
                Z · {heroDef.ultName}
              </span>
            </div>
            <span
              className="badge-mini"
              style={{
                background: thief.stompCooldown <= 0 ? '#14532d' : '#334155',
                color: thief.stompCooldown <= 0 ? '#86efac' : '#e2e8f0',
              }}
            >
              {thief.stompCooldown <= 0 ? `就绪 (${heroDef.ultCd}s)` : formatTime(thief.stompCooldown)}
            </span>
          </div>
          <div className="card-desc">{heroDef.ultDesc}</div>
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

      {/* Clickable 1-line Wood Shortage Accelerator Hint right under [F] Evolution when Wood is insufficient */}
      {((!isMaxEvo && state.wood < nextEvo.wood) || (isMaxEvo && state.wood < nextGodhood.wood)) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '4px 6px',
            padding: '6px 10px',
            borderRadius: 8,
            background: 'rgba(20, 83, 45, 0.32)',
            border: '1px solid rgba(74, 222, 128, 0.5)',
            fontSize: 'var(--fs-xs)',
            color: '#d1fae5',
            fontWeight: 700,
          }}
        >
          <span>💡 缺木头？点</span>
          <button
            type="button"
            onClick={() => {
              if (!state.challenges.autoChallenge1) engine.toggleAutoChallenge(1);
              onQuickJump?.('challenge');
            }}
            style={{
              background: 'rgba(133, 77, 14, 0.65)',
              border: '1px solid #facc15',
              borderRadius: 5,
              color: '#fef08a',
              fontWeight: 800,
              fontSize: 'var(--fs-xs)',
              padding: '1px 6px',
              cursor: 'pointer',
            }}
          >
            【挑战→开启自动挑战1】
          </button>
          <span>或</span>
          <button
            type="button"
            onClick={() => onQuickJump?.('tech', 'resource')}
            style={{
              background: 'rgba(12, 74, 110, 0.65)',
              border: '1px solid #38bdf8',
              borderRadius: 5,
              color: '#bae6fd',
              fontWeight: 800,
              fontSize: 'var(--fs-xs)',
              padding: '1px 6px',
              cursor: 'pointer',
            }}
          >
            【科技→每秒木材】
          </button>
          <span>可提速 3~5 倍！</span>
        </div>
      )}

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
