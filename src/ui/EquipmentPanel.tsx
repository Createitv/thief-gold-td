import React from 'react';
import type { GameEngine } from '../core/engine';
import { formatExactCost, formatNumber, formatRate } from '../core/format';
import {
  EQUIP_BUY_N_COST,
  EQUIP_BUY_R_COST,
  EQUIP_BUY_Y_COST,
  EQUIP_DEFS,
  EQUIP_DEVOUR_MAX,
  EQUIP_REFORGE_COST,
  EQUIP_SAINT_COST,
  EQUIP_TIERS,
  getEquipStats,
} from '../core/stage2Data';
import type { EquipmentInstance } from '../core/types';
import { GameIcon } from './GameIcon';

interface Props {
  engine: GameEngine;
}

function summarizeEquipStats(item: EquipmentInstance): string {
  const st = getEquipStats(item.kind, item.tierIndex);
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
  const { state } = engine;
  const eq = state.equipment;
  const yUnlocked = engine.isYBoxUnlocked();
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
          borderColor: isSel ? '#ffffff' : tier ? tier.border : 'rgba(148,163,184,0.2)',
          background: tier ? tier.bg : zone === 'bag' ? 'rgba(202,138,4,0.1)' : 'rgba(15,13,24,0.72)',
          boxShadow: isSel ? '0 0 0 2px #fde047' : tier ? tier.glow : 'none',
        }}
        title={item && def && tier ? `[${tier.code}] ${def.name} · ${summarizeEquipStats(item)}` : '空槽'}
      >
        {item && def && tier ? (
          <>
            <span
              className="equip-tier-tag"
              style={{ color: tier.color, background: 'rgba(9,8,15,0.85)' }}
            >
              {tier.code}
            </span>
            <GameIcon name={def.iconKey} size={compact ? 22 : 26} />
            {!compact && (
              <span className="equip-name-mini" style={{ color: tier.color }}>
                {def.name.slice(0, 4)}
              </span>
            )}
          </>
        ) : (
          <span style={{ fontSize: 9, color: 'rgba(148,163,184,0.35)' }}>
            {zone === 'equipped' ? `穿${index + 1}` : zone === 'reserve' ? `备${index + 1}` : '·'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {/* Equipment Shop Bar */}
      <div className="grid-4">
        <button
          type="button"
          className={`df-card clickable ${state.gold >= EQUIP_BUY_N_COST ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyEquipBox('N')}
          style={{ padding: '5px 4px', alignItems: 'center' }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#e2e8f0' }}>N级箱</span>
          <span style={{ fontSize: 9.5, color: '#fde047', fontWeight: 800 }}>
            {formatExactCost(EQUIP_BUY_N_COST)}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${state.gold >= EQUIP_BUY_R_COST ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyEquipBox('R')}
          style={{ padding: '5px 4px', alignItems: 'center' }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#86efac' }}>R级箱</span>
          <span style={{ fontSize: 9.5, color: '#fde047', fontWeight: 800 }}>
            {formatExactCost(EQUIP_BUY_R_COST)}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            yUnlocked && state.gold >= EQUIP_BUY_Y_COST ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.buyEquipBox('Y')}
          style={{ padding: '5px 4px', alignItems: 'center' }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fde047' }}>
            {yUnlocked ? 'Y级箱' : 'Y箱(锁)'}
          </span>
          <span style={{ fontSize: 9.5, color: '#facc15', fontWeight: 800 }}>
            {yUnlocked ? '500亿' : 'N25/15阶'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable ${
            selectedInst && state.gold >= EQUIP_REFORGE_COST ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.reforgeSelectedEquip()}
          style={{ padding: '5px 4px', alignItems: 'center' }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#7dd3fc' }}>重铸类型</span>
          <span style={{ fontSize: 9.5, color: '#fde047', fontWeight: 800 }}>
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
            background: selectedTier.bg,
            padding: '6px 8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <GameIcon name={selectedDef.iconKey} size={24} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 900, color: selectedTier.color }}>
                  [{selectedTier.code}] {selectedDef.name}{' '}
                  <span style={{ fontSize: 9.5, color: selectedDef.factionColor }}>
                    ({selectedDef.faction})
                  </span>
                </div>
                <div style={{ fontSize: 9.5, color: '#f1f5f9' }}>
                  {summarizeEquipStats(selectedInst)}
                </div>
                {selectedInst.sacredAffix && (
                  <div style={{ fontSize: 9.5, color: '#fef08a', fontWeight: 800 }}>
                    ✦ {selectedInst.sacredAffix.label}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 5 }}>
            {sel.zone === 'bag' && (
              <button
                type="button"
                className="df-btn df-btn-primary"
                style={{ fontSize: 10, padding: '3px 8px' }}
                onClick={() => engine.equipItemFromBag(sel.index)}
              >
                穿戴
              </button>
            )}
            {sel.zone === 'equipped' && (
              <button
                type="button"
                className="df-btn"
                style={{ fontSize: 10, padding: '3px 8px' }}
                onClick={() => engine.unequipToBag(sel.index)}
              >
                卸下
              </button>
            )}
            {sel.zone !== 'reserve' && (
              <button
                type="button"
                className="df-btn df-btn-frost"
                style={{ fontSize: 10, padding: '3px 8px' }}
                onClick={() => engine.moveSelectedToReserve()}
              >
                存暂存格
              </button>
            )}
            {sel.zone === 'reserve' && (
              <button
                type="button"
                className="df-btn"
                style={{ fontSize: 10, padding: '3px 8px' }}
                onClick={() => engine.moveReserveToBag(sel.index)}
              >
                移回黄砖
              </button>
            )}
            <button
              type="button"
              className="df-btn"
              style={{ fontSize: 10, padding: '3px 8px' }}
              onClick={() => engine.reforgeSelectedEquip()}
            >
              重铸({formatExactCost(EQUIP_REFORGE_COST)})
            </button>
            {selectedInst.tierIndex === 9 && (
              <button
                type="button"
                className="df-btn df-btn-primary"
                style={{ fontSize: 10, padding: '3px 8px', borderColor: '#fef08a' }}
                onClick={() => engine.breakthroughSaint()}
              >
                ✨ 点圣(1000兆)
              </button>
            )}
            {selectedInst.tierIndex >= 9 && (
              <button
                type="button"
                className="df-btn"
                style={{ fontSize: 10, padding: '3px 8px', borderColor: '#e879f9', color: '#f0abfc' }}
                onClick={() => engine.devourSelectedEquip()}
              >
                吞噬入体({eq.devoured.length}/{EQUIP_DEVOUR_MAX})
              </button>
            )}
          </div>
        </div>
      )}

      {/* 6 Equipped Slots + 1-Tap Quick Swap & 6 Reserve Slots Side-by-Side / Compact */}
      <div className="section-label" style={{ marginTop: 1 }}>
        <span>已穿戴 (6格 · <b style={{ color: '#fef08a' }}>{eq.activeSetLabel}</b>)</span>
        <div style={{ display: 'flex', gap: 4 }}>
          {hasZPlus && (
            <button
              type="button"
              className="df-btn df-btn-primary"
              onClick={() => engine.breakthroughSaint()}
              disabled={state.gold < EQUIP_SAINT_COST}
              style={{ fontSize: 9, padding: '1px 6px', borderRadius: 999 }}
            >
              ✨ 点圣({formatExactCost(EQUIP_SAINT_COST)})
            </button>
          )}
          <button
            type="button"
            className="df-btn df-btn-primary"
            onClick={() => engine.quickSwapLoadout()}
            style={{ fontSize: 9.5, padding: '1px 7px', borderRadius: 999 }}
          >
            ⇄ 一键换装
          </button>
        </div>
      </div>
      <div className="equip-grid-6">
        {eq.equipped.map((it, i) => renderSlot(it, 'equipped', i, true))}
      </div>

      {/* 24-Slot Yellow-Brick Prep Warehouse */}
      <div className="section-label" style={{ marginTop: 1 }}>
        <span style={{ color: '#fde047' }}>
          黄色方砖区 (24格 · {Math.ceil(eq.autoSortTimer)}s整理)
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 9, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={state.settings.autoMergeEquip}
              onChange={(e) => engine.updateSetting('autoMergeEquip', e.target.checked)}
              style={{ accentColor: '#fbbf24' }}
            />
            自动合
          </label>
          <button
            type="button"
            className="df-btn df-btn-primary"
            onClick={() => engine.mergeAllEquip()}
            style={{ fontSize: 9.5, padding: '1px 7px', borderRadius: 999 }}
          >
            一键合成(G)
          </button>
        </div>
      </div>
      <div className="equip-grid-6 yellow-brick-zone">
        {eq.bag.map((it, i) => renderSlot(it, 'bag', i, true))}
      </div>

      <div className="section-label" style={{ marginTop: 1 }}>
        <span>换装暂存格 (6格 · 不受自动整理影响)</span>
      </div>
      <div className="equip-grid-6">
        {eq.reserve.map((it, i) => renderSlot(it, 'reserve', i, true))}
      </div>

      {/* 9 Permanent Devour Slots (吞噬装备) */}
      <div className="section-label" style={{ marginTop: 1 }}>
        <span style={{ color: '#f0abfc' }}>
          吞噬装备栏 ({eq.devoured.length}/{EQUIP_DEVOUR_MAX} · Z+/圣级永久入体)
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, minmax(0, 1fr))', gap: 3 }}>
        {Array.from({ length: EQUIP_DEVOUR_MAX }).map((_, idx) => {
          const dItem = eq.devoured[idx];
          const def = dItem ? EQUIP_DEFS.find((d) => d.kind === dItem.kind) : null;
          const tier = dItem ? EQUIP_TIERS[dItem.tierIndex] : null;
          return (
            <div
              key={idx}
              style={{
                height: 32,
                borderRadius: 6,
                border: `1px solid ${tier ? tier.border : 'rgba(232,121,249,0.22)'}`,
                background: tier ? tier.bg : 'rgba(20,12,30,0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
              title={dItem && def && tier ? `已吞噬 [${tier.code}] ${def.name}` : '空吞噬位'}
            >
              {dItem && def ? (
                <GameIcon name={def.iconKey} size={20} />
              ) : (
                <span style={{ fontSize: 8.5, color: 'rgba(240,171,252,0.3)' }}>吞{idx + 1}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
