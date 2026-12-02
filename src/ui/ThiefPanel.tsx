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
  const woodShort = (!isMaxEvo && state.wood < nextEvo.wood) || (isMaxEvo && state.wood < nextGodhood.wood);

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

  const ultCdPct =
    thief.stompCooldown > 0
      ? Math.max(0, Math.min(100, (1 - thief.stompCooldown / Math.max(1, heroDef.ultCd)) * 100))
      : 100;

  return (
    <div className="panel-stack bento-tight">
      {/* Top Strip: Compact Hero Identity + Core Stats + STR/AGI/INT Tri-Strip */}
      <div
        className="df-card bento-card-compact"
        style={{ borderColor: `${heroDef.borderColor}aa` }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <ThiefEvoPortrait
            heroId={heroId}
            evoLevel={thief.evoLevel}
            godhoodLevel={thief.godhoodLevel}
            equipMaskSkin={state.archiveHook.activeMaskSkin}
            size={56}
            fixedSize
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 'var(--fs-md)',
                    fontWeight: 900,
                    color: '#fef08a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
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
                  {heroDef.shortClass} · {isMaxEvo ? `神格${thief.godhoodLevel}重` : `${thief.evoLevel}/${THIEF_MAX_EVO}阶`} · {titleTier.title}
                </span>
              </div>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 900, color: '#fdba74', whiteSpace: 'nowrap' }}>
                战力 {formatNumber(derived.combatPower)}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '2px 10px',
                marginTop: 3,
                fontSize: 'var(--fs-xs)',
                color: '#e2e8f0',
                fontWeight: 700,
              }}
            >
              <span>⚔攻 <b style={{ color: '#ffffff' }}>{formatNumber(derived.totalAtk)}</b></span>
              <span>⚡速 <b style={{ color: '#fde047' }}>{derived.attacksPerSec.toFixed(2)}/s</b></span>
              <span>🎯多重 <b style={{ color: '#fda4af' }}>{derived.multishotTargets}</b></span>
              <span>📏程 <b style={{ color: '#6ee7b7' }}>{derived.attackRange}</b></span>
              <span style={{ color: '#fde047' }}>
                💰偷: 怪<b style={{ color: '#fff' }}>{formatNumber(derived.goldStealCreep)}</b>/矿<b style={{ color: '#fff' }}>{formatNumber(derived.goldStealMine)}</b>/猪<b style={{ color: '#fef08a' }}>{formatNumber(derived.goldStealPig)}</b>
              </span>
              {derived.woodPerHit > 0 && (
                <span style={{ color: '#4ade80' }}>
                  🌲窃木 <b>+{Math.round(derived.woodPerHit * (1 + derived.woodBonusPct))}/击</b>
                </span>
              )}
            </div>

            <div
              style={{
                marginTop: 2,
                fontSize: 'calc(11px * var(--ui-scale))',
                color: heroDef.accentColor,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={`${heroDef.passiveName}：${heroDef.passiveDesc}`}
            >
              <span>被动 {heroDef.passiveName}: </span>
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
                  黄金骸骨死骑 {thief.activeSkeletonCount}/6 · 唤灵 {thief.necroKillCounter}/5
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Ultra-Compact 3-Column STR / AGI / INT Bar */}
        <div className="grid-3-always" style={{ marginTop: 4, gap: 6 }}>
          <div className="tri-stat-chip" style={{ background: 'rgba(120, 53, 15, 0.34)', borderColor: 'rgba(251, 191, 36, 0.42)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 }}>
              <span style={{ color: '#fde047', fontWeight: 800, fontSize: 'var(--fs-xs)' }}>力量</span>
              <span style={{ color: '#fef08a', fontWeight: 900, fontSize: 'var(--fs-md)' }}>{formatNumber(derived.totalStr)}</span>
            </div>
            <div className="card-sub" style={{ fontSize: 'calc(10.5px * var(--ui-scale))' }}>
              +{formatRate(derived.secStrRate)}/s · +{formatRate(derived.killStrGain)}/杀
            </div>
          </div>

          <div className="tri-stat-chip" style={{ background: 'rgba(136, 19, 55, 0.34)', borderColor: 'rgba(251, 113, 133, 0.42)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 }}>
              <span style={{ color: '#fda4af', fontWeight: 800, fontSize: 'var(--fs-xs)' }}>敏捷</span>
              <span style={{ color: '#ffe4e6', fontWeight: 900, fontSize: 'var(--fs-md)' }}>{formatNumber(derived.totalAgi)}</span>
            </div>
            <div className="card-sub" style={{ fontSize: 'calc(10.5px * var(--ui-scale))' }}>
              波{formatNumber(derived.agiWaveDamage)} · 暴{Math.round(derived.physCritChance * 100)}%
            </div>
          </div>

          <div className="tri-stat-chip" style={{ background: 'rgba(12, 74, 110, 0.38)', borderColor: 'rgba(56, 189, 248, 0.42)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 }}>
              <span style={{ color: '#7dd3fc', fontWeight: 800, fontSize: 'var(--fs-xs)' }}>智力</span>
              <span style={{ color: '#e0f2fe', fontWeight: 900, fontSize: 'var(--fs-md)' }}>{formatNumber(derived.totalInt)}</span>
            </div>
            <div className="card-sub" style={{ fontSize: 'calc(10.5px * var(--ui-scale))' }}>
              波{formatNumber(derived.intWaveDamage)} · 暴{Math.round(derived.magicCritChance * 100)}%
            </div>
          </div>
        </div>

        {/* Collected Boss-Kill Synergy Badges (compact single row) */}
        {state.roguelike.bossPerks.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'calc(11px * var(--ui-scale))', color: '#fef08a', fontWeight: 800 }}>🎁神赐:</span>
            {state.roguelike.bossPerks.map((pid) => {
              const def = BOSS_PERK_POOL.find((p) => p.id === pid);
              if (!def) return null;
              return (
                <span
                  key={pid}
                  className="synergy-badge"
                  title={def.desc}
                  style={{
                    padding: '1px 6px',
                    fontSize: 'calc(10.5px * var(--ui-scale))',
                    borderColor: def.borderColor,
                    color: def.color,
                    background: `${def.borderColor}24`,
                  }}
                >
                  <span>{def.emoji}</span>
                  <span>{def.name}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Main 2-Column Split (Zero Scroll!): Left = Evo + Ult + Affix Gamble | Right = 2x2 Auras */}
      <div className="bento-split-thief">
        {/* LEFT COLUMN: [F] Evolution + [Z] Hero Ult + Agi/Int Gamble + Rolled Traits */}
        <div className="bento-col">
          <div className="section-label bento-label">
            <span>⚔ 进化 · 大招 · 赌词条</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#f1f5f9', fontSize: 'var(--fs-xs)' }}>
              <input
                type="checkbox"
                checked={state.settings.autoEvolve}
                onChange={(e) => engine.setAutoEvolve(e.target.checked)}
                style={{ accentColor: '#fbbf24', width: 14, height: 14 }}
              />
              自动进化
            </label>
          </div>

          {/* Big Prominent [F] Potential Evolution / Godhood Ascension Card */}
          <button
            type="button"
            className={`df-card clickable bento-card-compact ${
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <GameIcon name="evolve" size="var(--icon-sm)" />
                <span className="card-title" style={{ color: isMaxEvo ? '#f0abfc' : '#fef08a' }}>
                  {isMaxEvo ? `✨ 神格飞升 · 第${thief.godhoodLevel}重` : 'F · 潜能进化'}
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
                {isMaxEvo ? `终伤×${derived.godhoodDmgMult.toFixed(2)}` : `偷金×${derived.evoStealMult.toFixed(1)}`}
              </span>
            </div>

            {isMaxEvo ? (
              <div className="card-sub" style={{ color: '#e9d5ff' }}>
                每重终伤×1.18 · 偷金木+22% · 积分+8,000 (无上限)
              </div>
            ) : (
              nextAppearance && (
                <div
                  title={`下一阶形象特色：${nextAppearance.featureHint}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 'var(--fs-xs)',
                    color: nextAppearance.palette.nameColor,
                    fontWeight: 800,
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: nextAppearance.palette.glowColor,
                      boxShadow: `0 0 6px ${nextAppearance.palette.glowColor}`,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    下阶预览: {nextHeroFormName ?? nextAppearance.formName}
                  </span>
                </div>
              )
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
              <span
                className={`cost-pill bento-pill-sm ${
                  (isMaxEvo ? state.wood >= nextGodhood.wood : state.wood >= nextEvo.wood)
                    ? 'wood'
                    : 'insufficient'
                }`}
              >
                🌲 {formatExactCost(isMaxEvo ? nextGodhood.wood : nextEvo.wood)}木
              </span>
              <span
                className={`cost-pill bento-pill-sm ${
                  (isMaxEvo ? state.gold >= nextGodhood.gold : state.gold >= nextEvo.gold)
                    ? ''
                    : 'insufficient'
                }`}
              >
                💰 {formatExactCost(isMaxEvo ? nextGodhood.gold : nextEvo.gold)}金
              </span>
            </div>
          </button>

          {/* Compact 1-Line Wood Shortage Shortcut */}
          {woodShort && (
            <div className="wood-short-strip">
              <span>💡缺木:</span>
              <button
                type="button"
                className="wood-short-btn gold"
                onClick={() => {
                  if (!state.challenges.autoChallenge1) engine.toggleAutoChallenge(1);
                  onQuickJump?.('challenge');
                }}
              >
                挑战→自动1
              </button>
              <button
                type="button"
                className="wood-short-btn cyan"
                onClick={() => onQuickJump?.('tech', 'resource')}
              >
                科技→秒木
              </button>
            </div>
          )}

          {/* [Z] Hero Exclusive Ultimate with Live Cooldown Bar */}
          <button
            type="button"
            className={`df-card clickable bento-card-compact ${thief.stompCooldown <= 0 ? 'affordable' : 'disabled'}`}
            onClick={() => engine.castHeroUltimate()}
            style={{
              textAlign: 'left',
              borderColor: thief.stompCooldown <= 0 ? heroDef.borderColor : undefined,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                <span style={{ fontSize: 'var(--fs-md)' }}>{heroDef.ultIcon}</span>
                <span className="card-title" style={{ color: '#fef08a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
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
                {thief.stompCooldown <= 0 ? `就绪 ${heroDef.ultCd}s` : formatTime(thief.stompCooldown)}
              </span>
            </div>
            <div className="card-sub" style={{ color: '#e2e8f0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} title={heroDef.ultDesc}>
              {heroDef.ultDesc}
            </div>
            <div className="cd-mini-track">
              <div
                className="cd-mini-fill"
                style={{
                  width: `${ultCdPct}%`,
                  background: thief.stompCooldown <= 0 ? '#4ade80' : heroDef.accentColor,
                }}
              />
            </div>
          </button>

          {/* Side-by-Side Agi & Int Affix Gamble Cards */}
          <div className="grid-2" style={{ gap: 6 }}>
            <button
              type="button"
              className={`df-card clickable bento-card-compact ${agiCost !== null && state.gold >= agiCost ? 'affordable' : 'disabled'}`}
              onClick={() => engine.gambleAffix('agi')}
              style={{ textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <GameIcon name="ring_agi" size="var(--icon-sm)" />
                  <span className="card-title" style={{ color: '#fda4af', fontSize: 'var(--fs-sm)' }}>敏捷赌词条</span>
                </div>
                <span className="badge-mini" style={{ background: '#4c0519', color: '#fecdd3' }}>
                  {thief.agiGambleLevel}/2
                </span>
              </div>
              <div className="card-sub">打金/木/敏词条</div>
              <span className={`cost-pill bento-pill-sm ${agiCost === null ? 'maxed' : state.gold >= agiCost ? '' : 'insufficient'}`} style={{ width: 'fit-content', marginTop: 'auto' }}>
                {agiCost === null ? '满级' : formatExactCost(agiCost)}
              </span>
            </button>

            <button
              type="button"
              className={`df-card clickable bento-card-compact ${intCost !== null && state.gold >= intCost ? 'affordable' : 'disabled'}`}
              onClick={() => engine.gambleAffix('int')}
              style={{ textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <GameIcon name="ring_int" size="var(--icon-sm)" />
                  <span className="card-title" style={{ color: '#7dd3fc', fontSize: 'var(--fs-sm)' }}>智慧赌词条</span>
                </div>
                <span className="badge-mini" style={{ background: '#0c4a6e', color: '#bae6fd' }}>
                  {thief.intGambleLevel}/2
                </span>
              </div>
              <div className="card-sub">资源/秒金/智词条</div>
              <span className={`cost-pill bento-pill-sm ${intCost === null ? 'maxed' : state.gold >= intCost ? '' : 'insufficient'}`} style={{ width: 'fit-content', marginTop: 'auto' }}>
                {intCost === null ? '满级' : formatExactCost(intCost)}
              </span>
            </button>
          </div>

          {/* Rolled Traits Tags */}
          {thief.affixes.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {thief.affixes.map((af) => (
                <span
                  key={af.id}
                  className="badge-mini"
                  style={{
                    background: af.source === 'agi' ? 'rgba(190,18,60,0.38)' : 'rgba(2,132,199,0.38)',
                    border: `1px solid ${af.source === 'agi' ? '#fb7185' : '#38bdf8'}`,
                    color: '#ffffff',
                    padding: '2px 6px',
                  }}
                >
                  ★ {af.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: 2x2 Combat Auras Grid + Omni-Aura Header */}
        <div className="bento-col">
          <div className="section-label bento-label">
            <span style={{ color: '#fef08a' }}>✦ 四大实战光环</span>
            {derived.omniAuraActive ? (
              <span className="badge-mini" style={{ background: '#581c87', color: '#fef08a', border: '1px solid #facc15' }}>
                ☯ 四象合一 100%
              </span>
            ) : (
              <button
                type="button"
                className={`df-btn ${canAffordOmni ? 'df-btn-primary' : ''}`}
                disabled={!canAffordOmni}
                onClick={() => engine.unlockOmniAura()}
                style={{ padding: '2px 8px', borderRadius: 999, fontSize: 'calc(11px * var(--ui-scale))' }}
                title="抵达第41波或四大光环均达Lv.5后，消耗2000万金融合四大光环100%同时生效！"
              >
                ☯四象合一({formatExactCost(OMNI_AURA_UNLOCK_COST)})
              </button>
            )}
          </div>

          <div className="grid-2" style={{ gap: 6, flex: 1 }}>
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
                  className={`df-card bento-card-compact aura-card ${isActive ? 'aura-active' : ''} ${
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
                    boxShadow: isActive ? `0 0 12px ${aura.borderColor}44` : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span
                      className="card-title"
                      style={{
                        color: aura.color,
                        fontSize: 'var(--fs-sm)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {aura.emoji} {aura.shortName}
                    </span>
                    <span
                      className="badge-mini"
                      style={{
                        background: isActive ? aura.borderColor : isSecondary ? '#6b21a8' : unlocked ? '#1e293b' : '#334155',
                        color: isActive ? '#09080f' : isSecondary ? '#f5d0fe' : unlocked ? aura.color : '#e2e8f0',
                        fontSize: 'calc(10px * var(--ui-scale))',
                        padding: '1px 5px',
                        flexShrink: 0,
                      }}
                    >
                      {derived.omniAuraActive
                        ? `☯Lv.${Math.max(1, lv)}`
                        : isActive
                        ? `生效 Lv.${lv}`
                        : isSecondary
                        ? `副 Lv.${lv}`
                        : unlocked
                        ? `Lv.${lv}`
                        : '未解锁'}
                    </span>
                  </div>

                  <div className="card-sub" style={{ color: '#e2e8f0', lineHeight: 1.32 }}>
                    {aura.getDesc(lv)}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 'auto',
                      paddingTop: 3,
                      gap: 4,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 'calc(10.5px * var(--ui-scale))',
                        color: isActive ? '#fef08a' : unlocked ? '#86efac' : '#cbd5e1',
                        fontWeight: 800,
                      }}
                    >
                      {derived.omniAuraActive
                        ? '☯合一'
                        : isActive
                        ? '●生效'
                        : unlocked
                        ? '点切换'
                        : formatExactCost(nextCost.gold)}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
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
                            style={{ padding: '2px 5px', fontSize: 'calc(10.5px * var(--ui-scale))', borderColor: '#c084fc', color: '#e9d5ff' }}
                          >
                            副环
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
                          style={{ padding: '2px 6px', fontSize: 'calc(11px * var(--ui-scale))' }}
                        >
                          升·{formatExactCost(nextCost.gold)}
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
                          style={{ padding: '2px 7px', fontSize: 'calc(11px * var(--ui-scale))' }}
                        >
                          解锁
                        </button>
                      )}
                      {isMax && (
                        <span className="cost-pill bento-pill-sm maxed">满级</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
