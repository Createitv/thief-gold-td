import React from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatRate } from '../core/format';
import {
  EQUIP_BUY_Y_COST,
  EQUIP_DEFS,
  EQUIP_DEVOUR_MAX,
  EQUIP_REFORGE_COST,
  EQUIP_SAINT_COST,
  EQUIP_TIERS,
  getEquipStarForgeCost,
  getEquipStats,
} from '../core/stage2Data';
import type { EquipmentInstance } from '../core/types';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

function summarizeEquipStats(item: EquipmentInstance): string {
  const st = getEquipStats(item.kind, item.tierIndex, item.starLevel ?? 0);
  const parts: string[] = [];
  if (st.flatAtk > 0) parts.push(`攻+${formatNumber(st.flatAtk)}`);
  if (st.flatStr > 0) parts.push(`力+${formatNumber(st.flatStr)}`);
  if (st.flatAgi > 0) parts.push(`敏+${formatNumber(st.flatAgi)}`);
  if (st.flatInt > 0) parts.push(`智+${formatNumber(st.flatInt)}`);
  if (st.strPct > 0) parts.push(`力+${Math.round(st.strPct * 100)}%`);
  if (st.agiPct > 0) parts.push(`敏+${Math.round(st.agiPct * 100)}%`);
  if (st.secWood > 0) parts.push(`秒木+${formatRate(st.secWood)}`);
  if (st.woodPerHit > 0) parts.push(`打木+${formatRate(st.woodPerHit)}`);
  if (st.secAgi > 0) parts.push(`秒敏+${formatRate(st.secAgi)}`);
  if (st.basicAtkDmgPct > 0) parts.push(`普攻伤+${Math.round(st.basicAtkDmgPct * 100)}%`);
  if (st.physDmgPct > 0) parts.push(`物伤+${Math.round(st.physDmgPct * 100)}%`);
  if (st.physCritDmgPct > 0) parts.push(`物暴伤+${Math.round(st.physCritDmgPct * 100)}%`);
  if (st.magicDmgPct > 0) parts.push(`法伤+${Math.round(st.magicDmgPct * 100)}%`);
  if (st.magicCritDmgPct > 0) parts.push(`法暴伤+${Math.round(st.magicCritDmgPct * 100)}%`);
  return parts.join(' · ');
}

