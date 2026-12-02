import { getEvoAppearance, type EvoAppearance, type EvoPalette } from '../core/evoAppearance';
import { getHeroDef, getHeroVisualSpec } from '../core/heroCatalog';
import type { HeroId, SpriteKey } from '../core/types';
import { getSharedSpriteAtlas, type SpriteAtlas } from './SpriteAtlas';

export interface DrawThiefEvoOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  baseSize: number;
  evoLevel: number;
  heroId?: HeroId;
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

export function getThiefSpriteKeyForEvo(evoLevel: number, heroId: HeroId = 'rogue'): SpriteKey {
  return getHeroVisualSpec(heroId, evoLevel).key;
}

export function drawEvolvedThief(opts: DrawThiefEvoOptions): void {
  const {
    ctx,
    x,
    y,
    baseSize,
    evoLevel,
    heroId = 'rogue',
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
  const heroDef = getHeroDef(heroId);
  const pal = app.palette;
  const spec = getHeroVisualSpec(heroId, evoLevel);

  // Class-themed accent glow so non-rogue heroes keep unmistakable dark-fantasy identity
  const classGlow =
    heroId === 'rogue'
      ? pal.glowColor
      : evoLevel >= 51
      ? '#fde047'
      : heroDef.glowColor;

  const isWingedTier = spec.isWinged;
  const scaleMult = compactPortrait
    ? isWingedTier
      ? 1.15
      : 1.08
    : app.scale * (isWingedTier ? 1.18 : 1.05);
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

  // 1. BACK LAYER: Cosmic Godhood Halo (godhoodLevel > 0) + Class Halo (Lv.15+) + Back Orbiting Class Relics
  if (godhoodLevel > 0) {
    drawGodhoodCosmicHalo(ctx, u, t, godhoodLevel, compactPortrait ? 0.72 : 1.0);
  }
  if (app.hasDharmaWheel) {
    drawClassHalo(ctx, u, t, heroId, pal, app.dharmaSpokes, compactPortrait ? 0.74 : 1.0);
  }

  // Orbiting class relics: Gambler & Necro unlock at Lv.6+, Rogue & Berserker at Lv.8+
  const baseOrbitCount =
    heroId === 'gambler' || heroId === 'necromancer'
      ? evoLevel >= 6
        ? Math.min(8, 3 + Math.floor((evoLevel - 6) / 6))
        : 0
      : app.orbitBlades;
  const relicCount = Math.min(10, baseOrbitCount + Math.min(4, godhoodLevel));
  if (relicCount > 0) {
    drawOrbitingClassRelics(ctx, u, t, heroId, pal, relicCount, 'back', compactPortrait ? 0.72 : 1.0);
  }

  // Soft painterly rim light behind character for high-tier presence
  if (evoLevel >= 1 || equipMaskSkin || heroId !== 'rogue') {
    const glowR = drawSize * (evoLevel >= 4 ? 0.56 : 0.46);
    const glowAlpha = evoLevel >= 4 ? '44' : '2c';
    const backGlow = ctx.createRadialGradient(0, -4 * u, 4 * u, 0, -4 * u, glowR);
    backGlow.addColorStop(0, `${equipMaskSkin && evoLevel === 0 ? '#fde047' : classGlow}${glowAlpha}`);
    backGlow.addColorStop(0.65, `${heroDef.accentColor}1a`);
    backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = backGlow;
    ctx.beginPath();
    ctx.arc(0, -4 * u, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. CORE HAND-PAINTED DARK-FANTASY SPRITE (100% Illustrated RGBA PNG, Zero Geometric Cartoons!)
  const spriteImg =
    atlas.getHueVariant(spec.key, spec.hueDeg, spec.satPct, spec.brightPct) ??
    atlas.get(spec.key)?.img ??
    atlas.get(getHeroVisualSpec(heroId, 0).key)?.img ??
    atlas.get('thief_tier_0')?.img ??
    null;

  if (
    spriteImg &&
    (!(spriteImg instanceof HTMLImageElement) || (spriteImg.complete && spriteImg.naturalWidth > 0))
  ) {
    ctx.save();
    if (evoLevel >= 2 || equipMaskSkin) {
      ctx.shadowColor = equipMaskSkin && evoLevel === 0 ? '#facc15' : classGlow;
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
    ctx.strokeStyle = heroId === 'rogue' ? pal.weaponCore : heroDef.accentColor;
    ctx.shadowColor = classGlow;
    ctx.shadowBlur = 10 * u;
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath();
    ctx.arc(14 * u, -2 * u, 24 * u, -0.9, 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // 3. FRONT LAYER: Front Orbiting Class Relics & Delicate Floating Rune Motes (Lv.4+)
  if (relicCount > 0) {
    drawOrbitingClassRelics(ctx, u, t, heroId, pal, relicCount, 'front', compactPortrait ? 0.72 : 1.0);
  }
  if (evoLevel >= 4 && !compactPortrait) {
    drawArcaneMotes(ctx, u, t, app, heroId);
  }

  ctx.restore();
}

/**
 * Cosmic Golden-Violet Godhood Halo behind Hero (神格破界 Lv.1 -> ∞)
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
 * Class-specific rotating halo behind back (Lv.15+)
 */
function drawClassHalo(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  heroId: HeroId,
  pal: EvoPalette,
  spokes: number,
  spread: number
) {
  const rOuter = 44 * u * spread;
  const rInner = 34 * u * spread;
  const cy = -8 * u;

  const primaryStroke =
    heroId === 'gambler'
      ? '#facc15cc'
      : heroId === 'berserker'
      ? '#fb923ccc'
      : heroId === 'necromancer'
      ? '#34d399cc'
      : `${pal.trimColor}aa`;
  const glowCol =
    heroId === 'gambler'
      ? '#eab308'
      : heroId === 'berserker'
      ? '#ef4444'
      : heroId === 'necromancer'
      ? '#10b981'
      : pal.glowColor;

  ctx.save();
  ctx.translate(0, cy);
  ctx.rotate(t * (heroId === 'gambler' ? 0.72 : 0.55));

  ctx.strokeStyle = primaryStroke;
  ctx.shadowColor = glowCol;
  ctx.shadowBlur = 10 * u;
  ctx.lineWidth = 1.9 * u;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${glowCol}88`;
  ctx.lineWidth = 1.2 * u;
  ctx.setLineDash([5 * u, 4 * u]);
  ctx.beginPath();
  ctx.arc(0, 0, rInner, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const count = heroId === 'gambler' ? 12 : spokes;
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    if (heroId === 'gambler') {
      // Brass fate-wheel spokes
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.0 * u;
      ctx.beginPath();
      ctx.moveTo(ca * rInner, sa * rInner);
      ctx.lineTo(ca * rOuter, sa * rOuter);
      ctx.stroke();
    }
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : glowCol;
    ctx.beginPath();
    ctx.arc(ca * rOuter, sa * rOuter, 2.2 * u * spread, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Class-authentic orbiting relics:
 * - rogue: luminous spectral runeblades
 * - gambler: orbiting glowing gold/cyan/crimson tarot cards
 * - berserker: orbiting spinning molten war-axes
 * - necromancer: orbiting glowing emerald-gold soul wisps
 */
function drawOrbitingClassRelics(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  heroId: HeroId,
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
    ctx.scale(depth, depth);
    ctx.globalAlpha = layer === 'back' ? 0.65 : 0.94;

    if (heroId === 'gambler') {
      const cardColors = ['#facc15', '#38bdf8', '#fb7185'];
      const col = cardColors[i % 3];
      ctx.rotate(Math.cos(a) * 0.3);
      ctx.shadowColor = col;
      ctx.shadowBlur = 9 * u;
      ctx.fillStyle = '#141124';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4 * u;
      ctx.fillRect(-4.2 * u, -6.4 * u, 8.4 * u, 12.8 * u);
      ctx.strokeRect(-4.2 * u, -6.4 * u, 8.4 * u, 12.8 * u);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 1.9 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (heroId === 'berserker') {
      ctx.rotate(t * 7 + i);
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 9 * u;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-1.2 * u, -7 * u, 2.4 * u, 14 * u);
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.9 * u;
      ctx.beginPath();
      ctx.moveTo(0, -6 * u);
      ctx.quadraticCurveTo(7.5 * u, -2 * u, 4.5 * u, 4 * u);
      ctx.lineTo(0, 2 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (heroId === 'necromancer') {
      const pulse = 1 + Math.sin(t * 8 + i) * 0.18;
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 11 * u;
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2 * u * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ecfdf5';
      ctx.beginPath();
      ctx.arc(0, -1 * u, 2.0 * u, 0, Math.PI * 2);
      ctx.fill();
      // Tiny dark-gold skull eye glints
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(-1.6 * u, -0.5 * u, 1.0 * u, 1.2 * u);
      ctx.fillRect(0.6 * u, -0.5 * u, 1.0 * u, 1.2 * u);
    } else {
      ctx.rotate(Math.cos(a) * 0.25);
      ctx.shadowColor = pal.glowColor;
      ctx.shadowBlur = 9 * u;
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
    }

    ctx.restore();
  }
  ctx.restore();
}

/**
 * Subtle rising dark-fantasy embers / arcane sparks around Lv.4+ evolved forms
 */
function drawArcaneMotes(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  app: EvoAppearance,
  heroId: HeroId
) {
  const pal = app.palette;
  const heroDef = getHeroDef(heroId);
  const c1 = heroId === 'rogue' ? pal.trimColor : heroDef.accentColor;
  const c2 = heroId === 'rogue' ? pal.glowColor : heroDef.glowColor;
  const count = app.evoLevel >= 15 ? 6 : 4;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const phase = (t * 0.9 + i / count) % 1;
    const angle = i * 1.9 + t * 1.2;
    const mx = Math.cos(angle) * (24 + phase * 12) * u;
    const my = (16 - phase * 58) * u;
    const alpha = Math.sin(phase * Math.PI) * 0.75;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.shadowColor = c2;
    ctx.shadowBlur = 6 * u;
    ctx.beginPath();
    ctx.arc(mx, my, (1.6 + (1 - phase) * 1.2) * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
