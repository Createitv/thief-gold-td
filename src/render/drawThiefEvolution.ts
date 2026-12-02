import { getEvoAppearance, type EvoAppearance, type EvoPalette } from '../core/evoAppearance';
import type { SpriteKey } from '../core/types';
import { getSharedSpriteAtlas, type SpriteAtlas } from './SpriteAtlas';

export interface DrawThiefEvoOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  baseSize: number;
  evoLevel: number;
  godhoodLevel?: number;
  equipMaskSkin?: boolean;
  facing?: 1 | -1;
  animClock: number;
  attackProgress?: number; // 0..1
  squashX?: number;
  squashY?: number;
  baseSpriteImg?: HTMLImageElement | null;
  atlas?: SpriteAtlas;
  compactPortrait?: boolean;
}

const DIRECT_TIER_SPRITES: ReadonlyArray<SpriteKey> = [
  'thief_tier_0',
  'thief_tier_1',
  'thief_tier_2',
  'thief_tier_3',
  'thief_tier_4',
  'thief_tier_5',
  'thief_tier_6',
  'thief_tier_7',
];

const HIGH_TIER_CYCLE: ReadonlyArray<SpriteKey> = [
  'thief_tier_4',
  'thief_tier_5',
  'thief_tier_6',
  'thief_tier_7',
  'thief_tier_3',
  'thief_evolved',
];

// Curated hue shifts for levels 8..50 so every adjacent level visibly transforms
// while preserving rich Blizzard/Diablo dark-fantasy metal & cloth shading.
const HIGH_HUE_SHIFTS: ReadonlyArray<number> = [
  0, 55, 130, 205, 275, 325, 35, 110, 185, 250, 305, 80, 155, 225, 290, 20,
];

export function getThiefSpriteKeyForEvo(evoLevel: number): SpriteKey {
  const lv = Math.max(0, Math.min(51, Math.floor(evoLevel)));
  if (lv < DIRECT_TIER_SPRITES.length) {
    return DIRECT_TIER_SPRITES[lv];
  }
  if (lv === 51) {
    return 'thief_tier_7';
  }
  return HIGH_TIER_CYCLE[(lv - 8) % HIGH_TIER_CYCLE.length];
}

function getThiefVisualSpec(evoLevel: number): {
  key: SpriteKey;
  hueDeg: number;
  satPct: number;
  brightPct: number;
} {
  const lv = Math.max(0, Math.min(51, Math.floor(evoLevel)));
  if (lv < DIRECT_TIER_SPRITES.length) {
    // Levels 0..7 step directly through 8 unique hand-painted dark-fantasy sprites!
    return {
      key: DIRECT_TIER_SPRITES[lv],
      hueDeg: 0,
      satPct: 100,
      brightPct: 100,
    };
  }
  if (lv === 51) {
    // Supreme Lv.51 God-Emperor at full radiant dark-gold splendor
    return {
      key: 'thief_tier_7',
      hueDeg: 0,
      satPct: 114,
      brightPct: 108,
    };
  }
  const key = HIGH_TIER_CYCLE[(lv - 8) % HIGH_TIER_CYCLE.length];
  const hueDeg = HIGH_HUE_SHIFTS[(lv - 8) % HIGH_HUE_SHIFTS.length];
  const satPct = 106 + ((lv % 3) * 4);
  const brightPct = 102 + (lv >= 25 ? 4 : 0);
  return { key, hueDeg, satPct, brightPct };
}

