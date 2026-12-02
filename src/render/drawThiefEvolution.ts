import {
  getEvoAppearance,
  type AuraParticleType,
  type EvoAppearance,
  type EvoPalette,
  type ShoulderType,
  type WeaponType,
  type WingProfile,
} from '../core/evoAppearance';

export interface DrawThiefEvoOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  baseSize: number;
  evoLevel: number;
  equipMaskSkin?: boolean;
  facing?: 1 | -1;
  animClock: number;
  attackProgress?: number; // 0..1
  squashX?: number;
  squashY?: number;
  baseSpriteImg?: HTMLImageElement | null;
  compactPortrait?: boolean;
}

// Shared singleton base image + offscreen color-tinted sprite cache (0-GC at 60fps)
let sharedBaseImg: HTMLImageElement | null = null;
let sharedBaseLoaded = false;
const tintedSpriteCache = new Map<string, HTMLCanvasElement>();

function getSharedBaseSprite(provided?: HTMLImageElement | null): HTMLImageElement | null {
  if (provided && provided.complete && provided.naturalWidth > 0) {
    return provided;
  }
  if (!sharedBaseImg && typeof Image !== 'undefined') {
    sharedBaseImg = new Image();
    sharedBaseImg.onload = () => {
      sharedBaseLoaded = true;
      tintedSpriteCache.clear();
    };
    sharedBaseImg.src = `${import.meta.env.BASE_URL}assets/sprites/thief_base.png`;
  }
  if (sharedBaseImg && (sharedBaseLoaded || (sharedBaseImg.complete && sharedBaseImg.naturalWidth > 0))) {
    return sharedBaseImg;
  }
  return null;
}

function getTintedBaseSprite(img: HTMLImageElement, palette: EvoPalette, evoLevel: number): HTMLCanvasElement | HTMLImageElement {
  if (evoLevel === 0) return img;
  const key = `${palette.id}_${evoLevel >= 5 ? 'hi' : 'lo'}`;
  const cached = tintedSpriteCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  const w = Math.min(256, img.naturalWidth || 256);
  const h = Math.min(256, img.naturalHeight || 256);
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return img;

  // Draw base sprite
  g.drawImage(img, 0, 0, w, h);

  // Recolor dark-brown base into vibrant level-themed palette while keeping hand-drawn shading
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = palette.armorPrimary;
  g.globalAlpha = 0.62;
  g.fillRect(0, 0, w, h);

  // Add subtle upper rim highlight so colors never look muddy
  const rimGrad = g.createLinearGradient(0, 0, 0, h);
  rimGrad.addColorStop(0, palette.trimColor);
  rimGrad.addColorStop(0.55, palette.armorSecondary);
  rimGrad.addColorStop(1, palette.armorDark);
  g.fillStyle = rimGrad;
  g.globalAlpha = 0.34;
  g.fillRect(0, 0, w, h);

  tintedSpriteCache.set(key, c);
  return c;
}

export function drawEvolvedThief(opts: DrawThiefEvoOptions): void {
  const {
    ctx,
    x,
    y,
    baseSize,
    evoLevel,
    equipMaskSkin = false,
    facing = 1,
    animClock: t,
    attackProgress = 0,
    squashX = 1,
    squashY = 1,
    baseSpriteImg,
    compactPortrait = false,
  } = opts;

  const app = getEvoAppearance(evoLevel);
  const pal = app.palette;
  const scaleMult = compactPortrait ? 1.0 : app.scale;
  const size = baseSize * scaleMult;
  const u = size / 86; // Normalized unit (86px reference character)
  const wingSpread = compactPortrait ? 0.78 : 1.0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * squashX, squashY);

  // 1. BACK LAYER: Dharma Wheel (Lv.15+), Back Orbiting Swords (Lv.8+), Cloak / Wings
  if (app.hasDharmaWheel) {
    drawDharmaWheel(ctx, u, t, pal, app.dharmaSpokes, compactPortrait ? 0.82 : 1.0);
  }
  if (app.orbitBlades > 0) {
    drawOrbitBlades(ctx, u, t, pal, app.orbitBlades, 'back', compactPortrait ? 0.8 : 1.0);
  }
  drawBackAttachment(ctx, u, t, app, wingSpread);

  // 2. CORE BODY: Tinted base sprite + high-contrast armored cuirass, colored hood & glowing eyes
  const spriteImg = getSharedBaseSprite(baseSpriteImg);
  if (spriteImg) {
    const drawImg = getTintedBaseSprite(spriteImg, pal, evoLevel);
    const spSize = evoLevel === 0 ? size * 0.96 : size * 0.88;
    ctx.save();
    if (evoLevel >= 1) {
      ctx.shadowColor = pal.glowColor;
      ctx.shadowBlur = Math.min(14, (4 + evoLevel * 0.3) * u);
    }
    ctx.drawImage(drawImg, -spSize * 0.5, -spSize * 0.46, spSize, spSize);
    ctx.restore();
  } else {
    // Crisp fallback heroic silhouette while image loads
    drawProceduralBodyBase(ctx, u, pal, evoLevel);
  }

  // Vivid cel-shaded armored torso overlay + colored hood rim + glowing eyes (ensures Lv.1+ never look muddy!)
  drawArmoredTorsoAndFace(ctx, u, t, app, equipMaskSkin);

  // 3. SHOULDER PAULDRONS
  if (app.shoulderType !== 'none') {
    drawShoulders(ctx, u, pal, app.shoulderType);
  }

  // 4. HEAD HALO (Lv.8+) + HEADGEAR / MASK / CROWN
  if (app.hasHeadHalo) {
    drawHeadHalo(ctx, u, t, pal, evoLevel);
  }
  drawHeadgear(ctx, u, t, app, equipMaskSkin);

  // 5. DUAL WEAPONS IN HANDS (Animated with attack swing!)
  drawDualWeapons(ctx, u, t, app.weaponType, pal, attackProgress, compactPortrait ? 0.88 : 1.0);

  // 6. FRONT LAYER: Front Orbiting Swords + Body Aura Particles
  if (app.orbitBlades > 0) {
    drawOrbitBlades(ctx, u, t, pal, app.orbitBlades, 'front', compactPortrait ? 0.8 : 1.0);
  }
  if (app.auraParticleType !== 'none') {
    drawAuraParticles(ctx, u, t, pal, app.auraParticleType, compactPortrait ? 0.8 : 1.0);
  }

  ctx.restore();
}

