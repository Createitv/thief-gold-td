import React, { useState } from 'react';
import { sfx } from '../audio/sfx';
import type { GameEngine } from '../core/engine';
import { haptics } from '../core/haptics';
import { metaStore, type GachaPullResult } from '../core/metaStore';
import {
  GACHA_ITEMS,
  GLORY_VALUES,
  PHANTOM_BEASTS,
  SIGN_IN_REWARDS,
  TRIAL_MUTATORS,
} from '../core/stage2Data';
import { GameIcon } from './GameIcon';

type ArchiveTab = 'gacha' | 'beasts' | 'quests' | 'codes';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const ArchiveModal: React.FC<Props> = ({ engine, onClose }) => {
  const [tab, setTab] = useState<ArchiveTab>('gacha');
  const [pullResults, setPullResults] = useState<GachaPullResult[]>([]);
  const [codeInput, setCodeInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [, setLocalTick] = useState(0);

  const meta = metaStore.data;
  const bonuses = metaStore.computeBonuses();
  const bpLv = metaStore.getBpLevel();
  const glorySteps = Math.floor(meta.gloryPoints / 100);

  const refresh = () => setLocalTick((t) => t + 1);

  const doPull = (pool: 'normal' | 'red', count: 1 | 10) => {
    sfx.unlock();
    const res = metaStore.pullGacha(pool, count);
    setStatusMsg(res.msg);
    if (res.ok) {
      setPullResults(res.results);
      const hasUr = res.results.some((r) => r.item.rarity === 'UR');
      const hasSsr = res.results.some((r) => r.item.rarity === 'SSR');
      if (hasUr) {
        sfx.playEvolution();
        haptics.impactHeavy();
        haptics.notifySuccess();
      } else if (hasSsr) {
        sfx.playPigSpawn();
        haptics.impactMedium();
      } else {
        sfx.playUpgrade();
        haptics.impactLight();
      }
      engine.syncArchiveBonuses();
    } else {
      sfx.playError();
    }
    refresh();
  };

  const handleRedeem = (codeToUse: string) => {
    sfx.unlock();
    const res = metaStore.redeemGiftCode(codeToUse);
    setStatusMsg(res.msg);
    if (res.ok) {
      setCodeInput('');
      engine.applyGiftResources(res.gold, res.wood);
      sfx.playEvolution();
      haptics.notifySuccess();
    } else {
      sfx.playError();
    }
    refresh();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 396, maxHeight: '88%', padding: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#fef08a' }}>
              📜 F4 局外存档 · 荣耀与通行证
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1' }}>
              荣耀积分 <b style={{ color: '#fde047' }}>{meta.gloryPoints}</b> (三维+{glorySteps * 2}% · 攻击+{glorySteps}%) · 普通券{' '}
              <b style={{ color: '#7dd3fc' }}>{meta.normalTickets}</b> · 红券{' '}
              <b style={{ color: '#fca5a5' }}>{meta.redTickets}</b>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 16, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* 4 Sub-tabs */}
        <div className="subtab-bar" style={{ marginBottom: 8 }}>
          {(
            [
              ['gacha', '十连抽卡'],
              ['beasts', '幻兽圣器'],
              ['quests', '任务通行证'],
              ['codes', '礼包存档'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`subtab-pill ${tab === k ? 'active' : ''}`}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div
            style={{
              background: 'rgba(133,77,14,0.35)',
              border: '1px solid rgba(250,204,21,0.55)',
              color: '#fef08a',
              borderRadius: 8,
              padding: '5px 8px',
              fontSize: 10.5,
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            {statusMsg}
          </div>
        )}

        {/* TAB 1: SSR / UR Gacha Hall + Collection + Glory */}
        {tab === 'gacha' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="grid-2">
              <div className="df-card" style={{ borderColor: '#38bdf8' }}>
                <div style={{ fontSize: 11.5, fontWeight: 900, color: '#7dd3fc' }}>普通宝库 (10连必SSR)</div>
                <div style={{ fontSize: 9.5, color: '#cbd5e1' }}>
                  持有普通券: <b>{meta.normalTickets}</b> · 保底 {meta.normalPityCounter}/10
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                  <button
                    type="button"
                    className="df-btn df-btn-frost"
                    style={{ flex: 1, fontSize: 10, padding: '4px 4px' }}
                    onClick={() => doPull('normal', 1)}
                  >
                    单抽×1
                  </button>
                  <button
                    type="button"
                    className="df-btn df-btn-primary"
                    style={{ flex: 1, fontSize: 10, padding: '4px 4px' }}
                    onClick={() => doPull('normal', 10)}
                  >
                    十连×10
                  </button>
                </div>
              </div>

              <div className="df-card" style={{ borderColor: '#f87171', background: 'linear-gradient(180deg, rgba(127,29,29,0.45), #16101c)' }}>
                <div style={{ fontSize: 11.5, fontWeight: 900, color: '#fca5a5' }}>红券UR池 (首十连必UR!)</div>
                <div style={{ fontSize: 9.5, color: '#fecaca' }}>
                  持有红券: <b>{meta.redTickets}</b> · 碎片 {meta.redShards}/3
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                  <button
                    type="button"
                    className="df-btn"
                    style={{ flex: 1, fontSize: 10, padding: '4px 4px', borderColor: '#f87171' }}
                    onClick={() => doPull('red', 1)}
                  >
                    红单抽×1
                  </button>
                  <button
                    type="button"
                    className="df-btn df-btn-primary"
                    style={{ flex: 1, fontSize: 10, padding: '4px 4px', borderColor: '#fca5a5' }}
                    onClick={() => doPull('red', 10)}
                  >
                    红十连×10
                  </button>
                </div>
              </div>
            </div>

            {pullResults.length > 0 && (
              <div className="df-card" style={{ borderColor: '#facc15', padding: 6 }}>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fef08a', marginBottom: 4 }}>
                  ✨ 本次抽卡结果（重复自动折算荣耀积分）
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 4 }}>
                  {pullResults.map((r, i) => {
                    const gv = GLORY_VALUES[r.item.rarity];
                    return (
                      <div
                        key={i}
                        style={{
                          background: gv.bg,
                          border: `1px solid ${gv.color}`,
                          borderRadius: 6,
                          padding: '3px 2px',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ fontSize: 8.5, fontWeight: 900, color: gv.color }}>{r.item.rarity}</div>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.item.name}
                        </div>
                        <div style={{ fontSize: 8, color: r.isNew ? '#4ade80' : '#fde047' }}>
                          {r.isNew ? 'NEW' : '重复'}+{r.gloryAdded}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="section-label">
              <span>藏品图鉴 ({Object.keys(meta.collection).length}/{GACHA_ITEMS.length})</span>
              <span style={{ color: '#fde047' }}>每100荣耀 = +2%三维 & +1%攻击</span>
            </div>
            <div className="grid-2">
              {GACHA_ITEMS.map((item) => {
                const owned = meta.collection[item.id] ?? 0;
                const gv = GLORY_VALUES[item.rarity];
                return (
                  <div
                    key={item.id}
                    className="df-card"
                    style={{
                      opacity: owned > 0 ? 1 : 0.45,
                      borderColor: owned > 0 ? gv.color : 'rgba(148,163,184,0.16)',
                      background: owned > 0 ? gv.bg : undefined,
                      padding: '5px 6px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <GameIcon name={item.iconKey} size={18} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: gv.color }}>
                            [{item.rarity}] {item.name}
                          </span>
                          <span style={{ fontSize: 9, color: '#cbd5e1' }}>
                            {owned > 0 ? `×${owned}` : '未获'}
                          </span>
                        </div>
                        <div style={{ fontSize: 9, color: '#e2e8f0' }}>{item.bonusText}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Phantom Beasts (8/day Cap) & 6 Sacred Relics & Endless */}
        {tab === 'beasts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div className="df-card" style={{ borderColor: 'rgba(250,204,21,0.4)', padding: '6px 8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800 }}>
                <span style={{ color: '#fef08a' }}>
                  首通记录: {meta.firstClears.length > 0 ? meta.firstClears.map((n) => `N${n}`).join(', ') : '暂无'}
                </span>
                <span style={{ color: '#c084fc' }}>无尽最高: {meta.endlessBestFloor}/100层</span>
              </div>
              <div style={{ fontSize: 9.5, color: '#cbd5e1', marginTop: 2 }}>
                总存档增益: 基础攻+{bonuses.bonusBaseAtk} · 秒攻+{bonuses.bonusAtkPerSec.toFixed(1)} · 偷金+{Math.round(bonuses.bonusGoldPct * 100)}% · 普攻偷金+{bonuses.bonusFixedGoldSteal}
              </div>
            </div>

            <div className="section-label">
              <span>幻兽 BOSS 永久存档（第40波通关后进中央广场挑战 · 每日上限8次）</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {PHANTOM_BEASTS.map((b) => {
                const rec = meta.beasts[b.id];
                return (
                  <div key={b.id} className="df-card" style={{ padding: '6px 8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11.5, fontWeight: 800, color: '#7dd3fc' }}>
                        {b.name} <span style={{ fontSize: 9.5, color: '#94a3b8' }}>(推荐N{b.unlockN}+)</span>
                      </span>
                      <span className="badge-mini" style={{ background: '#0c4a6e', color: '#bae6fd' }}>
                        今日 {rec.todayKills}/{b.dailyCap} · 累计 {rec.totalKills}
                      </span>
                    </div>
                    <div style={{ fontSize: 9.5, color: '#fde047' }}>{b.bonusDesc}</div>
                  </div>
                );
              })}
            </div>

            <div className="section-label">
              <span>6 大圣器存档（勾选对应【试炼1~6】通关永久点亮）</span>
            </div>
            <div className="grid-2">
              {TRIAL_MUTATORS.map((t) => {
                const unlocked = meta.relics[t.id];
                return (
                  <div
                    key={t.id}
                    className="df-card"
                    style={{
                      opacity: unlocked ? 1 : 0.45,
                      borderColor: unlocked ? '#facc15' : 'rgba(148,163,184,0.18)',
                      padding: '5px 7px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: unlocked ? '#fef08a' : '#94a3b8' }}>
                        {unlocked ? '✦ ' : '🔒 '}
                        {t.relicName}
                      </span>
                      <span style={{ fontSize: 9, color: '#cbd5e1' }}>试炼{t.num}</span>
                    </div>
                    <div style={{ fontSize: 9.5, color: '#4ade80' }}>{t.relicBonus}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Daily / Weekly Quests, 6-Day Sign-In, S1 Battle Pass Lv.1~30 */}
        {tab === 'quests' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {/* 6-Day Sign-In */}
            <div className="section-label" style={{ marginTop: 0 }}>
              <span>6日迎新签到 (共送 40普通券 + 5红券)</span>
              <button
                type="button"
                className="df-btn df-btn-primary"
                style={{ fontSize: 10, padding: '2px 8px' }}
                onClick={() => {
                  const res = metaStore.claimSignIn();
                  setStatusMsg(res.msg);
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
                      padding: '4px 2px',
                      alignItems: 'center',
                      borderColor: claimed ? '#4ade80' : 'rgba(250,204,21,0.35)',
                      opacity: claimed ? 0.65 : 1,
                    }}
                  >
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#fde047' }}>第{sr.day}天</span>
                    <span style={{ fontSize: 8.5, color: '#7dd3fc' }}>普×{sr.normalTickets}</span>
                    {sr.redTickets > 0 && <span style={{ fontSize: 8.5, color: '#fca5a5' }}>红×{sr.redTickets}</span>}
                    <span style={{ fontSize: 8, color: claimed ? '#4ade80' : '#94a3b8' }}>
                      {claimed ? '已领' : '待领'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Daily Quests */}
            <div className="section-label">
              <span>每日任务（零点刷新 · 保底白嫖10连）</span>
            </div>
            {(
              [
                ['login', '每日登录签到', '普通券×2', true, meta.daily.loginClaimed],
                ['game1', `完成任意对局 (${meta.daily.gamesCompleted}/1)`, '普通券×3 + 50荣耀', meta.daily.gamesCompleted >= 1, meta.daily.game1Claimed],
                ['game3', `完成任意对局 (${meta.daily.gamesCompleted}/3)`, '普通券×3 + 50荣耀', meta.daily.gamesCompleted >= 3, meta.daily.game3Claimed],
                ['pigs', `累计召唤金猪 (${meta.daily.pigsSummoned}/5)`, '普通券×2', meta.daily.pigsSummoned >= 5, meta.daily.pigsClaimed],
                ['beasts', `击败幻兽BOSS (${meta.daily.beastsDefeated}/3)`, '普通券×3 + 红券碎片×1', meta.daily.beastsDefeated >= 3, meta.daily.beastsClaimed],
              ] as const
            ).map(([id, title, reward, ready, claimed]) => (
              <div
                key={id}
                className="df-card"
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px' }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800 }}>{title}</div>
                  <div style={{ fontSize: 9.5, color: '#fde047' }}>{reward}</div>
                </div>
                <button
                  type="button"
                  className={`df-btn ${ready && !claimed ? 'df-btn-primary' : ''}`}
                  disabled={!ready || claimed}
                  style={{ fontSize: 10, padding: '4px 8px' }}
                  onClick={() => {
                    const res = metaStore.claimDaily(id);
                    setStatusMsg(res.msg);
                    if (res.ok) sfx.playUpgrade();
                    refresh();
                  }}
                >
                  {claimed ? '已领' : ready ? '领取' : '进行中'}
                </button>
              </div>
            ))}

            {/* Weekly Quests */}
            <div className="section-label">
              <span>每周任务（核心产出红色UR抽奖券）</span>
            </div>
            {(
              [
                ['clear10', `本周累计通关 (${meta.weekly.clears}/10)`, '红券×2 + 普通券×10', meta.weekly.clears >= 10, meta.weekly.clear10Claimed],
                ['trial3', `本周试炼通关 (${meta.weekly.trialClears}/3)`, '红券×3 + 300荣耀', meta.weekly.trialClears >= 3, meta.weekly.trial3Claimed],
              ] as const
            ).map(([id, title, reward, ready, claimed]) => (
              <div
                key={id}
                className="df-card"
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px' }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800 }}>{title}</div>
                  <div style={{ fontSize: 9.5, color: '#fca5a5' }}>{reward}</div>
                </div>
                <button
                  type="button"
                  className={`df-btn ${ready && !claimed ? 'df-btn-primary' : ''}`}
                  disabled={!ready || claimed}
                  style={{ fontSize: 10, padding: '4px 8px' }}
                  onClick={() => {
                    const res = metaStore.claimWeekly(id);
                    setStatusMsg(res.msg);
                    if (res.ok) sfx.playEvolution();
                    refresh();
                  }}
                >
                  {claimed ? '已领' : ready ? '领取' : '进行中'}
                </button>
              </div>
            ))}

            {/* S1 Battle Pass Lv.1~30 */}
            <div className="section-label">
              <span>S1 赛季通行证 (Lv.{bpLv}/30 · XP {meta.bpXp % 100}/100)</span>
              <span style={{ color: '#4ade80' }}>Lv.10普攻得木+1 · Lv.15假面</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 4 }}>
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
                      setStatusMsg(res.msg);
                      if (res.ok) {
                        sfx.playEvolution();
                        engine.syncArchiveBonuses();
                      }
                      refresh();
                    }}
                    style={{
                      padding: '3px 2px',
                      alignItems: 'center',
                      opacity: claimed ? 0.45 : reached ? 1 : 0.4,
                      borderColor:
                        lv === 10 || lv === 15 || lv === 30 ? '#facc15' : undefined,
                    }}
                  >
                    <span style={{ fontSize: 8.5, fontWeight: 800, color: '#fef08a' }}>Lv.{lv}</span>
                    <span style={{ fontSize: 8, color: lv % 5 === 0 ? '#fca5a5' : '#7dd3fc' }}>{milestone}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: Gift Codes, Skins/Auras & Save Management */}
        {tab === 'codes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="section-label" style={{ marginTop: 0 }}>
              <span>官方福利礼包码</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="输入礼包码 (如 xttj888)"
                style={{
                  flex: 1,
                  background: '#0d0b16',
                  border: '1px solid rgba(251,191,36,0.45)',
                  borderRadius: 8,
                  padding: '6px 8px',
                  color: '#fef08a',
                  fontSize: 12,
                }}
              />
              <button
                type="button"
                className="df-btn df-btn-primary"
                onClick={() => handleRedeem(codeInput)}
              >
                兑换
              </button>
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(['xttj666', 'xttj888', 'xttjtd'] as const).map((c) => {
                const used = meta.redeemedCodes.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    className={`df-btn ${!used ? 'df-btn-frost' : ''}`}
                    disabled={used}
                    style={{ fontSize: 10, padding: '3px 8px' }}
                    onClick={() => handleRedeem(c)}
                  >
                    {c} {c === 'xttj888' ? '(冰蓝星阵)' : ''} {used ? '✓已领' : '一键兑换'}
                  </button>
                );
              })}
            </div>

            <div className="section-label">
              <span>外观皮肤与脚底光环</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label className="df-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#7dd3fc' }}>
                  ❄ 冰蓝星阵脚底光环 {meta.unlockedIceAura ? '(已解锁)' : '(兑换 xttj888 解锁)'}
                </span>
                <input
                  type="checkbox"
                  disabled={!meta.unlockedIceAura}
                  checked={meta.equipIceAura}
                  onChange={() => {
                    metaStore.toggleCosmetic('iceAura');
                    engine.syncArchiveBonuses();
                    refresh();
                  }}
                  style={{ accentColor: '#38bdf8' }}
                />
              </label>

              <label className="df-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#fde047' }}>
                  🎭 暗金羽冠假面皮肤 {bpLv >= 15 ? '(已解锁)' : `(通行证Lv.15解锁 · 当前Lv.${bpLv})`}
                </span>
                <input
                  type="checkbox"
                  disabled={bpLv < 15 && !meta.bpClaimedLevels.includes(15)}
                  checked={meta.equipMaskSkin}
                  onChange={() => {
                    metaStore.toggleCosmetic('maskSkin');
                    engine.syncArchiveBonuses();
                    refresh();
                  }}
                  style={{ accentColor: '#fbbf24' }}
                />
              </label>

              <label className="df-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#facc15' }}>
                  ✦ S1 绝版暗金光环 {bpLv >= 30 ? '(已解锁)' : `(通行证Lv.30解锁)`}
                </span>
                <input
                  type="checkbox"
                  disabled={bpLv < 30 && !meta.bpClaimedLevels.includes(30)}
                  checked={meta.equipBpAura}
                  onChange={() => {
                    metaStore.toggleCosmetic('bpAura');
                    engine.syncArchiveBonuses();
                    refresh();
                  }}
                  style={{ accentColor: '#fbbf24' }}
                />
              </label>
            </div>

            <div className="section-label">
              <span>本地永久存档管理 (thief_gold_td_meta_v1)</span>
            </div>
            <div className="grid-3">
              <button
                type="button"
                className="df-btn df-btn-frost"
                style={{ fontSize: 10, padding: '6px 4px' }}
                onClick={() => {
                  setJsonText(metaStore.exportJson());
                  setShowJson(true);
                  setStatusMsg('已生成存档JSON，可全选复制备份');
                }}
              >
                导出 JSON
              </button>
              <button
                type="button"
                className="df-btn"
                style={{ fontSize: 10, padding: '6px 4px' }}
                onClick={() => {
                  setShowJson((v) => !v);
                }}
              >
                导入 JSON
              </button>
              <button
                type="button"
                className="df-btn"
                style={{ fontSize: 10, padding: '6px 4px', borderColor: '#f87171', color: '#fecaca' }}
                onClick={() => {
                  metaStore.resetSave();
                  engine.syncArchiveBonuses();
                  setStatusMsg('已重置本地F4存档');
                  refresh();
                }}
              >
                重置存档
              </button>
            </div>

            {showJson && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <textarea
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  rows={5}
                  placeholder="粘贴导出的JSON存档数据..."
                  style={{
                    width: '100%',
                    background: '#09080f',
                    border: '1px solid rgba(148,163,184,0.35)',
                    borderRadius: 8,
                    color: '#cbd5e1',
                    fontSize: 10,
                    padding: 6,
                    fontFamily: 'monospace',
                  }}
                />
                <button
                  type="button"
                  className="df-btn df-btn-primary"
                  style={{ fontSize: 11 }}
                  onClick={() => {
                    const res = metaStore.importJson(jsonText);
                    setStatusMsg(res.msg);
                    if (res.ok) engine.syncArchiveBonuses();
                    refresh();
                  }}
                >
                  确认导入并覆盖存档
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