export function drawEvolvedThief(opts: DrawThiefEvoOptions): void {
  const {
    ctx,
    x,
    y,
    baseSize,
    evoLevel,
    godhoodLevel = 0,
    equipMaskSkin = false,
    facing = 1,
    animClock: t,
    attackProgress = 0,
    squashX = 1,
    squashY = 1,
    atlas: providedAtlas,
    compactPortrait = false,
  } = opts;

  const atlas = providedAtlas ?? getSharedSpriteAtlas();
  const app = getEvoAppearance(evoLevel);
  const pal = app.palette;
  const spec = getThiefVisualSpec(evoLevel);

  // Winged high-tier sprites fill more canvas width, so scale them heroically
  const isWingedTier =
    spec.key === 'thief_tier_4' ||
    spec.key === 'thief_tier_5' ||
    spec.key === 'thief_tier_6' ||
    spec.key === 'thief_tier_7' ||
    spec.key === 'thief_evolved';

  const scaleMult = compactPortrait ? (isWingedTier ? 1.14 : 1.08) : app.scale * (isWingedTier ? 1.16 : 1.04);
  const drawSize = baseSize * scaleMult;
  const u = drawSize / 92;

  ctx.save();
  ctx.translate(x, y);

  // Subtle combat lunge lean on attack
  const lungeTilt = attackProgress > 0 ? facing * 0.11 * Math.sin(attackProgress * Math.PI) : 0;
  const breatheX = 1 + Math.sin(t * 3.8) * 0.014;
  const breatheY = 1 - Math.sin(t * 3.8) * 0.016;
  ctx.rotate(lungeTilt);
  ctx.scale(facing * squashX * breatheX, squashY * breatheY);

  // 1. BACK LAYER: Cosmic Godhood Golden-Violet Halo (godhoodLevel > 0) + Radiant Arcane Halo (Lv.15+) & Back Spectral Runeblades
  if (godhoodLevel > 0) {
    drawGodhoodCosmicHalo(ctx, u, t, godhoodLevel, compactPortrait ? 0.72 : 1.0);
  }
  if (app.hasDharmaWheel && !compactPortrait) {
    drawArcaneHalo(ctx, u, t, pal, app.dharmaSpokes, 1.0);
  } else if (app.hasDharmaWheel && compactPortrait) {
    drawArcaneHalo(ctx, u, t, pal, app.dharmaSpokes, 0.76);
  }
  const bladeCount = Math.min(10, app.orbitBlades + Math.min(4, godhoodLevel));
  if (bladeCount > 0) {
    drawSpectralRuneblades(ctx, u, t, pal, bladeCount, 'back', compactPortrait ? 0.72 : 1.0);
  }

  // Soft painterly rim light behind character for high-tier presence
  if (evoLevel >= 1 || equipMaskSkin) {
    const glowR = drawSize * (evoLevel >= 4 ? 0.56 : 0.46);
    const glowAlpha = evoLevel >= 4 ? '44' : '2e';
    const backGlow = ctx.createRadialGradient(0, -4 * u, 4 * u, 0, -4 * u, glowR);
    backGlow.addColorStop(0, `${equipMaskSkin && evoLevel === 0 ? '#fde047' : pal.glowColor}${glowAlpha}`);
    backGlow.addColorStop(0.65, `${pal.armorPrimary}18`);
    backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = backGlow;
    ctx.beginPath();
    ctx.arc(0, -4 * u, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. CORE HAND-PAINTED DARK-FANTASY SPRITE (100% Illustrated PNG, Zero Geometric Cartoons!)
  const spriteImg =
    atlas.getHueVariant(spec.key, spec.hueDeg, spec.satPct, spec.brightPct) ??
    atlas.get(spec.key)?.img ??
    atlas.get('thief_tier_0')?.img ??
    null;

  if (spriteImg && (!(spriteImg instanceof HTMLImageElement) || (spriteImg.complete && spriteImg.naturalWidth > 0))) {
    ctx.save();
    if (evoLevel >= 2 || equipMaskSkin) {
      ctx.shadowColor = equipMaskSkin && evoLevel === 0 ? '#facc15' : pal.glowColor;
      ctx.shadowBlur = Math.min(16, (4 + Math.min(10, evoLevel * 0.45)) * u);
    }
    ctx.drawImage(spriteImg, -drawSize * 0.5, -drawSize * 0.54, drawSize, drawSize);
    ctx.restore();
  }

  // Subtle weapon gleam flash during attack swing
  if (attackProgress > 0.15 && !compactPortrait) {
    const slashAlpha = Math.sin(attackProgress * Math.PI) * 0.72;
    ctx.save();
    ctx.globalAlpha = slashAlpha;
    ctx.strokeStyle = pal.weaponCore;
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 10 * u;
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath();
    ctx.arc(14 * u, -2 * u, 24 * u, -0.9, 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // 3. FRONT LAYER: Front Spectral Runeblades (Lv.8+ & Godhood) & Delicate Floating Rune Motes (Lv.4+)
  if (bladeCount > 0) {
    drawSpectralRuneblades(ctx, u, t, pal, bladeCount, 'front', compactPortrait ? 0.72 : 1.0);
  }
  if (evoLevel >= 4 && !compactPortrait) {
    drawArcaneMotes(ctx, u, t, app);
  }

  ctx.restore();
}

/**
 * Cosmic Golden-Violet Godhood Halo behind Thief (神格破界 Lv.1 -> ∞)
 */
function drawGodhoodCosmicHalo(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  godhoodLevel: number,
  spread: number
) {
  const intensity = Math.min(1.35, 1 + godhoodLevel * 0.04);
  const rOuter = 54 * u * spread * intensity;
  const rInner = 42 * u * spread;
  const cy = -10 * u;

  ctx.save();
  ctx.translate(0, cy);

  const grad = ctx.createRadialGradient(0, 0, 8 * u, 0, 0, rOuter * 1.15);
  grad.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
  grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.22)');
  grad.addColorStop(1, 'rgba(147, 51, 234, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter * 1.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(-t * 0.85);
  ctx.strokeStyle = 'rgba(232, 121, 249, 0.9)';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 14 * u;
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
  ctx.stroke();

  const stars = Math.min(12, 6 + godhoodLevel);
  for (let i = 0; i < stars; i++) {
    const a = (i * Math.PI * 2) / stars;
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#f0abfc';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rOuter, Math.sin(a) * rOuter, 2.8 * u * spread, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(t * 1.15);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
  ctx.lineWidth = 1.6 * u;
  ctx.setLineDash([7 * u, 5 * u]);
  ctx.beginPath();
  ctx.arc(0, 0, rInner, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
}

/**
 * Delicate painterly rotating arcane sigil halo behind back (Lv.15+)
 * Matches the intricate glowing runic geometry of the reference dark-fantasy aesthetic.
 */
function drawArcaneHalo(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  pal: EvoPalette,
  spokes: number,
  spread: number
) {
  const rOuter = 44 * u * spread;
  const rInner = 34 * u * spread;
  const cy = -8 * u;

  ctx.save();
  ctx.translate(0, cy);
  ctx.rotate(t * 0.55);

  ctx.strokeStyle = `${pal.trimColor}aa`;
  ctx.shadowColor = pal.glowColor;
  ctx.shadowBlur = 10 * u;
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${pal.glowColor}88`;
  ctx.lineWidth = 1.2 * u;
  ctx.setLineDash([5 * u, 4 * u]);
  ctx.beginPath();
  ctx.arc(0, 0, rInner, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Delicate diamond sigil beads around outer halo
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.fillStyle = i % 2 === 0 ? pal.trimColor : pal.glowColor;
    ctx.beginPath();
    ctx.arc(ca * rOuter, sa * rOuter, 2.1 * u * spread, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Sleek luminous orbiting spectral runeblades (Lv.8+)
 */
function drawSpectralRuneblades(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  pal: EvoPalette,
  count: number,
  layer: 'back' | 'front',
  spread: number
) {
  const rx = 46 * u * spread;
  const ry = 14 * u * spread;
  const cy = -4 * u;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const a = t * 2.1 + (i * Math.PI * 2) / count;
    const s = Math.sin(a);
    if ((layer === 'back' && s >= 0) || (layer === 'front' && s < 0)) continue;

    const bx = Math.cos(a) * rx;
    const by = cy + s * ry;
    const depth = 0.72 + (s + 1) * 0.16;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.cos(a) * 0.25);
    ctx.scale(depth, depth);
    ctx.globalAlpha = layer === 'back' ? 0.65 : 0.92;
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 9 * u;

    // Slender luminous spectral dagger/blade
    ctx.fillStyle = pal.weaponCore;
    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 0.9 * u;
    ctx.beginPath();
    ctx.moveTo(0, -11 * u);
    ctx.lineTo(2.4 * u, 2 * u);
    ctx.lineTo(0, 7 * u);
    ctx.lineTo(-2.4 * u, 2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Subtle rising dark-fantasy embers / arcane sparks around Lv.4+ evolved forms
 */
function drawArcaneMotes(ctx: CanvasRenderingContext2D, u: number, t: number, app: EvoAppearance) {
  const pal = app.palette;
  const count = app.evoLevel >= 15 ? 6 : 4;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const phase = (t * 0.9 + i / count) % 1;
    const angle = i * 1.9 + t * 1.2;
    const mx = Math.cos(angle) * (24 + phase * 12) * u;
    const my = (16 - phase * 58) * u;
    const alpha = Math.sin(phase * Math.PI) * 0.75;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 2 === 0 ? pal.trimColor : pal.glowColor;
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 6 * u;
    ctx.beginPath();
    ctx.arc(mx, my, (1.6 + (1 - phase) * 1.2) * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