export const EquipmentPanel: React.FC<Props> = ({ engine }) => {
  const { state, derived } = engine;
  const eq = state.equipment;
  const yUnlocked = engine.isYBoxUnlocked();
  const nCost = engine.getEquipBoxCost('N');
  const rCost = engine.getEquipBoxCost('R');
  const luckyCritPct = Math.round(derived.luckyBoxCritChance * 100);
  const hasBetterInBag = engine.hasBetterEquipInBag();
  const sel = eq.selectedItem;
  const selectedInst = engine.getSelectedEquip();
  const selectedDef = selectedInst ? EQUIP_DEFS.find((d) => d.kind === selectedInst.kind) : null;
  const selectedTier = selectedInst ? EQUIP_TIERS[selectedInst.tierIndex] : null;

  const hasZPlus =
    (selectedInst && selectedInst.tierIndex === 9) ||
    eq.equipped.some((x) => x?.tierIndex === 9) ||
    eq.bag.some((x) => x?.tierIndex === 9);

  const renderSlot = (
    item: EquipmentInstance | null,
    zone: 'equipped' | 'reserve' | 'bag',
    index: number,
    compact = false
  ) => {
    const isSel = sel?.zone === zone && sel.index === index;
    const def = item ? EQUIP_DEFS.find((d) => d.kind === item.kind) : null;
    const tier = item ? EQUIP_TIERS[item.tierIndex] : null;

    return (
      <button
        key={`${zone}_${index}`}
        type="button"
        className={`equip-slot ${isSel ? 'selected' : ''} ${compact ? 'compact' : ''}`}
        onClick={() => engine.selectEquip(zone, index)}
        style={{
          borderColor: isSel ? '#ffffff' : tier ? tier.border : 'rgba(148,163,184,0.3)',
          background: tier ? tier.bg : zone === 'bag' ? 'rgba(202,138,4,0.14)' : 'rgba(18,15,30,0.86)',
          boxShadow: isSel ? '0 0 0 2.5px #fde047, 0 0 12px rgba(253,224,71,0.6)' : tier ? tier.glow : 'none',
        }}
        title={item && def && tier ? `[${tier.code}] ${def.name} · ${summarizeEquipStats(item)}` : '空槽'}
      >
        {item && def && tier ? (
          <>
            <span
              className="equip-tier-tag"
              style={{ color: tier.color, background: 'rgba(9,8,15,0.92)' }}
            >
              {tier.code}
            </span>
            {(item.starLevel ?? 0) > 0 && (
              <span className="equip-star-tag">★{item.starLevel}</span>
            )}
            <GameIcon name={def.iconKey} size={compact ? 'var(--icon-md)' : 'var(--icon-lg)'} />
            <span className="equip-name-mini" style={{ color: '#f8fafc' }}>
              {def.name.slice(0, 4)}
            </span>
          </>
        ) : (
          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'rgba(203,213,225,0.48)' }}>
            {zone === 'equipped' ? `穿${index + 1}` : zone === 'reserve' ? `备${index + 1}` : '·'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="panel-stack">
      {/* Equipment Shop Bar (Auto-Equips into empty 穿1..穿6 + Lucky Crit Tier-Jump!) */}
      <div className="grid-4">
        <button
          type="button"
          className={`df-card clickable ${state.gold >= nCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyEquipBox('N')}
          style={{ alignItems: 'center', textAlign: 'center' }}
          title={`空装备位自动穿戴 · ${luckyCritPct}%概率欧皇暴击跳阶！`}
        >
          <span className="card-title" style={{ color: '#ffffff' }}>N级装备箱</span>
          <span style={{ fontSize: 'var(--fs-xs)', color: '#fde047', fontWeight: 700 }}>
            {luckyCritPct}%暴击跳阶
          </span>
          <span className={`cost-pill ${state.gold >= nCost ? '' : 'insufficient'}`}>
            {formatExactCost(nCost)}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${state.gold >= rCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyEquipBox('R')}
          style={{ alignItems: 'center', textAlign: 'center' }}
          title={`空装备位自动穿戴 · ${luckyCritPct}%概率欧皇暴击跳阶！`}
        >
          <span className="card-title" style={{ color: '#86efac' }}>R级装备箱</span>
          <span style={{ fontSize: 'var(--fs-xs)', color: '#fde047', fontWeight: 700 }}>
            {luckyCritPct}%暴击跳阶
          </span>
          <span className={`cost-pill ${state.gold >= rCost ? '' : 'insufficient'}`}>
            {formatExactCost(rCost)}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            yUnlocked && state.gold >= EQUIP_BUY_Y_COST ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.buyEquipBox('Y')}
          style={{ alignItems: 'center', textAlign: 'center' }}
        >
          <span className="card-title" style={{ color: '#fde047' }}>
            {yUnlocked ? 'Y级神箱' : 'Y箱(未解锁)'}
          </span>
          <span className={`cost-pill ${yUnlocked && state.gold >= EQUIP_BUY_Y_COST ? '' : 'insufficient'}`}>
            {yUnlocked ? '500亿' : 'N25/15阶'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            selectedInst && state.gold >= EQUIP_REFORGE_COST ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.reforgeSelectedEquip()}
          style={{ alignItems: 'center', textAlign: 'center' }}
        >
          <span className="card-title" style={{ color: '#7dd3fc' }}>重铸类型</span>
          <span className={`cost-pill ${selectedInst && state.gold >= EQUIP_REFORGE_COST ? 'cyan' : 'insufficient'}`}>
            {formatExactCost(EQUIP_REFORGE_COST)}
          </span>
        </button>
      </div>

      {/* Selected Equipment Inspector + Quick Actions */}
      {selectedInst && selectedDef && selectedTier && sel && (
        <div
          className="df-card"
          style={{
            borderColor: selectedTier.border,
            borderWidth: 2,
            background: selectedTier.bg,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GameIcon name={selectedDef.iconKey} size="var(--icon-xl)" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 900, color: selectedTier.color }}>
                [{selectedTier.code}] {selectedDef.name}{' '}
                {(selectedInst.starLevel ?? 0) > 0 && (
                  <span style={{ color: '#fef08a', fontWeight: 900 }}>
                    ★{selectedInst.starLevel} (+{(selectedInst.starLevel ?? 0) * 30}%)
                  </span>
                )}{' '}
                <span style={{ fontSize: 'var(--fs-sm)', color: selectedDef.factionColor }}>
                  ({selectedDef.faction})
                </span>
              </div>
              <div className="card-desc" style={{ color: '#ffffff', fontWeight: 700, marginTop: 2 }}>
                {summarizeEquipStats(selectedInst)}
              </div>
              {selectedInst.sacredAffix && (
                <div style={{ fontSize: 'var(--fs-sm)', color: '#fef08a', fontWeight: 900, marginTop: 2 }}>
                  ✦ {selectedInst.sacredAffix.label}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {sel.zone === 'bag' && (
              <button
                type="button"
                className="df-btn df-btn-primary"
                onClick={() => engine.equipItemFromBag(sel.index)}
              >
                穿戴装备
              </button>
            )}
            {sel.zone === 'equipped' && (
              <button
                type="button"
                className="df-btn"
                onClick={() => engine.unequipToBag(sel.index)}
              >
                卸下回包
              </button>
            )}
            {sel.zone !== 'reserve' && (
              <button
                type="button"
                className="df-btn df-btn-frost"
                onClick={() => engine.moveSelectedToReserve()}
              >
                存暂存格
              </button>
            )}
            {sel.zone === 'reserve' && (
              <button
                type="button"
                className="df-btn"
                onClick={() => engine.moveReserveToBag(sel.index)}
              >
                移回黄砖
              </button>
            )}
            <button
              type="button"
              className="df-btn"
              onClick={() => engine.reforgeSelectedEquip()}
            >
              重铸({formatExactCost(EQUIP_REFORGE_COST)})
            </button>
            {engine.canStarForgeItem(selectedInst) && (() => {
              const starCost = getEquipStarForgeCost(selectedInst);
              const canAffordStar = state.gold >= starCost;
              return (
                <button
                  type="button"
                  className={`df-btn ${canAffordStar ? 'df-btn-primary' : ''}`}
                  disabled={!canAffordStar}
                  style={{ borderColor: '#fde047' }}
                  onClick={() => engine.starForgeSelectedEquip()}
                  title="神铸升星 (+30%该装备全部属性 · 深渊积分 +3,500 · 上限99★)"
                >
                  ★ 神铸升星 ★{(selectedInst.starLevel ?? 0) + 1} ({formatExactCost(starCost)}金)
                </button>
              );
            })()}
            {selectedInst.tierIndex === 9 && (
              <button
                type="button"
                className="df-btn df-btn-primary"
                style={{ borderColor: '#fef08a' }}
                onClick={() => engine.breakthroughSaint()}
              >
                ✨ 点圣(1000兆)
              </button>
            )}
            {selectedInst.tierIndex >= 9 && (
              <button
                type="button"
                className="df-btn"
                style={{ borderColor: '#e879f9', color: '#f5d0fe' }}
                onClick={() => engine.devourSelectedEquip()}
              >
                吞噬入体({eq.devoured.length}/{EQUIP_DEVOUR_MAX})
              </button>
            )}
          </div>
        </div>
      )}

      {/* 6 Equipped Slots + One-Tap ✨ 一键穿最强 & Quick Swap */}
      <div className="section-label">
        <span>
          已穿戴 (6格 · <b style={{ color: '#fef08a' }}>{eq.activeSetLabel}</b>)
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`df-btn ${hasBetterInBag ? 'df-btn-primary equip-best-pulse' : ''}`}
            onClick={() => engine.equipBestLoadout()}
            style={{
              padding: '3px 11px',
              borderRadius: 999,
              borderColor: hasBetterInBag ? '#fef08a' : undefined,
            }}
            title="将背包与身上最高阶最强 6 件神装一键穿戴（不影响暂存格）"
          >
            ✨ 一键穿最强
          </button>
          {hasZPlus && (
            <button
              type="button"
              className="df-btn df-btn-primary"
              onClick={() => engine.breakthroughSaint()}
              disabled={state.gold < EQUIP_SAINT_COST}
              style={{ padding: '3px 10px', borderRadius: 999 }}
            >
              ✨ 点圣({formatExactCost(EQUIP_SAINT_COST)})
            </button>
          )}
          <button
            type="button"
            className="df-btn df-btn-frost"
            onClick={() => engine.quickSwapLoadout()}
            style={{ padding: '3px 11px', borderRadius: 999 }}
          >
            ⇄ 一键换装
          </button>
        </div>
      </div>
      <div className="equip-grid-6">
        {eq.equipped.map((it, i) => renderSlot(it, 'equipped', i, false))}
      </div>

      {/* 24-Slot Yellow-Brick Prep Warehouse */}
      <div className="section-label">
        <span style={{ color: '#fde047' }}>
          黄色方砖区 (24格 · {Math.ceil(eq.autoSortTimer)}s整理)
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', color: '#f1f5f9' }}>
            <input
              type="checkbox"
              checked={state.settings.autoMergeEquip}
              onChange={(e) => engine.updateSetting('autoMergeEquip', e.target.checked)}
              style={{ accentColor: '#fbbf24', width: 15, height: 15 }}
            />
            自动合
          </label>
          <button
            type="button"
            className="df-btn df-btn-primary"
            onClick={() => engine.mergeAllEquip()}
            style={{ padding: '3px 11px', borderRadius: 999 }}
          >
            一键合成(G)
          </button>
        </div>
      </div>
      <div className="equip-grid-6 yellow-brick-zone">
        {eq.bag.map((it, i) => renderSlot(it, 'bag', i, true))}
      </div>

      <div className="section-label">
        <span>换装暂存格 (6格 · 不受自动整理影响)</span>
      </div>
      <div className="equip-grid-6">
        {eq.reserve.map((it, i) => renderSlot(it, 'reserve', i, true))}
      </div>

      {/* 9 Permanent Devour Slots (吞噬装备) */}
      <div className="section-label">
        <span style={{ color: '#f0abfc' }}>
          吞噬装备栏 ({eq.devoured.length}/{EQUIP_DEVOUR_MAX} · Z+/圣级永久入体)
        </span>
      </div>
      <div className="devour-grid">
        {Array.from({ length: EQUIP_DEVOUR_MAX }).map((_, idx) => {
          const dItem = eq.devoured[idx];
          const def = dItem ? EQUIP_DEFS.find((d) => d.kind === dItem.kind) : null;
          const tier = dItem ? EQUIP_TIERS[dItem.tierIndex] : null;
          return (
            <div
              key={idx}
              className="devour-slot"
              style={{
                border: `1.5px solid ${tier ? tier.border : 'rgba(232,121,249,0.34)'}`,
                background: tier ? tier.bg : 'rgba(24,14,36,0.75)',
              }}
              title={dItem && def && tier ? `已吞噬 [${tier.code}] ${def.name}` : '空吞噬位'}
            >
              {dItem && def ? (
                <GameIcon name={def.iconKey} size="var(--icon-md)" />
              ) : (
                <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'rgba(240,171,252,0.5)' }}>
                  吞{idx + 1}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