// ============================================================================
// 1. Dharma Wheel (Lv.15..51 rotating sacred ring behind character)
// ============================================================================
function drawDharmaWheel(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  pal: EvoPalette,
  spokes: number,
  spread: number
) {
  const rOuter = 44 * u * spread;
  const rInner = 33 * u * spread;
  const cy = -10 * u;

  ctx.save();
  ctx.translate(0, cy);
  ctx.rotate(t * 0.9);

  // Soft outer halo glow
  const glow = ctx.createRadialGradient(0, 0, rInner * 0.6, 0, 0, rOuter * 1.25);
  glow.addColorStop(0, `${pal.glowColor}00`);
  glow.addColorStop(0.7, `${pal.glowColor}44`);
  glow.addColorStop(1, `${pal.glowColor}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter * 1.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pal.trimColor;
  ctx.shadowColor = pal.glowColor;
  ctx.shadowBlur = 10 * u;
  ctx.lineWidth = 2.6 * u;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = pal.armorPrimary;
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.arc(0, 0, rInner, 0, Math.PI * 2);
  ctx.stroke();

  // Radial spokes + diamond nodes
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(ca * rInner, sa * rInner);
    ctx.lineTo(ca * (rOuter + 5 * u * spread), sa * (rOuter + 5 * u * spread));
    ctx.stroke();

    // Glowing orb bead on outer rim
    ctx.fillStyle = i % 2 === 0 ? pal.eyeColor : pal.armorPrimary;
    ctx.beginPath();
    ctx.arc(ca * rOuter, sa * rOuter, 2.8 * u * spread, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// 2. Back Attachments: Cloak -> Twin Scarf -> Frost Mantle -> Wings (2 / 4 / 6)
// ============================================================================
function drawBackAttachment(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  app: EvoAppearance,
  spread: number
) {
  const { backType, wingProfile, palette: pal } = app;
  if (backType === 'none') return;

  ctx.save();
  if (backType === 'flowing_cape') {
    // Lv.1: Dynamic waving emerald/themed cloth cape billowing behind hero
    const wave1 = Math.sin(t * 5.2) * 5 * u;
    const wave2 = Math.cos(t * 4.4) * 4 * u;
    ctx.fillStyle = pal.capePrimary;
    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 2.0 * u;
    ctx.beginPath();
    ctx.moveTo(-14 * u, -14 * u);
    ctx.quadraticCurveTo(-30 * u * spread + wave1 * 0.5, 4 * u, -38 * u * spread + wave1, 28 * u);
    ctx.lineTo(-16 * u + wave2, 24 * u);
    ctx.lineTo(-4 * u + wave1 * 0.4, 30 * u);
    ctx.lineTo(18 * u * spread + wave2 * 0.5, 24 * u);
    ctx.quadraticCurveTo(22 * u * spread, 4 * u, 14 * u, -14 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vivid inner trim stripe along cape hem
    ctx.strokeStyle = pal.capeSecondary;
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath();
    ctx.moveTo(-34 * u * spread + wave1, 24 * u);
    ctx.lineTo(-16 * u + wave2, 20 * u);
    ctx.lineTo(-4 * u + wave1 * 0.4, 26 * u);
    ctx.lineTo(15 * u * spread + wave2 * 0.5, 20 * u);
    ctx.stroke();
  } else if (backType === 'twin_scarf_cape') {
    // Lv.2: Crimson twin swallowtail ribbons whipping wildly behind shoulders
    for (const dir of [-1, 1]) {
      const ph = dir === -1 ? 0 : 1.7;
      const w1 = Math.sin(t * 6.5 + ph) * 6 * u;
      const w2 = Math.cos(t * 5.8 + ph) * 5 * u;
      ctx.fillStyle = dir === -1 ? pal.capePrimary : pal.armorPrimary;
      ctx.strokeStyle = '#09080f';
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.moveTo(dir * 8 * u, -15 * u);
      ctx.quadraticCurveTo(
        dir * 28 * u * spread + w1 * 0.5,
        -6 * u + w2 * 0.4,
        dir * 42 * u * spread + w1,
        14 * u + w2
      );
      ctx.lineTo(dir * 32 * u * spread + w1, 22 * u + w2);
      ctx.lineTo(dir * 36 * u * spread + w1 * 0.8, 12 * u + w2 * 0.5);
      ctx.quadraticCurveTo(dir * 20 * u * spread, 2 * u, dir * 6 * u, -4 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden ribbon edge
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(dir * 9 * u, -12 * u);
      ctx.quadraticCurveTo(
        dir * 26 * u * spread + w1 * 0.5,
        -4 * u + w2 * 0.4,
        dir * 39 * u * spread + w1,
        14 * u + w2
      );
      ctx.stroke();
    }
  } else if (backType === 'frost_mantle') {
    // Lv.3: Jagged crystalline frost mantle & tall spiky ice collar
    const pulse = 1 + Math.sin(t * 4) * 0.04;
    ctx.fillStyle = pal.capePrimary;
    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.moveTo(-16 * u, -14 * u);
    ctx.lineTo(-34 * u * spread, 22 * u);
    ctx.lineTo(-10 * u, 28 * u);
    ctx.lineTo(14 * u, 26 * u);
    ctx.lineTo(30 * u * spread, 20 * u);
    ctx.lineTo(16 * u, -14 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5 tall jagged crystal ice spires fanning behind shoulders
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 8 * u;
    for (let k = -2; k <= 2; k++) {
      const ang = k * 0.38;
      const len = (28 - Math.abs(k) * 3) * u * spread * pulse;
      ctx.save();
      ctx.translate(k * 7 * u, -14 * u);
      ctx.rotate(ang);
      ctx.fillStyle = k % 2 === 0 ? pal.capeSecondary : pal.armorPrimary;
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(-4.5 * u, 4 * u);
      ctx.lineTo(0, -len);
      ctx.lineTo(4.5 * u, 4 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (backType === 'energy_wings') {
    drawWingPair(ctx, u, t, pal, 'blade', 1.0 * spread, -10 * u, 0);
  } else if (backType === 'seraph_wings') {
    drawWingPair(ctx, u, t, pal, 'seraph', 1.12 * spread, -11 * u, 0);
  } else if (backType === 'demon_wings') {
    drawWingPair(ctx, u, t, pal, 'demon', 1.12 * spread, -10 * u, 0);
  } else if (backType === 'dragon_wings') {
    drawWingPair(ctx, u, t, pal, 'dragon', 1.18 * spread, -10 * u, 0);
  } else if (backType === 'quad_wings') {
    // Upper grand pair + lower secondary pair
    drawWingPair(ctx, u, t, pal, wingProfile, 1.15 * spread, -14 * u, -0.18);
    drawWingPair(ctx, u, t + 0.6, pal, wingProfile === 'demon' ? 'blade' : wingProfile, 0.82 * spread, -1 * u, 0.36);
  } else if (backType === 'six_wings_dharma') {
    // Six-wing supreme god-demon array: upper + mid + lower pairs
    drawWingPair(ctx, u, t, pal, wingProfile, 1.22 * spread, -17 * u, -0.26);
    drawWingPair(ctx, u, t + 0.45, pal, wingProfile, 1.02 * spread, -7 * u, 0.08);
    drawWingPair(ctx, u, t + 0.9, pal, 'blade', 0.78 * spread, 4 * u, 0.44);
  }
  ctx.restore();
}

function drawWingPair(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  pal: EvoPalette,
  profile: WingProfile,
  scale: number,
  anchorY: number,
  tiltOffset: number
) {
  const flap = Math.sin(t * 5.2) * 0.16;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 9 * u, anchorY);
    ctx.scale(side, 1);
    ctx.rotate(tiltOffset + flap);

    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 9 * u;

    if (profile === 'seraph' || profile === 'feathered') {
      // Multi-feather radiant angel/phoenix wing
      const feathers = profile === 'seraph' ? 5 : 4;
      for (let f = 0; f < feathers; f++) {
        const frac = f / (feathers - 1);
        const len = (42 - f * 5.5) * u * scale;
        const ang = -0.52 + frac * 0.92;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = f % 2 === 0 ? pal.capeSecondary : pal.armorPrimary;
        ctx.strokeStyle = '#0b0a12';
        ctx.lineWidth = 1.4 * u;
        ctx.beginPath();
        ctx.moveTo(0, -2.5 * u);
        ctx.quadraticCurveTo(len * 0.55, -7 * u * scale, len, 0);
        ctx.quadraticCurveTo(len * 0.55, 5.5 * u * scale, 0, 2.5 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bright feather quill highlight
        ctx.strokeStyle = pal.trimColor;
        ctx.lineWidth = 1.0 * u;
        ctx.beginPath();
        ctx.moveTo(2 * u, 0);
        ctx.lineTo(len * 0.85, 0);
        ctx.stroke();
        ctx.restore();
      }
    } else if (profile === 'blade' || profile === 'crystal') {
      // Sleek floating plasma/crystal wing blades
      const blades = 4;
      for (let b = 0; b < blades; b++) {
        const ang = -0.58 + b * 0.34;
        const len = (43 - b * 5) * u * scale;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = b === 0 ? pal.trimColor : b % 2 === 1 ? pal.capeSecondary : pal.armorPrimary;
        ctx.strokeStyle = '#09080f';
        ctx.lineWidth = 1.4 * u;
        ctx.beginPath();
        ctx.moveTo(4 * u, 0);
        ctx.lineTo(len * 0.38, -5.2 * u * scale);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.38, 4.2 * u * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (profile === 'demon') {
      // Jagged bat-like abyssal demon wing with hooked bone rib
      ctx.fillStyle = pal.capePrimary;
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(22 * u * scale, -24 * u * scale);
      ctx.lineTo(44 * u * scale, -18 * u * scale);
      ctx.quadraticCurveTo(32 * u * scale, -6 * u * scale, 39 * u * scale, 4 * u * scale);
      ctx.quadraticCurveTo(25 * u * scale, 2 * u * scale, 28 * u * scale, 14 * u * scale);
      ctx.quadraticCurveTo(14 * u * scale, 8 * u * scale, 2 * u, 10 * u * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing inner veins
      ctx.strokeStyle = pal.capeSecondary;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(22 * u * scale, -22 * u * scale);
      ctx.lineTo(42 * u * scale, -17 * u * scale);
      ctx.moveTo(22 * u * scale, -22 * u * scale);
      ctx.lineTo(36 * u * scale, 3 * u * scale);
      ctx.moveTo(22 * u * scale, -22 * u * scale);
      ctx.lineTo(26 * u * scale, 12 * u * scale);
      ctx.stroke();
    } else {
      // Dragon bone massive wing with top claw spur & bright inner membrane
      ctx.fillStyle = pal.armorPrimary;
      ctx.strokeStyle = '#09080f';
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18 * u * scale, -26 * u * scale);
      ctx.lineTo(23 * u * scale, -32 * u * scale); // claw spur
      ctx.lineTo(26 * u * scale, -22 * u * scale);
      ctx.lineTo(48 * u * scale, -20 * u * scale);
      ctx.lineTo(38 * u * scale, -2 * u * scale);
      ctx.lineTo(42 * u * scale, 10 * u * scale);
      ctx.lineTo(24 * u * scale, 8 * u * scale);
      ctx.lineTo(20 * u * scale, 18 * u * scale);
      ctx.lineTo(4 * u, 10 * u * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden bone ridge
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 2.2 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(19 * u * scale, -25 * u * scale);
      ctx.lineTo(46 * u * scale, -19 * u * scale);
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ============================================================================
// 3. Fallback Body + Crisp Armored Torso Overlay & Glowing Assassin Eyes
// ============================================================================
function drawProceduralBodyBase(ctx: CanvasRenderingContext2D, u: number, pal: EvoPalette, evoLevel: number) {
  ctx.save();
  // Legs / boots
  ctx.fillStyle = pal.armorDark;
  ctx.strokeStyle = '#09080f';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.roundRect(-13 * u, 10 * u, 10 * u, 18 * u, 3 * u);
  ctx.roundRect(3 * u, 10 * u, 10 * u, 18 * u, 3 * u);
  ctx.fill();
  ctx.stroke();

  // Torso tunic
  ctx.fillStyle = evoLevel === 0 ? '#475569' : pal.armorPrimary;
  ctx.beginPath();
  ctx.roundRect(-15 * u, -14 * u, 30 * u, 26 * u, 7 * u);
  ctx.fill();
  ctx.stroke();

  // Hooded head
  ctx.fillStyle = evoLevel === 0 ? '#334155' : pal.capePrimary;
  ctx.beginPath();
  ctx.arc(0, -21 * u, 13 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawArmoredTorsoAndFace(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  app: EvoAppearance,
  equipMaskSkin: boolean
) {
  const { evoLevel, palette: pal } = app;
  ctx.save();

  if (evoLevel >= 1) {
    // 1. Vivid Armored Cuirass / Chestplate (guarantees bright per-level armor color!)
    ctx.fillStyle = pal.armorPrimary;
    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 1.9 * u;
    ctx.beginPath();
    ctx.moveTo(-13 * u, -9 * u);
    ctx.lineTo(13 * u, -9 * u);
    ctx.lineTo(10 * u, 11 * u);
    ctx.lineTo(0, 15 * u);
    ctx.lineTo(-10 * u, 11 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Secondary chest V-plate & metallic trim
    ctx.fillStyle = pal.armorSecondary;
    ctx.beginPath();
    ctx.moveTo(-10 * u, -7 * u);
    ctx.lineTo(10 * u, -7 * u);
    ctx.lineTo(0, 5 * u);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(-11 * u, -7 * u);
    ctx.lineTo(0, 6 * u);
    ctx.lineTo(11 * u, -7 * u);
    ctx.stroke();

    // Glowing Chest Core Gem
    const gemPulse = 0.85 + Math.sin(t * 6) * 0.15;
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 8 * u;
    ctx.fillStyle = pal.eyeColor;
    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 1.1 * u;
    ctx.beginPath();
    ctx.moveTo(0, -5.5 * u * gemPulse);
    ctx.lineTo(4.2 * u * gemPulse, -0.5 * u);
    ctx.lineTo(0, 4.5 * u * gemPulse);
    ctx.lineTo(-4.2 * u * gemPulse, -0.5 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Metallic War Belt & Buckle
    ctx.fillStyle = pal.armorDark;
    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.4 * u;
    ctx.fillRect(-11 * u, 9 * u, 22 * u, 4.5 * u);
    ctx.strokeRect(-11 * u, 9 * u, 22 * u, 4.5 * u);
    ctx.fillStyle = pal.trimColor;
    ctx.fillRect(-3.2 * u, 8.2 * u, 6.4 * u, 6 * u);

    // 2. Vivid Colored Hood / Mantle Collar around Head
    ctx.fillStyle = pal.capePrimary;
    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.arc(1 * u, -21 * u, 13.5 * u, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(13 * u, -12 * u);
    ctx.quadraticCurveTo(1 * u, -7 * u, -12 * u, -12 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright colored hood trim rim
    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.arc(1 * u, -21 * u, 12.2 * u, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // Dark recessed shadow face inside hood
    ctx.fillStyle = '#0d0c16';
    ctx.beginPath();
    ctx.ellipse(2 * u, -19 * u, 8.5 * u, 7.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Piercing Glowing Eyes (always readable, colored in level's eyeColor!)
  if (evoLevel >= 1 || equipMaskSkin) {
    ctx.save();
    ctx.fillStyle = pal.eyeColor;
    ctx.shadowColor = pal.eyeColor;
    ctx.shadowBlur = 6 * u;
    // Left eye
    ctx.beginPath();
    ctx.ellipse(-1.2 * u, -20.5 * u, 2.3 * u, 1.3 * u, 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Right eye
    ctx.beginPath();
    ctx.ellipse(5.8 * u, -20.5 * u, 2.3 * u, 1.3 * u, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// 4. Shoulder Pauldrons
// ============================================================================
function drawShoulders(ctx: CanvasRenderingContext2D, u: number, pal: EvoPalette, type: ShoulderType) {
  ctx.save();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 15 * u, -8.5 * u);
    ctx.scale(side, 1);

    ctx.fillStyle = pal.armorPrimary;
    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 1.6 * u;

    if (type === 'leather_pads') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * u, 5.5 * u, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.2 * u;
      ctx.stroke();
    } else if (type === 'spiked_pauldrons') {
      ctx.beginPath();
      ctx.arc(0, 1 * u, 7.5 * u, Math.PI * 0.9, Math.PI * 2.1);
      ctx.lineTo(7 * u, 5 * u);
      ctx.lineTo(-6 * u, 5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Twin metallic spikes
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(-1 * u, -5 * u);
      ctx.lineTo(3 * u, -13 * u);
      ctx.lineTo(4.5 * u, -4 * u);
      ctx.moveTo(4 * u, -2 * u);
      ctx.lineTo(12 * u, -7 * u);
      ctx.lineTo(6.5 * u, 2 * u);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'crystal_pauldrons') {
      ctx.fillStyle = pal.capeSecondary;
      ctx.beginPath();
      ctx.moveTo(-6 * u, 4 * u);
      ctx.lineTo(-3 * u, -8 * u);
      ctx.lineTo(4 * u, -13 * u);
      ctx.lineTo(10 * u, -4 * u);
      ctx.lineTo(7 * u, 5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.2 * u;
      ctx.stroke();
    } else if (type === 'winged_pauldrons') {
      ctx.beginPath();
      ctx.moveTo(-5 * u, 4 * u);
      ctx.lineTo(-3 * u, -6 * u);
      ctx.lineTo(13 * u, -12 * u);
      ctx.lineTo(9 * u, -2 * u);
      ctx.lineTo(12 * u, 3 * u);
      ctx.lineTo(4 * u, 5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.arc(1 * u, -1 * u, 2.3 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'dragon_pauldrons') {
      ctx.fillStyle = pal.armorSecondary;
      ctx.beginPath();
      ctx.moveTo(-6 * u, 5 * u);
      ctx.quadraticCurveTo(0, -10 * u, 13 * u, -11 * u);
      ctx.lineTo(8 * u, 1 * u);
      ctx.lineTo(10 * u, 6 * u);
      ctx.lineTo(-6 * u, 5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.4 * u;
      ctx.stroke();
    } else {
      // celestial_pauldrons: layered gold-rimmed haloed shoulder plate
      ctx.shadowColor = pal.glowColor;
      ctx.shadowBlur = 6 * u;
      ctx.beginPath();
      ctx.moveTo(-6 * u, 5 * u);
      ctx.lineTo(-4 * u, -7 * u);
      ctx.lineTo(6 * u, -11 * u);
      ctx.lineTo(12 * u, -3 * u);
      ctx.lineTo(7 * u, 6 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.6 * u;
      ctx.stroke();
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.arc(2 * u, -2 * u, 2.6 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================================
// 5. Head Halo (Lv.8+) & 12 Distinct Headgear / Mask / Crown Silhouettes
// ============================================================================
function drawHeadHalo(ctx: CanvasRenderingContext2D, u: number, t: number, pal: EvoPalette, evoLevel: number) {
  ctx.save();
  ctx.translate(1 * u, -31 * u + Math.sin(t * 4) * 1.2 * u);
  ctx.scale(1, 0.36);
  ctx.strokeStyle = pal.trimColor;
  ctx.shadowColor = pal.glowColor;
  ctx.shadowBlur = 9 * u;
  ctx.lineWidth = (evoLevel >= 20 ? 3.2 : 2.4) * u;
  ctx.beginPath();
  ctx.arc(0, 0, (17 + Math.min(6, (evoLevel - 8) * 0.2)) * u, 0, Math.PI * 2);
  ctx.stroke();

  if (evoLevel >= 20) {
    ctx.strokeStyle = pal.armorPrimary;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * u, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeadgear(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  app: EvoAppearance,
  equipMaskSkin: boolean
) {
  const { headgearType, palette: pal } = app;
  const hx = 1 * u;
  const hy = -23 * u;

  ctx.save();
  ctx.translate(hx, hy);

  if (headgearType === 'shadow_hood') {
    if (equipMaskSkin) {
      // Subtle golden mask trim when archive mask skin active at Lv.0
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.arc(1 * u, 3 * u, 6.5 * u, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#09080f';
  ctx.lineWidth = 1.6 * u;

  if (headgearType === 'emerald_goggles') {
    // Lv.1: Glowing emerald night-vision goggles + silver wolf half-mask
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-7 * u, 4 * u);
    ctx.lineTo(1 * u, 11 * u);
    ctx.lineTo(9 * u, 4 * u);
    ctx.lineTo(7 * u, 1 * u);
    ctx.lineTo(-5 * u, 1 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin glowing goggle lenses on forehead
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-11 * u, -6 * u, 22 * u, 4 * u);
    for (const gx of [-4.2 * u, 4.8 * u]) {
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.arc(gx, -4 * u, 4.4 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.fillStyle = pal.glowColor;
      ctx.shadowColor = pal.glowColor;
      ctx.shadowBlur = 7 * u;
      ctx.beginPath();
      ctx.arc(gx, -4 * u, 2.8 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (headgearType === 'oni_mask') {
    // Lv.2: Fierce Crimson Shura Oni Mask + Twin Curved Horns
    ctx.fillStyle = pal.armorPrimary;
    ctx.beginPath();
    ctx.moveTo(-9 * u, -3 * u);
    ctx.lineTo(10 * u, -3 * u);
    ctx.lineTo(8 * u, 10 * u);
    ctx.lineTo(1 * u, 12.5 * u);
    ctx.lineTo(-7 * u, 10 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce golden fangs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-4 * u, 8 * u);
    ctx.lineTo(-2.5 * u, 4.5 * u);
    ctx.lineTo(-1 * u, 8 * u);
    ctx.moveTo(3 * u, 8 * u);
    ctx.lineTo(4.5 * u, 4.5 * u);
    ctx.lineTo(6 * u, 8 * u);
    ctx.fill();

    // Curved red-gold Oni horns
    for (const side of [-1, 1]) {
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(side * 6 * u, -8 * u);
      ctx.quadraticCurveTo(side * 15 * u, -15 * u, side * 11 * u, -24 * u);
      ctx.quadraticCurveTo(side * 8 * u, -16 * u, side * 2 * u, -10 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (headgearType === 'frost_crown') {
    // Lv.3: Tall Three-Pronged Crystalline Ice Crown
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 9 * u;
    ctx.fillStyle = pal.capeSecondary;
    ctx.beginPath();
    ctx.moveTo(-12 * u, -7 * u);
    ctx.lineTo(-14 * u, -20 * u);
    ctx.lineTo(-6 * u, -13 * u);
    ctx.lineTo(0, -27 * u);
    ctx.lineTo(6 * u, -13 * u);
    ctx.lineTo(14 * u, -20 * u);
    ctx.lineTo(12 * u, -7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -24 * u);
    ctx.lineTo(3 * u, -14 * u);
    ctx.lineTo(0, -10 * u);
    ctx.lineTo(-3 * u, -14 * u);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (headgearType === 'thunder_helm') {
    // Lv.4: Winged Thunder-Eagle Battle Helm
    ctx.fillStyle = pal.armorPrimary;
    ctx.beginPath();
    ctx.arc(0, -4 * u, 12.5 * u, Math.PI, 0);
    ctx.lineTo(11 * u, 2 * u);
    ctx.lineTo(0, -1 * u);
    ctx.lineTo(-11 * u, 2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sweeping electric helm wings on both temples
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 8 * u;
    for (const side of [-1, 1]) {
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(side * 10 * u, -6 * u);
      ctx.lineTo(side * 24 * u, -21 * u);
      ctx.lineTo(side * 17 * u, -11 * u);
      ctx.lineTo(side * 22 * u, -10 * u);
      ctx.lineTo(side * 11 * u, -1 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (headgearType === 'solar_diadem') {
    // Lv.5: Radiant Golden Sunburst God-Crown
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 10 * u;
    ctx.fillStyle = pal.trimColor;
    ctx.beginPath();
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.36;
      const rTip = (i === 0 ? 25 : Math.abs(i) === 1 ? 21 : 17) * u;
      const rBase = 11 * u;
      const x1 = Math.cos(a - 0.14) * rBase;
      const y1 = Math.sin(a - 0.14) * rBase - 1 * u;
      const xt = Math.cos(a) * rTip;
      const yt = Math.sin(a) * rTip - 1 * u;
      const x2 = Math.cos(a + 0.14) * rBase;
      const y2 = Math.sin(a + 0.14) * rBase - 1 * u;
      if (i === -3) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(xt, yt);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center blazing sun gem
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -13 * u, 3.6 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (headgearType === 'reaper_crown') {
    // Lv.6: Abyssal Skull-King Crown with Bone Spires
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-12 * u, -6 * u);
    ctx.lineTo(-14 * u, -21 * u);
    ctx.lineTo(-5 * u, -14 * u);
    ctx.lineTo(0, -25 * u);
    ctx.lineTo(5 * u, -14 * u);
    ctx.lineTo(14 * u, -21 * u);
    ctx.lineTo(12 * u, -6 * u);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.6 * u;
    ctx.stroke();

    // Miniature glowing skull emblem on brow
    ctx.fillStyle = pal.trimColor;
    ctx.beginPath();
    ctx.arc(0, -12 * u, 4.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09080f';
    ctx.beginPath();
    ctx.arc(-1.5 * u, -12.5 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.arc(1.5 * u, -12.5 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgearType === 'dragon_horns') {
    // Lv.7: Sweeping Giant Dragon Horns + Scaled Brow Plate
    ctx.fillStyle = pal.armorPrimary;
    ctx.beginPath();
    ctx.moveTo(-11 * u, -5 * u);
    ctx.lineTo(0, -13 * u);
    ctx.lineTo(11 * u, -5 * u);
    ctx.lineTo(0, -2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(side * 8 * u, -8 * u);
      ctx.bezierCurveTo(side * 22 * u, -10 * u, side * 26 * u, -22 * u, side * 16 * u, -29 * u);
      ctx.bezierCurveTo(side * 19 * u, -20 * u, side * 15 * u, -14 * u, side * 5 * u, -11 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (headgearType === 'star_halo_crown') {
    // Lv.8+: Floating Star-Crested Diadem with Orbiting Star Gem
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 10 * u;
    ctx.fillStyle = pal.armorPrimary;
    ctx.beginPath();
    ctx.moveTo(-12 * u, -7 * u);
    ctx.lineTo(-9 * u, -17 * u);
    ctx.lineTo(-3 * u, -12 * u);
    ctx.lineTo(0, -22 * u);
    ctx.lineTo(3 * u, -12 * u);
    ctx.lineTo(9 * u, -17 * u);
    ctx.lineTo(12 * u, -7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating spinning 4-point star above crown
    const sy = -27 * u + Math.sin(t * 5) * 2 * u;
    drawStar4(ctx, 0, sy, 5.5 * u, pal.eyeColor, pal.glowColor);
    ctx.restore();
  } else if (headgearType === 'demon_lord_horns') {
    // Lv.9+: Massive Multi-Tined Abyssal Demon Lord Horns + Burning Core
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 10 * u;
    for (const side of [-1, 1]) {
      ctx.fillStyle = pal.armorSecondary;
      ctx.beginPath();
      ctx.moveTo(side * 7 * u, -8 * u);
      ctx.lineTo(side * 24 * u, -18 * u);
      ctx.lineTo(side * 18 * u, -28 * u);
      ctx.lineTo(side * 16 * u, -20 * u);
      ctx.lineTo(side * 26 * u, -30 * u);
      ctx.lineTo(side * 11 * u, -15 * u);
      ctx.lineTo(side * 4 * u, -11 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Blazing forehead diamond
    ctx.fillStyle = pal.eyeColor;
    ctx.beginPath();
    ctx.moveTo(0, -19 * u);
    ctx.lineTo(4.5 * u, -11 * u);
    ctx.lineTo(0, -5 * u);
    ctx.lineTo(-4.5 * u, -11 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (headgearType === 'celestial_tiara') {
    // Lv.10+: Multi-Pronged Thunder-Emperor Tiara + Floating Prism Shards
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 10 * u;
    ctx.fillStyle = pal.trimColor;
    ctx.beginPath();
    ctx.moveTo(-14 * u, -7 * u);
    ctx.lineTo(-17 * u, -19 * u);
    ctx.lineTo(-8 * u, -14 * u);
    ctx.lineTo(-5 * u, -24 * u);
    ctx.lineTo(0, -17 * u);
    ctx.lineTo(5 * u, -24 * u);
    ctx.lineTo(8 * u, -14 * u);
    ctx.lineTo(17 * u, -19 * u);
    ctx.lineTo(14 * u, -7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating hovering crystal diamond in middle
    const fy = -27 * u + Math.cos(t * 6) * 2 * u;
    ctx.fillStyle = pal.armorPrimary;
    ctx.beginPath();
    ctx.moveTo(0, fy - 5 * u);
    ctx.lineTo(4 * u, fy);
    ctx.lineTo(0, fy + 5 * u);
    ctx.lineTo(-4 * u, fy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // supreme_god_crown: Grand 5-Spire God-Emperor Crown + Twin Crown Jewels
    ctx.save();
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 14 * u;
    ctx.fillStyle = pal.armorPrimary;
    ctx.beginPath();
    ctx.moveTo(-15 * u, -7 * u);
    ctx.lineTo(-20 * u, -21 * u);
    ctx.lineTo(-10 * u, -15 * u);
    ctx.lineTo(-8 * u, -27 * u);
    ctx.lineTo(-3 * u, -17 * u);
    ctx.lineTo(0, -33 * u);
    ctx.lineTo(3 * u, -17 * u);
    ctx.lineTo(8 * u, -27 * u);
    ctx.lineTo(10 * u, -15 * u);
    ctx.lineTo(20 * u, -21 * u);
    ctx.lineTo(15 * u, -7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = pal.trimColor;
    ctx.lineWidth = 1.6 * u;
    ctx.stroke();

    drawStar4(ctx, 0, -22 * u, 5 * u, '#ffffff', pal.glowColor);
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// 6. Dual Weapons in Hands (10 Distinct Silhouettes × Animated Attack Swing)
// ============================================================================
function drawDualWeapons(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  weaponType: WeaponType,
  pal: EvoPalette,
  attackProgress: number,
  spread: number
) {
  const idleSway = Math.sin(t * 4.2) * 0.08;
  const swing = attackProgress * 0.95;

  // Left hand (trailing) & Right hand (leading)
  const hands: Array<{ hx: number; hy: number; baseRot: number; mirror: number }> = [
    { hx: -21 * u * spread, hy: 8 * u, baseRot: -2.25 - idleSway - swing * 0.65, mirror: -1 },
    { hx: 23 * u * spread, hy: 4 * u, baseRot: 0.42 + idleSway + swing, mirror: 1 },
  ];

  for (const hand of hands) {
    ctx.save();
    ctx.translate(hand.hx, hand.hy);
    ctx.rotate(hand.baseRot);
    ctx.scale(1, hand.mirror);

    if (weaponType !== 'iron_daggers') {
      ctx.shadowColor = pal.glowColor;
      ctx.shadowBlur = 9 * u;
    }

    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 1.6 * u;

    if (weaponType === 'iron_daggers') {
      // Lv.0: Classic short steel dagger
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(0, -2.5 * u);
      ctx.lineTo(16 * u, -3.5 * u);
      ctx.lineTo(22 * u, 0);
      ctx.lineTo(14 * u, 3 * u);
      ctx.lineTo(0, 2.5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crossguard & hilt
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-5 * u, -2 * u, 5 * u, 4 * u);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-1 * u, -5.5 * u, 2.5 * u, 11 * u);
    } else if (weaponType === 'crescent_blades') {
      // Lv.1: Sweeping neon-poison crescent moon scimitar blade
      ctx.fillStyle = pal.weaponCore;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(16 * u, -17 * u, 32 * u, -4 * u);
      ctx.quadraticCurveTo(18 * u, -6 * u, 2 * u, 4 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.armorPrimary;
      ctx.fillRect(-5 * u, -2.5 * u, 7 * u, 5 * u);
    } else if (weaponType === 'chakram_cleavers') {
      // Lv.2: Twin spinning bladed war chakram ring!
      ctx.save();
      ctx.translate(15 * u, 0);
      ctx.rotate(t * 7);
      ctx.fillStyle = pal.armorPrimary;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner hollow ring
      ctx.fillStyle = '#09080f';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5 * u, 0, Math.PI * 2);
      ctx.fill();

      // 4 protruding razor blades around chakram
      ctx.fillStyle = pal.trimColor;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(10 * u, -3 * u);
        ctx.lineTo(18 * u, 0);
        ctx.lineTo(10 * u, 3 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else if (weaponType === 'crystal_swords') {
      // Lv.3: Giant faceted crystal frost sword
      ctx.fillStyle = pal.weaponCore;
      ctx.beginPath();
      ctx.moveTo(0, -4 * u);
      ctx.lineTo(14 * u, -7 * u);
      ctx.lineTo(35 * u, 0);
      ctx.lineTo(14 * u, 7 * u);
      ctx.lineTo(0, 4 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center crystal ridge
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(2 * u, 0);
      ctx.lineTo(31 * u, 0);
      ctx.stroke();
      // Guard
      ctx.fillStyle = pal.armorPrimary;
      ctx.fillRect(-3 * u, -8 * u, 4 * u, 16 * u);
    } else if (weaponType === 'thunder_halberds') {
      // Lv.4: Long lightning-wreathed dual halberd polearms
      ctx.fillStyle = pal.armorDark;
      ctx.fillRect(-10 * u, -2 * u, 40 * u, 4 * u);
      ctx.strokeRect(-10 * u, -2 * u, 40 * u, 4 * u);
      // Spear tip
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(28 * u, -3.5 * u);
      ctx.lineTo(42 * u, 0);
      ctx.lineTo(28 * u, 3.5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crescent axe blade on side
      ctx.fillStyle = pal.weaponCore;
      ctx.beginPath();
      ctx.moveTo(16 * u, -2 * u);
      ctx.quadraticCurveTo(24 * u, -17 * u, 31 * u, -10 * u);
      ctx.quadraticCurveTo(24 * u, -7 * u, 26 * u, -2 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weaponType === 'dragon_greatswords') {
      // Lv.5: Massive serrated golden dragon-fang heavy greatsword
      ctx.fillStyle = pal.armorPrimary;
      ctx.beginPath();
      ctx.moveTo(0, -5.5 * u);
      ctx.lineTo(12 * u, -7.5 * u);
      ctx.lineTo(15 * u, -4 * u);
      ctx.lineTo(23 * u, -8 * u);
      ctx.lineTo(26 * u, -4.5 * u);
      ctx.lineTo(39 * u, 0);
      ctx.lineTo(26 * u, 6.5 * u);
      ctx.lineTo(0, 5.5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.moveTo(3 * u, 0);
      ctx.lineTo(35 * u, 0);
      ctx.stroke();
      ctx.fillStyle = pal.trimColor;
      ctx.fillRect(-3 * u, -9 * u, 4.5 * u, 18 * u);
    } else if (weaponType === 'reaper_scythes') {
      // Lv.6: Huge curved grim-reaper spectral war scythe
      ctx.fillStyle = pal.armorDark;
      ctx.fillRect(-10 * u, -2 * u, 36 * u, 4 * u);
      ctx.strokeRect(-10 * u, -2 * u, 36 * u, 4 * u);
      // Giant sweeping curved scythe blade
      ctx.fillStyle = pal.weaponCore;
      ctx.beginPath();
      ctx.moveTo(24 * u, -2 * u);
      ctx.quadraticCurveTo(36 * u, -22 * u, 10 * u, -26 * u);
      ctx.quadraticCurveTo(25 * u, -16 * u, 19 * u, -2 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing eye gem at scythe neck
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.arc(24 * u, -1 * u, 3.2 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (weaponType === 'starlight_sabers') {
      // Lv.7: Sleek glowing twin starlight energy sabers
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.glowColor;
      ctx.lineWidth = 2.6 * u;
      ctx.beginPath();
      ctx.moveTo(2 * u, -2.5 * u);
      ctx.lineTo(36 * u, -1.2 * u);
      ctx.lineTo(41 * u, 0);
      ctx.lineTo(36 * u, 1.2 * u);
      ctx.lineTo(2 * u, 2.5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Star crossguard
      drawStar4(ctx, 1 * u, 0, 7 * u, pal.trimColor, pal.glowColor);
    } else if (weaponType === 'inferno_blades') {
      // Lv.8: Jagged flame-licked demonic hellblade
      ctx.fillStyle = pal.armorPrimary;
      ctx.beginPath();
      ctx.moveTo(0, -4.5 * u);
      ctx.lineTo(10 * u, -9 * u);
      ctx.lineTo(14 * u, -4 * u);
      ctx.lineTo(24 * u, -10 * u);
      ctx.lineTo(27 * u, -4 * u);
      ctx.lineTo(40 * u, -1 * u);
      ctx.lineTo(28 * u, 6 * u);
      ctx.lineTo(18 * u, 3 * u);
      ctx.lineTo(12 * u, 8 * u);
      ctx.lineTo(0, 4.5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.moveTo(4 * u, -1.5 * u);
      ctx.lineTo(33 * u, 0);
      ctx.lineTo(4 * u, 1.5 * u);
      ctx.closePath();
      ctx.fill();
    } else {
      // divine_greatswords: Colossal radiant judgment blade with winged guard
      ctx.fillStyle = pal.weaponCore;
      ctx.beginPath();
      ctx.moveTo(2 * u, -6 * u);
      ctx.lineTo(34 * u, -4.5 * u);
      ctx.lineTo(44 * u, 0);
      ctx.lineTo(34 * u, 4.5 * u);
      ctx.lineTo(2 * u, 6 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing central holy beam
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4 * u, -1.8 * u, 33 * u, 3.6 * u);
      // Winged divine crossguard
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(2 * u, 0);
      ctx.lineTo(-4 * u, -13 * u);
      ctx.lineTo(5 * u, -8 * u);
      ctx.lineTo(5 * u, 8 * u);
      ctx.lineTo(-4 * u, 13 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ============================================================================
// 7. Orbiting Floating Sword Array (Lv.8..51)
// ============================================================================
function drawOrbitBlades(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  pal: EvoPalette,
  count: number,
  pass: 'back' | 'front',
  spread: number
) {
  const rx = 42 * u * spread;
  const ry = 16 * u * spread;
  const cy = -6 * u;

  for (let i = 0; i < count; i++) {
    const a = t * 2.1 + (i * Math.PI * 2) / count;
    const sinA = Math.sin(a);
    const isFront = sinA >= 0;
    if ((pass === 'front' && !isFront) || (pass === 'back' && isFront)) continue;

    const bx = Math.cos(a) * rx;
    const by = cy + sinA * ry + Math.sin(t * 5 + i) * 3 * u;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.cos(a) * 0.28);
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 7 * u;

    // Miniature glowing floating spirit sword
    ctx.fillStyle = pal.weaponCore;
    ctx.strokeStyle = '#09080f';
    ctx.lineWidth = 1.1 * u;
    ctx.beginPath();
    ctx.moveTo(0, -12 * u * spread);
    ctx.lineTo(2.8 * u * spread, 0);
    ctx.lineTo(0, 5 * u * spread);
    ctx.lineTo(-2.8 * u * spread, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sword crossguard
    ctx.fillStyle = pal.trimColor;
    ctx.fillRect(-4 * u * spread, 1 * u, 8 * u * spread, 1.8 * u);
    ctx.restore();
  }
}

// ============================================================================
// 8. Body Elemental Aura Particles
// ============================================================================
function drawAuraParticles(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  pal: EvoPalette,
  type: AuraParticleType,
  spread: number
) {
  ctx.save();
  const count = 4;
  for (let i = 0; i < count; i++) {
    const a = t * 2.6 + (i * Math.PI * 2) / count;
    const r = (27 + Math.sin(t * 3 + i * 2) * 5) * u * spread;
    const px = Math.cos(a) * r;
    const py = -8 * u + Math.sin(a * 1.5) * 16 * u * spread;

    ctx.save();
    ctx.translate(px, py);
    ctx.shadowColor = pal.glowColor;
    ctx.shadowBlur = 6 * u;

    if (type === 'stars') {
      drawStar4(ctx, 0, 0, 4.2 * u, pal.eyeColor, pal.glowColor);
    } else if (type === 'shards') {
      ctx.rotate(a);
      ctx.fillStyle = pal.trimColor;
      ctx.beginPath();
      ctx.moveTo(0, -4.5 * u);
      ctx.lineTo(2.4 * u, 0);
      ctx.lineTo(0, 4.5 * u);
      ctx.lineTo(-2.4 * u, 0);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'lightning') {
      ctx.strokeStyle = pal.eyeColor;
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.moveTo(-4 * u, -3 * u);
      ctx.lineTo(1 * u, 0);
      ctx.lineTo(-1 * u, 2 * u);
      ctx.lineTo(4 * u, 4 * u);
      ctx.stroke();
    } else if (type === 'flames') {
      ctx.fillStyle = i % 2 === 0 ? pal.armorPrimary : pal.eyeColor;
      ctx.beginPath();
      ctx.moveTo(0, -5 * u);
      ctx.quadraticCurveTo(4 * u, 1 * u, 0, 4 * u);
      ctx.quadraticCurveTo(-4 * u, 1 * u, 0, -5 * u);
      ctx.fill();
    } else if (type === 'petals') {
      ctx.rotate(t * 3 + i);
      ctx.fillStyle = pal.capeSecondary;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 * u, 2.1 * u, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'runes') {
      ctx.strokeStyle = pal.trimColor;
      ctx.lineWidth = 1.4 * u;
      ctx.strokeRect(-3 * u, -3 * u, 6 * u, 6 * u);
    } else {
      // sparks
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.arc(0, 0, 2.5 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawStar4(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  glow: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
