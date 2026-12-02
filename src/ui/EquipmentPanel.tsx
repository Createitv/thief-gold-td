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
          boxShadow: isSel ? '0 0 0 2px #fde047, 0 0 10px rgba(253,224,71,0.6)' : tier ? tier.glow : 'none',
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
            <GameIcon name={def.iconKey} size={compact ? '22px' : '26px'} />
            <span className="equip-name-mini" style={{ color: '#f8fafc' }}>
              {def.name.slice(0, 4)}
            </span>
          </>
        ) : (
          <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', fontWeight: 700, color: 'rgba(203,213,225,0.48)' }}>
            {zone === 'equipped' ? `穿${index + 1}` : zone === 'reserve' ? `备${index + 1}` : '·'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="panel-stack bento-tight">
      {/* Row 1: Compact Chest Shop Bar (N箱 / R箱 / Y神箱 / 重铸) */}
      <div className="grid-4" style={{ gap: 6 }}>
        <button
          type="button"
          className={`df-card clickable bento-shop-btn ${state.gold >= nCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyEquipBox('N')}
          title={`空装备位自动穿戴 · ${luckyCritPct}%概率欧皇暴击跳阶！`}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <span className="card-title" style={{ color: '#ffffff', fontSize: 'var(--fs-sm)' }}>N级装备箱</span>
            <span style={{ fontSize: 'calc(10px * var(--ui-scale))', color: '#fde047', fontWeight: 800 }}>
              {luckyCritPct}%跳阶
            </span>
          </div>
          <span className={`cost-pill bento-pill-sm ${state.gold >= nCost ? '' : 'insufficient'}`}>
            {formatExactCost(nCost)}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable bento-shop-btn ${state.gold >= rCost ? 'affordable' : 'disabled'}`}
          onClick={() => engine.buyEquipBox('R')}
          title={`空装备位自动穿戴 · ${luckyCritPct}%概率欧皇暴击跳阶！`}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <span className="card-title" style={{ color: '#86efac', fontSize: 'var(--fs-sm)' }}>R级装备箱</span>
            <span style={{ fontSize: 'calc(10px * var(--ui-scale))', color: '#fde047', fontWeight: 800 }}>
              {luckyCritPct}%跳阶
            </span>
          </div>
          <span className={`cost-pill bento-pill-sm ${state.gold >= rCost ? '' : 'insufficient'}`}>
            {formatExactCost(rCost)}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable bento-shop-btn ${
            yUnlocked && state.gold >= EQUIP_BUY_Y_COST ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.buyEquipBox('Y')}
        >
          <span className="card-title" style={{ color: '#fde047', fontSize: 'var(--fs-sm)' }}>
            {yUnlocked ? 'Y级神箱' : 'Y箱(未解锁)'}
          </span>
          <span className={`cost-pill bento-pill-sm ${yUnlocked && state.gold >= EQUIP_BUY_Y_COST ? '' : 'insufficient'}`}>
            {yUnlocked ? '500亿' : 'N25/15阶'}
          </span>
        </button>

        <button
          type="button"
          className={`df-card clickable bento-shop-btn ${
            selectedInst && state.gold >= EQUIP_REFORGE_COST ? 'affordable' : 'disabled'
          }`}
          onClick={() => engine.reforgeSelectedEquip()}
        >
          <span className="card-title" style={{ color: '#7dd3fc', fontSize: 'var(--fs-sm)' }}>重铸类型</span>
          <span className={`cost-pill bento-pill-sm ${selectedInst && state.gold >= EQUIP_REFORGE_COST ? 'cyan' : 'insufficient'}`}>
            {formatExactCost(EQUIP_REFORGE_COST)}
          </span>
        </button>
      </div>

      {/* Row 2: Quick Action Toolbar (一键穿最强 / 打钱套换装 / 一键全合 / 自动合 / 点圣) */}
      <div className="equip-action-strip">
        <button
          type="button"
          className={`df-btn bento-btn-xs ${hasBetterInBag ? 'df-btn-primary equip-best-pulse' : ''}`}
          onClick={() => engine.equipBestLoadout()}
          title="将背包与身上最高阶最强 6 件神装一键穿戴（不影响暂存格）"
        >
          ✨ 一键穿最强
        </button>
        <button
          type="button"
          className="df-btn df-btn-frost bento-btn-xs"
          onClick={() => engine.quickSwapLoadout()}
          title="打钱套 ↔ 输出套一键切换"
        >
          ⇄ {eq.activeSetLabel}
        </button>
        <button
          type="button"
          className="df-btn df-btn-primary bento-btn-xs"
          onClick={() => engine.mergeAllEquip()}
          title="全装一键3合1 (快捷键 G)"
        >
          ⚒ 一键全合(G)
        </button>
        {hasZPlus && (
          <button
            type="button"
            className="df-btn df-btn-primary bento-btn-xs"
            onClick={() => engine.breakthroughSaint()}
            disabled={state.gold < EQUIP_SAINT_COST}
          >
            ✨ 点圣({formatExactCost(EQUIP_SAINT_COST)})
          </button>
        )}
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#f1f5f9', fontSize: 'var(--fs-xs)', fontWeight: 800, marginLeft: 'auto' }}>
          <input
            type="checkbox"
            checked={state.settings.autoMergeEquip}
            onChange={(e) => engine.updateSetting('autoMergeEquip', e.target.checked)}
            style={{ accentColor: '#fbbf24', width: 14, height: 14 }}
          />
          自动合 · {Math.ceil(eq.autoSortTimer)}s整理
        </label>
      </div>

      {/* Row 3: Main Side-by-Side Split: Left (38% Loadout 2x3 + Inspector) | Right (62% Bag 6x4 + Reserve 6x1) */}
      <div className="bento-split-equip">
        {/* LEFT (38%): 6 Equipped Slots (3x2) + Selected Gear Inspector */}
        <div className="bento-col">
          <div className="section-label bento-label">
            <span>已穿戴 (6格 · <b style={{ color: '#fef08a' }}>{eq.activeSetLabel}</b>)</span>
          </div>
          <div className="equip-grid-3x2">
            {eq.equipped.map((it, i) => renderSlot(it, 'equipped', i, false))}
          </div>

          {/* Selected Gear Compact Inspector */}
          {selectedInst && selectedDef && selectedTier && sel ? (
            <div
              className="df-card bento-card-compact"
              style={{
                borderColor: selectedTier.border,
                borderWidth: 1.5,
                background: selectedTier.bg,
                flex: 1,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <GameIcon name={selectedDef.iconKey} size="30px" />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 900, color: selectedTier.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    [{selectedTier.code}] {selectedDef.name}
                    {(selectedInst.starLevel ?? 0) > 0 && (
                      <span style={{ color: '#fef08a', marginLeft: 4 }}>★{selectedInst.starLevel}</span>
                    )}
                    <span style={{ fontSize: 'calc(10.5px * var(--ui-scale))', color: selectedDef.factionColor, marginLeft: 4 }}>
                      ({selectedDef.faction})
                    </span>
                  </div>
                  <div className="card-sub" style={{ color: '#ffffff', fontWeight: 700, lineHeight: 1.25 }}>
                    {summarizeEquipStats(selectedInst)}
                  </div>
                  {selectedInst.sacredAffix && (
                    <div style={{ fontSize: 'calc(10.5px * var(--ui-scale))', color: '#fef08a', fontWeight: 900 }}>
                      ✦ {selectedInst.sacredAffix.label}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 'auto', paddingTop: 3 }}>
                {sel.zone === 'bag' && (
                  <button type="button" className="df-btn df-btn-primary bento-btn-xs" onClick={() => engine.equipItemFromBag(sel.index)}>
                    穿戴
                  </button>
                )}
                {sel.zone === 'equipped' && (
                  <button type="button" className="df-btn bento-btn-xs" onClick={() => engine.unequipToBag(sel.index)}>
                    卸下
                  </button>
                )}
                {sel.zone !== 'reserve' && (
                  <button type="button" className="df-btn df-btn-frost bento-btn-xs" onClick={() => engine.moveSelectedToReserve()}>
                    存暂存
                  </button>
                )}
                {sel.zone === 'reserve' && (
                  <button type="button" className="df-btn bento-btn-xs" onClick={() => engine.moveReserveToBag(sel.index)}>
                    回黄砖
                  </button>
                )}
                <button type="button" className="df-btn bento-btn-xs" onClick={() => engine.reforgeSelectedEquip()}>
                  重铸
                </button>
                {engine.canStarForgeItem(selectedInst) && (() => {
                  const starCost = getEquipStarForgeCost(selectedInst);
                  const canAffordStar = state.gold >= starCost;
                  return (
                    <button
                      type="button"
                      className={`df-btn bento-btn-xs ${canAffordStar ? 'df-btn-primary' : ''}`}
                      disabled={!canAffordStar}
                      style={{ borderColor: '#fde047' }}
                      onClick={() => engine.starForgeSelectedEquip()}
                      title="神铸升星 (+30%该装备全部属性 · 深渊积分 +3,500 · 上限99★)"
                    >
                      ★升星({formatExactCost(starCost)})
                    </button>
                  );
                })()}
                {selectedInst.tierIndex === 9 && (
                  <button
                    type="button"
                    className="df-btn df-btn-primary bento-btn-xs"
                    style={{ borderColor: '#fef08a' }}
                    onClick={() => engine.breakthroughSaint()}
                  >
                    ✨点圣
                  </button>
                )}
                {selectedInst.tierIndex >= 9 && (
                  <button
                    type="button"
                    className="df-btn bento-btn-xs"
                    style={{ borderColor: '#e879f9', color: '#f5d0fe' }}
                    onClick={() => engine.devourSelectedEquip()}
                  >
                    吞噬({eq.devoured.length}/{EQUIP_DEVOUR_MAX})
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div
              className="df-card bento-card-compact"
              style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                borderStyle: 'dashed',
                borderColor: 'rgba(148, 163, 184, 0.35)',
                background: 'rgba(16, 13, 28, 0.65)',
              }}
            >
              <div className="card-title" style={{ color: '#fde047', fontSize: 'var(--fs-sm)' }}>
                ⚒ 装备检视与精炼台
              </div>
              <div className="card-sub">
                点击任意装备可查看属性，支持穿戴、重铸、★神铸升星、✨点圣与吞噬入体
              </div>
            </div>
          )}
        </div>

        {/* RIGHT (62%): 6x4 Yellow-Brick Bag (24 Slots) + 6x1 Reserve Row */}
        <div className="bento-col">
          <div className="section-label bento-label">
            <span style={{ color: '#fde047' }}>备战黄砖仓 (6×4 · 24格)</span>
            <span className="card-sub">3同阶自动/一键升阶</span>
          </div>
          <div className="equip-grid-6 yellow-brick-zone bento-bag-grid">
            {eq.bag.map((it, i) => renderSlot(it, 'bag', i, true))}
          </div>

          <div className="section-label bento-label" style={{ marginTop: 2 }}>
            <span>换装暂存格 (6格 · 不受整理影响)</span>
          </div>
          <div className="equip-grid-6 bento-reserve-grid">
            {eq.reserve.map((it, i) => renderSlot(it, 'reserve', i, true))}
          </div>
        </div>
      </div>

      {/* Row 4: Full-Width 9 Permanent Devour Slots */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 800, color: '#f0abfc', whiteSpace: 'nowrap' }}>
          吞噬({eq.devoured.length}/{EQUIP_DEVOUR_MAX})
        </span>
        <div className="devour-grid" style={{ flex: 1 }}>
          {Array.from({ length: EQUIP_DEVOUR_MAX }).map((_, idx) => {
            const dItem = eq.devoured[idx];
            const def = dItem ? EQUIP_DEFS.find((d) => d.kind === dItem.kind) : null;
            const tier = dItem ? EQUIP_TIERS[dItem.tierIndex] : null;
            return (
              <div
                key={idx}
                className="devour-slot bento-devour-slot"
                style={{
                  border: `1.5px solid ${tier ? tier.border : 'rgba(232,121,249,0.34)'}`,
                  background: tier ? tier.bg : 'rgba(24,14,36,0.75)',
                }}
                title={dItem && def && tier ? `已吞噬 [${tier.code}] ${def.name}` : '空吞噬位 (Z+/圣级永久入体)'}
              >
                {dItem && def ? (
                  <GameIcon name={def.iconKey} size="20px" />
                ) : (
                  <span style={{ fontSize: 'calc(10px * var(--ui-scale))', fontWeight: 700, color: 'rgba(240,171,252,0.5)' }}>
                    吞{idx + 1}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
