import {
  GOLD_MINE_LEVELS,
  GOLDEN_SPOT,
  PREP_GRID_RECT,
  ROAD_WAYPOINTS,
  ROAD_WIDTH,
  TOWER_SPEC_CONFIGS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { getEvoAppearance } from '../core/evoAppearance';
import { getVisualRangeRadius } from '../core/formulas';
import { getHeroDef, getHeroFormName } from '../core/heroCatalog';
import { EQUIP_TIERS } from '../core/stage2Data';
import {
  getGateAegisAppearance,
  getMineAppearance,
  getTowerAppearance,
} from '../core/towerAppearance';
import type { Enemy, SpriteKey } from '../core/types';
import { drawDistinctMonster } from './drawDistinctMonster';
import { drawEvolvedThief, getThiefSpriteKeyForEvo } from './drawThiefEvolution';
import { getSharedSpriteAtlas, type SpriteAtlas } from './SpriteAtlas';

export class BattlefieldRenderer {
  private atlas: SpriteAtlas = getSharedSpriteAtlas();
  private terrainCache: HTMLCanvasElement | null = null;
  private sortedEnemies: Enemy[] = [];
  private animClock = 0;

  private ensureTerrainCache() {
    if (this.terrainCache) return;
    const c = document.createElement('canvas');
    c.width = WORLD_WIDTH;
    c.height = WORLD_HEIGHT;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    // 1. Deep Gothic Slate-Blue / Charcoal Dungeon Backdrop (matching A-暗黑奇幻 reference!)
    const bgGrad = ctx.createRadialGradient(485, 390, 70, 500, 360, 630);
    bgGrad.addColorStop(0, '#1e2436');
    bgGrad.addColorStop(0.58, '#131826');
    bgGrad.addColorStop(1, '#080a11');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Chiseled outer gothic dungeon stone block grid across the entire chamber
    const tileW = 54;
    const tileH = 38;
    for (let row = 0; row * tileH < WORLD_HEIGHT + tileH; row++) {
      const y = row * tileH;
      const offsetX = (row % 2) * (tileW * 0.5);
      for (let col = -1; col * tileW < WORLD_WIDTH + tileW; col++) {
        const x = col * tileW + offsetX;
        const hash = ((row * 37 + col * 73) & 15) / 15;
        // Subtle shade variance per hand-chiseled stone block
        const shade = Math.round(22 + hash * 12);
        ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 16})`;
        ctx.fillRect(x + 1.5, y + 1.5, tileW - 3, tileH - 3);

        // Top-left stone bevel highlight
        ctx.strokeStyle = `rgba(148, 163, 196, ${0.06 + hash * 0.05})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + tileH - 2.5);
        ctx.lineTo(x + 2, y + 2);
        ctx.lineTo(x + tileW - 2.5, y + 2);
        ctx.stroke();

        // Bottom-right deep mortar shadow
        ctx.strokeStyle = 'rgba(4, 6, 12, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + tileW - 1.5, y + 2);
        ctx.lineTo(x + tileW - 1.5, y + tileH - 1.5);
        ctx.lineTo(x + 2, y + tileH - 1.5);
        ctx.stroke();

        // Occasional weathered stone crack
        if ((row * 13 + col * 29) % 11 === 0) {
          ctx.strokeStyle = 'rgba(6, 8, 16, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + tileW * 0.25, y + tileH * 0.3);
          ctx.lineTo(x + tileW * 0.48, y + tileH * 0.55);
          ctx.lineTo(x + tileW * 0.62, y + tileH * 0.48);
          ctx.stroke();
        }
      }
    }

    // Recessed Dark Abyssal Dungeon Pit between upper and middle stone walkways
    ctx.save();
    const pitX = 56;
    const pitY = 152;
    const pitW = 804;
    const pitH = 82;
    const pitGrad = ctx.createLinearGradient(pitX, pitY, pitX, pitY + pitH);
    pitGrad.addColorStop(0, '#04060b');
    pitGrad.addColorStop(0.5, '#080b14');
    pitGrad.addColorStop(1, '#0e1320');
    ctx.fillStyle = pitGrad;
    this.roundRect(ctx, pitX, pitY, pitW, pitH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 115, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Subtle deep gothic masonry pillars inside the pit
    for (let px = pitX + 58; px < pitX + pitW - 40; px += 96) {
      ctx.fillStyle = 'rgba(20, 26, 40, 0.55)';
      ctx.fillRect(px, pitY + 2, 18, pitH - 4);
      ctx.strokeStyle = 'rgba(6, 8, 14, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px, pitY + 2, 18, pitH - 4);
    }
    ctx.restore();

    // Raised Gothic Courtyard Sanctuary Stone Floor (Playable Blink Area)
    ctx.save();
    const cyGrad = ctx.createRadialGradient(470, 420, 40, 520, 425, 420);
    cyGrad.addColorStop(0, 'rgba(46, 54, 78, 0.42)');
    cyGrad.addColorStop(0.7, 'rgba(26, 32, 48, 0.25)');
    cyGrad.addColorStop(1, 'rgba(10, 13, 22, 0.45)');
    ctx.fillStyle = cyGrad;
    this.roundRect(ctx, 166, 318, 738, 220, 14);
    ctx.fill();
    // Ornate carved stone & tarnished gold courtyard parapet border
    ctx.strokeStyle = 'rgba(100, 116, 148, 0.34)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, 172, 324, 726, 208, 10);
    ctx.stroke();
    ctx.restore();

    // 2. Chiseled Dark-Slate Gothic Stone Corridor (U-Shaped / S-Switchback)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Deep drop shadow under elevated dungeon walkway
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#05070d';
    ctx.lineWidth = ROAD_WIDTH + 22;
    ctx.stroke();

    // Outer beveled gothic stone parapet curb
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#3b445c';
    ctx.lineWidth = ROAD_WIDTH + 10;
    ctx.stroke();

    // Inner curb dark groove
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#151926';
    ctx.lineWidth = ROAD_WIDTH + 3;
    ctx.stroke();

    // Main chiseled gothic slate road surface
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#252c3f';
    ctx.lineWidth = ROAD_WIDTH - 2;
    ctx.stroke();

    // Worn lighter slate center flagstones
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#303952';
    ctx.lineWidth = ROAD_WIDTH - 16;
    ctx.stroke();

    // Carved stone slab seams, bevel highlights & faint antique-gold directional inlays
    for (let i = 0; i < ROAD_WAYPOINTS.length - 1; i++) {
      const a = ROAD_WAYPOINTS[i];
      const b = ROAD_WAYPOINTS[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const ux = dx / dist;
      const uy = dy / dist;
      const px = -uy;
      const py = ux;
      const step = 36;
      for (let d = 18; d < dist - 14; d += step) {
        const cx = a.x + ux * d;
        const cy = a.y + uy * d;
        // Dark mortar seam
        ctx.strokeStyle = 'rgba(7, 9, 16, 0.72)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx - px * (ROAD_WIDTH * 0.45), cy - py * (ROAD_WIDTH * 0.45));
        ctx.lineTo(cx + px * (ROAD_WIDTH * 0.45), cy + py * (ROAD_WIDTH * 0.45));
        ctx.stroke();
        // Crisp bevel highlight right beside seam
        ctx.strokeStyle = 'rgba(148, 163, 196, 0.14)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(cx + ux * 1.8 - px * (ROAD_WIDTH * 0.42), cy + uy * 1.8 - py * (ROAD_WIDTH * 0.42));
        ctx.lineTo(cx + ux * 1.8 + px * (ROAD_WIDTH * 0.42), cy + uy * 1.8 + py * (ROAD_WIDTH * 0.42));
        ctx.stroke();
      }
      // Subtle antique-gold inlaid directional chevrons
      ctx.strokeStyle = 'rgba(217, 179, 82, 0.24)';
      ctx.lineWidth = 2.0;
      for (let d = 58; d < dist - 42; d += 116) {
        const cx = a.x + ux * d;
        const cy = a.y + uy * d;
        ctx.beginPath();
        ctx.moveTo(cx - ux * 7 + px * 8, cy - uy * 7 + py * 8);
        ctx.lineTo(cx + ux * 6, cy + uy * 6);
        ctx.lineTo(cx - ux * 7 - px * 8, cy - uy * 7 - py * 8);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Subtle atmospheric torchlight & arcane bounce glows in dungeon corners
    const ambientLights: Array<{ x: number; y: number; r: number; c: string }> = [
      { x: 248, y: 392, r: 95, c: 'rgba(56, 189, 248, 0.10)' },
      { x: 668, y: 492, r: 95, c: 'rgba(251, 146, 60, 0.10)' },
      { x: 470, y: 458, r: 105, c: 'rgba(250, 204, 21, 0.12)' },
      { x: 904, y: 112, r: 85, c: 'rgba(168, 85, 247, 0.09)' },
    ];
    for (const l of ambientLights) {
      const lg = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
      lg.addColorStop(0, l.c);
      lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Gothic Spawn Rift (Top-Left) & Sanctuary Base Gate (Bottom-Right)
    const spawn = ROAD_WAYPOINTS[0];
    ctx.save();
    const spawnGrad = ctx.createRadialGradient(spawn.x, spawn.y, 4, spawn.x, spawn.y, 42);
    spawnGrad.addColorStop(0, 'rgba(217, 70, 239, 0.85)');
    spawnGrad.addColorStop(0.5, 'rgba(126, 34, 206, 0.42)');
    spawnGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = spawnGrad;
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 171, 252, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f5d0fe';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('出怪裂隙', spawn.x, spawn.y - 34);
    ctx.restore();

    const exit = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    ctx.save();
    const exitGrad = ctx.createRadialGradient(exit.x, exit.y, 4, exit.x, exit.y, 44);
    exitGrad.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    exitGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.45)');
    exitGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = exitGrad;
    ctx.beginPath();
    ctx.arc(exit.x, exit.y, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(exit.x, exit.y, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('圣殿大门', exit.x, exit.y - 49);
    ctx.restore();

    // 4. Hero's Raised Gothic Circular Stone Dais + Intricate Glowing Purple-Gold Arcane Rune Circle!
    // (Direct homage to the iconic Shadow Assassin arcane pedestal in A-暗黑奇幻-暗影赏金团-选定主方案.jpg!)
    ctx.save();
    const gx = GOLDEN_SPOT.x;
    const gy = GOLDEN_SPOT.y + 8;

    // Outer ambient purple-gold glow spilling on dungeon stone
    const daisGlow = ctx.createRadialGradient(gx, gy, 10, gx, gy, 68);
    daisGlow.addColorStop(0, 'rgba(192, 38, 211, 0.34)');
    daisGlow.addColorStop(0.55, 'rgba(139, 92, 246, 0.16)');
    daisGlow.addColorStop(1, 'rgba(15, 10, 30, 0)');
    ctx.fillStyle = daisGlow;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 68, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stepped gothic carved stone base (2.5D isometric oval dais)
    ctx.fillStyle = '#0a0d16';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 6, 56, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d3448';
    ctx.strokeStyle = '#525f7f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(gx, gy + 2, 52, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Upper carved stone slab face
    const slabGrad = ctx.createRadialGradient(gx, gy - 2, 4, gx, gy, 44);
    slabGrad.addColorStop(0, '#3a2d54');
    slabGrad.addColorStop(0.65, '#2b2a42');
    slabGrad.addColorStop(1, '#1e2436');
    ctx.fillStyle = slabGrad;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(gx, gy - 1, 45, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Intricate glowing purple-gold inscribed arcane rune circle on the stone dais!
    ctx.save();
    ctx.translate(gx, gy - 1);
    ctx.scale(1, 0.53);
    // Outer magenta-violet glow ring
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 39, 0, Math.PI * 2);
    ctx.stroke();

    // Inner antique-gold ring
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.stroke();

    // Inscribed golden 8-point arcane octagram
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.4;
    for (let sq = 0; sq < 2; sq++) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + sq * (Math.PI / 4);
        const rx = Math.cos(a) * 30;
        const ry = Math.sin(a) * 30;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 12 delicate golden rune notches between rings
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 32.5, Math.sin(a) * 32.5);
      ctx.lineTo(Math.cos(a) * 37.5, Math.sin(a) * 37.5);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ 黄金站位角', GOLDEN_SPOT.x, GOLDEN_SPOT.y + 42);
    ctx.restore();

    // 5. Ornate Dark-Gold Framed Yellow-Brick Prep Area (6x4 Gothic Rune Grid)
    ctx.save();
    const { x: px, y: py, cols, rows, cellSize } = PREP_GRID_RECT;
    const gridW = cols * cellSize;
    const gridH = rows * cellSize;

    // Recessed obsidian stone frame + antique gold rim
    ctx.fillStyle = 'rgba(10, 11, 18, 0.84)';
    ctx.strokeStyle = 'rgba(212, 168, 67, 0.62)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, px - 5, py - 5, gridW + 10, gridH + 10, 6);
    ctx.fill();
    ctx.stroke();

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = px + col * cellSize;
        const cy = py + r * cellSize;
        ctx.fillStyle = 'rgba(38, 33, 24, 0.72)';
        ctx.strokeStyle = 'rgba(212, 168, 67, 0.36)';
        ctx.lineWidth = 1.1;
        ctx.fillRect(cx + 1.5, cy + 1.5, cellSize - 3, cellSize - 3);
        ctx.strokeRect(cx + 1.5, cy + 1.5, cellSize - 3, cellSize - 3);
      }
    }
    ctx.fillStyle = 'rgba(253, 224, 71, 0.62)';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('备战神装槽 (6×4)', px + gridW / 2, py - 10);
    ctx.restore();

    this.terrainCache = c;
  }

  private traceRoadPath(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.moveTo(ROAD_WAYPOINTS[0].x, ROAD_WAYPOINTS[0].y);
    for (let i = 1; i < ROAD_WAYPOINTS.length; i++) {
      ctx.lineTo(ROAD_WAYPOINTS[i].x, ROAD_WAYPOINTS[i].y);
    }
  }

  public render(ctx: CanvasRenderingContext2D, engine: GameEngine, dt: number) {
    this.ensureTerrainCache();
    this.animClock += dt;

    const { state, derived } = engine;
    const { thief, mine, towers } = state;

    ctx.save();
    // Subtle Celebration Screen Shake
    if (state.screenShakeTimer > 0 && state.screenShakeIntensity > 0) {
      const mag = state.screenShakeIntensity * Math.min(1, state.screenShakeTimer * 4);
      const ox = (Math.random() - 0.5) * 2 * mag;
      const oy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(ox, oy);
    }

    // 1. Draw static cached terrain
    if (this.terrainCache) {
      ctx.drawImage(this.terrainCache, 0, 0);
    }

    // 2. Animated Frost Auras & Thief Range Ring (ground decals) + Hero Ultimate Ground Seals + Boss Red-Circle Slam Telegraph + Void Blackholes + Gate Aegis + Live 6x4 Yellow-Brick Items
    this.drawGroundAuras(ctx, engine);
    this.drawHeroUltimateGroundLayer(ctx, engine);
    this.drawVoidBlackholes(ctx, engine);
    this.drawGateAegisMarker(ctx, engine);
    this.drawBossSlamTelegraph(ctx, engine);
    this.drawPrepGridItems(ctx, engine);

    // 3. Draw Buildings (Gold Mine & 2 Guard Towers)
    this.drawGoldMine(ctx, engine);
    for (let i = 0; i < towers.length; i++) {
      this.drawTower(ctx, towers[i], state.selectedWorldEntity === (i === 0 ? 'tower1' : 'tower2'));
    }

    // 4. Blink Afterimages
    for (let i = 0; i < engine.afterimages.length; i++) {
      const a = engine.afterimages[i];
      if (!a.active) continue;
      const alpha = (1 - a.life / a.maxLife) * 0.45;
      ctx.save();
      ctx.globalAlpha = alpha;
      this.drawSpriteCentered(ctx, a.sprite, a.x, a.y, 76, a.facing, 1, 1, 'frost');
      ctx.restore();
    }

    // 5. Depth-sorted Enemies & Thief
    this.sortedEnemies.length = 0;
    for (let i = 0; i < engine.enemies.length; i++) {
      const e = engine.enemies[i];
      if (e.active) this.sortedEnemies.push(e);
    }
    this.sortedEnemies.sort((a, b) => a.y - b.y);

    let thiefDrawn = false;
    for (let i = 0; i < this.sortedEnemies.length; i++) {
      const e = this.sortedEnemies[i];
      if (!thiefDrawn && thief.y < e.y) {
        this.drawThief(ctx, engine);
        thiefDrawn = true;
      }
      this.drawEnemy(ctx, e);
    }
    if (!thiefDrawn) {
      this.drawThief(ctx, engine);
    }

    // 5.5. Necromancer Golden Skeleton Knight Summon Legion (Hand-painted RGBA PNG!)
    this.drawGoldenSkeletons(ctx, engine);

    // 6. Slash Arcs, Shockwaves, TianShu Lightning Chains, Meteor/Saint Pillars, Hero Ultimate Showstoppers & Sanctuary Laser
    this.drawSlashArcs(ctx, engine);
    this.drawShockwaves(ctx, engine);
    this.drawLightningChains(ctx, engine);
    this.drawLightPillars(ctx, engine);
    this.drawHeroUltimateForegroundLayer(ctx, engine);
    this.drawSanctuaryLaser(ctx, engine);

    // 7. Projectiles & Energy Waves
    this.drawProjectiles(ctx, engine);

    // 8. Burst Particles & Pooled Mini Gold Coin Sparks
    for (let i = 0; i < engine.particles.length; i++) {
      const pt = engine.particles[i];
      if (!pt.active) continue;
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.isCoinSpark) {
        const flip = 0.3 + 0.7 * Math.abs(Math.cos(this.animClock * 24 + pt.spinOffset));
        ctx.translate(pt.x, pt.y);
        ctx.scale(flip, 1);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(-pt.size * 0.28, -pt.size * 0.28, pt.size * 0.56, pt.size * 0.56);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 9. Parabolic 3D-Spinning Flying Gold Coins
    this.drawFlyingCoins(ctx, engine);

    // 10. Pooled Floating Gold & Damage Popups
    this.drawFloatingTexts(ctx, engine);

    // 10.5. Base Gate Danger Crimson Edge Vignette!
    if (state.gateDangerActive && state.phase === 'playing') {
      this.drawGateDangerVignette(ctx, state.gateDangerLevel);
    }

    // 11. Subtle bottom-left range/spot or Plaza badge
    if (state.phase === 'plaza') {
      ctx.save();
      ctx.fillStyle = 'rgba(12, 32, 52, 0.82)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, 16, WORLD_HEIGHT - 40, 276, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🏛 中央存档广场 · 幻兽BOSS挑战开放中', 28, WORLD_HEIGHT - 23);
      ctx.restore();
    } else if (derived.inGoldenSpot && state.phase !== 'victory' && state.phase !== 'defeat') {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, 16, WORLD_HEIGHT - 40, 232, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`★ 黄金站位生效 · 射程 ${derived.attackRange}`, 28, WORLD_HEIGHT - 23);
      ctx.restore();
    }
    ctx.restore();
    // Keep unused mine ref clean
    void mine;
  }

  private drawGroundAuras(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { state, derived } = engine;
    const { thief, towers, settings } = state;

    // Frost Aura rings around unlocked towers
    for (const t of towers) {
      if (!t.hasFrostAura) continue;
      const pulse = 0.08 + Math.sin(this.animClock * 3 + t.id) * 0.03;
      ctx.save();
      const grad = ctx.createRadialGradient(t.x, t.y, 12, t.x, t.y, t.range);
      grad.addColorStop(0, `rgba(56, 189, 248, ${pulse + 0.05})`);
      grad.addColorStop(0.78, `rgba(56, 189, 248, ${pulse})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Thief Range Ring (tinted by active Combat Aura when in Golden Spot!)
    if (settings.showRangeRing) {
      const r = getVisualRangeRadius(derived.attackRange);
      const auraStroke =
        derived.activeAura === 'frost'
          ? 'rgba(56, 189, 248, 0.45)'
          : derived.activeAura === 'haste'
          ? 'rgba(52, 211, 153, 0.44)'
          : derived.activeAura === 'crit'
          ? 'rgba(251, 113, 133, 0.44)'
          : 'rgba(253, 224, 71, 0.45)';
      const auraFill =
        derived.activeAura === 'frost'
          ? 'rgba(56, 189, 248, 0.055)'
          : derived.activeAura === 'haste'
          ? 'rgba(16, 185, 129, 0.045)'
          : derived.activeAura === 'crit'
          ? 'rgba(244, 63, 94, 0.045)'
          : 'rgba(251, 191, 36, 0.045)';
      ctx.save();
      ctx.strokeStyle = derived.inGoldenSpot ? auraStroke : 'rgba(148, 163, 184, 0.25)';
      ctx.fillStyle = derived.inGoldenSpot ? auraFill : 'rgba(148, 163, 184, 0.025)';
      ctx.lineWidth = derived.inGoldenSpot ? 2 : 1.4;
      ctx.beginPath();
      ctx.arc(thief.x, thief.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawGoldMine(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { mine, selectedWorldEntity } = engine.state;
    const cfg = GOLD_MINE_LEVELS[mine.level - 1];
    const app = getMineAppearance(mine.level);
    const t = this.animClock;
    const bounce = mine.hitFlashTimer > 0 ? 1.07 : 1.0;

    ctx.save();
    // 1. Ambient golden lantern aura under mine (scales richer Lv.1 -> Lv.5!)
    const glowR = app.glowRadius + Math.sin(t * 4) * 3;
    const g = ctx.createRadialGradient(mine.x, mine.y + 8, 8, mine.x, mine.y + 8, glowR);
    g.addColorStop(0, `rgba(253, 224, 71, ${0.26 + mine.level * 0.05 + Math.sin(t * 4) * 0.06})`);
    g.addColorStop(0.55, `rgba(245, 158, 11, ${0.14 + mine.level * 0.03})`);
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mine.x, mine.y + 8, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Lv.4-5 Rotating Gilded Wealth Runic Seal underneath the mine!
    if (app.hasWealthSeal) {
      ctx.save();
      ctx.translate(mine.x, mine.y + 24);
      ctx.scale(1, 0.44);
      ctx.rotate(t * 0.85);
      ctx.strokeStyle = mine.level >= 5 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(250, 204, 21, 0.65)';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.lineWidth = mine.level >= 5 ? 2.6 : 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 56 + (mine.level - 4) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 44 + (mine.level - 4) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (selectedWorldEntity === 'mine') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(mine.x, mine.y + 24, 54 * app.scale, 23 * app.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Hand-Painted Gold Mine Sprite (progressively scaled & gilded from Lv.1 -> Lv.5)
    const entry = this.atlas.get('gold_mine');
    const drawSize = 104 * app.scale;
    ctx.save();
    ctx.translate(mine.x, mine.y - (app.scale - 1) * 14);
    ctx.scale(bounce, bounce > 1 ? 0.94 : 1);
    if (entry && entry.loaded) {
      const src =
        mine.hitFlashTimer > 0 && entry.whiteFlash
          ? entry.whiteFlash
          : app.hueDeg !== 0 || app.saturatePct !== 100 || app.brightnessPct !== 100
          ? this.atlas.getHueVariant('gold_mine', app.hueDeg, app.saturatePct, app.brightnessPct) ?? entry.img
          : entry.img;
      if (mine.level >= 4) {
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = mine.level >= 5 ? 18 : 10;
      }
      ctx.drawImage(src, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.shadowBlur = 0;
    } else {
      this.drawSpriteCentered(ctx, 'gold_mine', 0, 0, drawSize, 1, 1, 1, 'none');
    }
    ctx.restore();

    // 4. Growing Glowing Gold-Ore Crystal Clusters around the base (Lv.2 -> Lv.5)
    if (app.crystalClusters > 0) {
      const clusterOffsets: ReadonlyArray<{ dx: number; dy: number; h: number }> = [
        { dx: -40, dy: 16, h: 14 },
        { dx: 40, dy: 15, h: 15 },
        { dx: -26, dy: 25, h: 12 },
        { dx: 27, dy: 24, h: 13 },
        { dx: -48, dy: 4, h: 16 },
        { dx: 48, dy: 5, h: 16 },
      ];
      for (let k = 0; k < Math.min(app.crystalClusters, clusterOffsets.length); k++) {
        const co = clusterOffsets[k];
        const cx = mine.x + co.dx * app.scale;
        const cy = mine.y + co.dy;
        const ch = co.h * (0.9 + mine.level * 0.08);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 8;
        ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#fbbf24';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -ch);
        ctx.lineTo(5.5, -ch * 0.35);
        ctx.lineTo(3.5, 4);
        ctx.lineTo(-3.5, 4);
        ctx.lineTo(-5.5, -ch * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.moveTo(0, -ch * 0.85);
        ctx.lineTo(2, -ch * 0.35);
        ctx.lineTo(0, -1);
        ctx.lineTo(-2, -ch * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 5. Orbiting Golden Sparkles (2 -> 9 sparkles rising around mine)
    for (let k = 0; k < app.sparkleCount; k++) {
      const a = t * (1.8 + mine.level * 0.25) + (k * Math.PI * 2) / app.sparkleCount;
      const rx = 44 * app.scale;
      const ry = 22 * app.scale;
      const sx = mine.x + Math.cos(a) * rx;
      const sy = mine.y + 4 + Math.sin(a) * ry - Math.abs(Math.sin(t * 3.5 + k)) * 14;
      this.drawFourPointStar(ctx, sx, sy, mine.level >= 4 ? 5.2 : 4.0, '#fef08a', '#f59e0b');
    }

    // 6. Crisp Evolved Mine Stage Pill Badge
    const label = `⛏ Lv.${mine.level} ${app.stageName} · ${cfg.label}`;
    ctx.font = 'bold 11px sans-serif';
    const pillW = Math.max(122, ctx.measureText(label).width + 16);
    ctx.fillStyle = 'rgba(15, 12, 20, 0.9)';
    ctx.strokeStyle = mine.level >= 5 ? '#fef08a' : '#eab308';
    ctx.lineWidth = mine.level >= 4 ? 1.8 : 1.4;
    this.roundRect(ctx, mine.x - pillW / 2, mine.y + 40, pillW, 21, 10.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(label, mine.x, mine.y + 54);
    ctx.restore();
  }

  private drawTower(ctx: CanvasRenderingContext2D, tower: GameEngine['state']['towers'][0], selected: boolean) {
    const t = this.animClock;
    const specCfg = TOWER_SPEC_CONFIGS.find((s) => s.id === tower.spec) ?? TOWER_SPEC_CONFIGS[0];
    const app = getTowerAppearance(tower.spec, tower.level);
    const scale = app.scale;

    ctx.save();

    // 1. Contact shadow under carved gothic stone pedestal (scales with tower stature!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 32, 39 * scale, 15.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Progressive Per-Level Base Carved Pedestal Ring Evolution (Lv.1 -> Lv.10!)
    this.drawTowerPedestalRings(ctx, tower.x, tower.y + 28, app, selected, t);

    // 3. Unlocked ❄减速环 visual swirling frost-mist ring right around tower base
    if (tower.hasFrostAura) {
      ctx.save();
      ctx.translate(tower.x, tower.y + 26);
      ctx.scale(1, 0.45);
      ctx.rotate(-t * 1.4);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 50 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 4. Ambient elemental & divine halo glow behind tower top
    const glowPulse = 0.24 + Math.sin(t * 4.5 + tower.id) * 0.08 + (app.level - 1) * 0.025;
    const topGlowY = tower.spec === 'cannon_tower' ? tower.y - 12 * scale : tower.y - 24 * scale;
    const glowR = (tower.spec === 'cannon_tower' ? 46 : 54) * scale;
    const topGlow = ctx.createRadialGradient(tower.x, topGlowY, 4, tower.x, topGlowY, glowR);
    topGlow.addColorStop(
      0,
      tower.spec === 'frost_tower'
        ? `rgba(56, 189, 248, ${Math.min(0.72, glowPulse + 0.14)})`
        : tower.spec === 'tesla_tower'
        ? `rgba(192, 132, 252, ${Math.min(0.72, glowPulse + 0.16)})`
        : `rgba(251, 146, 60, ${Math.min(0.72, glowPulse + 0.14)})`
    );
    topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGlow;
    ctx.beginPath();
    ctx.arc(tower.x, topGlowY, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Tier 3 (Lv.7–10) Radiant Divine Turret Halo behind tower crown!
    if (app.hasDivineHalo) {
      ctx.save();
      ctx.translate(tower.x, tower.y - 26 * scale);
      ctx.rotate(t * (app.level >= 10 ? 1.5 : 0.9));
      const haloR = (30 + (app.level - 7) * 3.5) * scale;
      ctx.strokeStyle = app.level >= 10 ? '#fef08a' : `${app.primaryColor}cc`;
      ctx.shadowColor = app.glowColor;
      ctx.shadowBlur = app.level >= 10 ? 18 : 12;
      ctx.lineWidth = app.level >= 9 ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.stroke();
      const spokes = app.level >= 9 ? 8 : 6;
      for (let k = 0; k < spokes; k++) {
        const a = (k * Math.PI * 2) / spokes;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (haloR - 4), Math.sin(a) * (haloR - 4));
        ctx.lineTo(Math.cos(a) * (haloR + 6), Math.sin(a) * (haloR + 6));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Hand-Painted Gothic Evolved Tower Sprite (Lv.1-3 Base / Lv.4-6 T2 / Lv.7-10 T3 + per-level painterly tint!)
    const recoil = tower.pulseTimer > 0 ? Math.min(1, tower.pulseTimer * 5) : 0;
    const sx = 1 + recoil * 0.08;
    const sy = 1 - recoil * 0.06;
    const baseSize = tower.spec === 'cannon_tower' ? 98 : 106;
    const towerDrawSize = baseSize * scale;
    const drawY = tower.y - 10 - (scale - 1) * 36;
    const entry = this.atlas.get(app.spriteKey);

    ctx.save();
    ctx.translate(tower.x, drawY);
    ctx.scale(sx, sy);
    if (entry && entry.loaded) {
      const src =
        app.hueDeg !== 0 || app.saturatePct !== 100 || app.brightnessPct !== 100
          ? this.atlas.getHueVariant(app.spriteKey, app.hueDeg, app.saturatePct, app.brightnessPct) ?? entry.img
          : entry.img;
      if (app.tier >= 2) {
        ctx.shadowColor = app.tier >= 3 ? '#facc15' : app.glowColor;
        ctx.shadowBlur = app.tier >= 3 ? 16 : 9;
      }
      ctx.drawImage(src, -towerDrawSize / 2, -towerDrawSize / 2, towerDrawSize, towerDrawSize);
      ctx.shadowBlur = 0;
    } else {
      this.drawSpriteCentered(ctx, app.spriteKey, 0, 0, towerDrawSize, 1, 1, 1, 'none');
    }
    ctx.restore();

    // 6. Per-Level Orbiting Elemental Shards / Molten Shells / Lightning Orbs (1..6!)
    if (app.orbitCount > 0) {
      const orbRx = 42 * scale;
      const orbRy = 18 * scale;
      const orbCenterY = tower.y - 14 * scale;
      for (let k = 0; k < app.orbitCount; k++) {
        const a = t * (2.1 + app.tier * 0.45) + (k * Math.PI * 2) / app.orbitCount + tower.id;
        const ox = tower.x + Math.cos(a) * orbRx;
        const oy = orbCenterY + Math.sin(a) * orbRy + Math.sin(t * 4 + k) * 3;
        ctx.save();
        ctx.translate(ox, oy);
        if (app.orbitKind === 'ice_shard') {
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0284c7';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 8;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -6.5);
          ctx.lineTo(3.8, 0);
          ctx.lineTo(0, 6.5);
          ctx.lineTo(-3.8, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (app.orbitKind === 'ember_shell') {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#ea580c';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 8;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = app.tier >= 3 ? '#fef08a' : '#e9d5ff';
          ctx.strokeStyle = app.tier >= 3 ? '#38bdf8' : '#a855f7';
          ctx.shadowColor = app.glowColor;
          ctx.shadowBlur = 9;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 7. Rising Elemental Motes at Lv.5+
    if (app.hasRisingMotes) {
      const moteCount = app.level >= 8 ? 5 : 3;
      for (let k = 0; k < moteCount; k++) {
        const phase = (t * 1.3 + k * (1 / moteCount) + tower.id * 0.3) % 1;
        const ang = k * 2.1 + t * 1.1;
        const mx = tower.x + Math.cos(ang) * (24 * scale);
        const my = tower.y + 18 - phase * (68 * scale);
        ctx.save();
        ctx.globalAlpha = (1 - phase) * 0.85;
        ctx.fillStyle = k % 2 === 0 ? app.primaryColor : app.secondaryColor;
        ctx.beginPath();
        ctx.arc(mx, my, 2.3 * (1 - phase * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 8. Crackling Electric Spark Accents around Tesla Tower (scales with tier!)
    if (tower.spec === 'tesla_tower') {
      ctx.save();
      ctx.strokeStyle = app.tier >= 3 ? 'rgba(254, 240, 138, 0.9)' : 'rgba(186, 230, 253, 0.82)';
      ctx.shadowColor = app.tier >= 3 ? '#facc15' : '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.lineWidth = app.tier >= 3 ? 1.9 : 1.4;
      const arcCount = app.tier >= 3 ? 4 : app.tier === 2 ? 3 : 2;
      for (let k = 0; k < arcCount; k++) {
        const a = t * 7.5 + (k * Math.PI * 2) / arcCount + tower.id;
        const r1 = 22 * scale;
        const r2 = 34 * scale;
        ctx.beginPath();
        ctx.moveTo(tower.x + Math.cos(a) * r1, tower.y - 30 * scale + Math.sin(a) * r1 * 0.65);
        ctx.lineTo(
          tower.x + Math.cos(a + 0.25) * r2 + Math.sin(t * 24 + k) * 3,
          tower.y - 30 * scale + Math.sin(a + 0.25) * r2 * 0.65
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    // 9. Unlocked ⚡风暴锤 Orbiting Golden Storm-Hammer Emblem circling tower crown!
    if (tower.hasStormBolt) {
      const ha = -t * 2.6 + tower.id;
      const hx = tower.x + Math.cos(ha) * (34 * scale);
      const hy = tower.y - 44 * scale + Math.sin(ha) * 10;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(t * 4.2);
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-7, -4.5, 14, 7.5);
      ctx.strokeRect(-7, -4.5, 14, 7.5);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-1.8, 3, 3.6, 8);
      ctx.restore();
    }

    // 10. Crisp Gothic Dark-Gold Evolved Level Title Nameplate
    const extras: string[] = [];
    if (tower.hasFrostAura) extras.push('❄');
    if (tower.hasStormBolt) extras.push('⚡');
    const label = `${specCfg.emoji}Lv.${tower.level} ${app.stageName}${extras.length ? ` ${extras.join('')}` : ''}`;

    ctx.font = 'bold 11px sans-serif';
    const w = Math.max(114, ctx.measureText(label).width + 16);
    ctx.fillStyle = app.tier >= 3 ? 'rgba(28, 16, 8, 0.94)' : 'rgba(10, 12, 22, 0.92)';
    ctx.strokeStyle = app.tier >= 3 ? '#facc15' : app.tier === 2 ? app.primaryColor : specCfg.borderColor;
    ctx.lineWidth = app.tier >= 3 ? 2.0 : 1.5;
    this.roundRect(ctx, tower.x - w / 2, tower.y + 38, w, 21, 10.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = app.tier >= 3 ? '#fef08a' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, tower.x, tower.y + 52);
    ctx.restore();
  }

  private drawTowerPedestalRings(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    app: ReturnType<typeof getTowerAppearance>,
    selected: boolean,
    t: number
  ) {
    const s = app.scale;
    const baseR = 37 * s;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.44);

    // Outer base ring (evolves across Lv.1..10!)
    if (app.level === 1) {
      ctx.strokeStyle = selected ? '#fef08a' : 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = selected ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (app.level === 2) {
      ctx.strokeStyle = selected ? '#fef08a' : `${app.primaryColor}aa`;
      ctx.shadowColor = app.glowColor;
      ctx.shadowBlur = 6;
      ctx.lineWidth = selected ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, baseR + 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (app.level === 3) {
      ctx.rotate(t * 0.7);
      ctx.strokeStyle = selected ? '#fef08a' : app.primaryColor;
      ctx.shadowColor = app.glowColor;
      ctx.shadowBlur = 9;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, baseR + 3, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (baseR - 4), Math.sin(a) * (baseR - 4));
        ctx.lineTo(Math.cos(a) * (baseR + 4), Math.sin(a) * (baseR + 4));
        ctx.stroke();
      }
    } else if (app.level <= 6) {
      // Tier 2 (Lv.4-6): Gilded outer ring + counter-rotating inner arcane seal (+ hexagram at Lv.6!)
      ctx.save();
      ctx.rotate(t * 0.9);
      ctx.strokeStyle = selected ? '#fef08a' : app.primaryColor;
      ctx.shadowColor = app.glowColor;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, baseR + 6, 0, Math.PI * 2);
      ctx.stroke();
      if (app.level >= 6) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        for (let tri = 0; tri < 2; tri++) {
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI * 2) / 3 + tri * (Math.PI / 3);
            const px = Math.cos(ang) * (baseR + 3);
            const py = Math.sin(ang) * (baseR + 3);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.restore();

      if (app.level >= 5) {
        ctx.save();
        ctx.rotate(-t * 1.25);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([9, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR - 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else {
      // Tier 3 (Lv.7-10): Divine Sovereign Obsidian-Gold Double Seal + Octagram + 12 Runic Notches!
      const outerR = baseR + 10 + (app.level - 7) * 2;
      ctx.save();
      ctx.rotate(t * 1.05);
      ctx.strokeStyle = '#fde047';
      ctx.shadowColor = app.level >= 10 ? '#facc15' : app.glowColor;
      ctx.shadowBlur = app.level >= 10 ? 20 : 14;
      ctx.lineWidth = app.level >= 9 ? 3.2 : 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // 8-point divine octagram
      ctx.strokeStyle = app.primaryColor;
      ctx.lineWidth = 1.9;
      for (let sq = 0; sq < 2; sq++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + sq * (Math.PI / 4);
          const px = Math.cos(ang) * (outerR - 3);
          const py = Math.sin(ang) * (outerR - 3);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      if (app.level >= 8) {
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 2.0;
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (outerR - 6), Math.sin(a) * (outerR - 6));
          ctx.lineTo(Math.cos(a) * (outerR + 3), Math.sin(a) * (outerR + 3));
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(-t * 1.5);
      ctx.strokeStyle = app.level >= 10 ? '#fffbeb' : app.primaryColor;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, outerR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawGateAegisMarker(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { gateAegis } = engine.state;
    const gate = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    const app = getGateAegisAppearance(gateAegis.level);
    const ready = gateAegis.cooldown <= 0;
    const t = this.animClock;

    ctx.save();
    // Lv.4-5 Radiant Core Glow inside Sanctuary Gate
    if (app.hasRadiantCore) {
      const coreR = app.baseRadius * 1.15;
      const cg = ctx.createRadialGradient(gate.x, gate.y, 4, gate.x, gate.y, coreR);
      cg.addColorStop(0, ready ? 'rgba(254, 249, 195, 0.55)' : 'rgba(125, 211, 252, 0.35)');
      cg.addColorStop(0.6, ready ? 'rgba(250, 204, 21, 0.24)' : 'rgba(56, 189, 248, 0.16)');
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, coreR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lv.3-5 Sculpted Golden Sanctuary Wing Crests flanking the gate!
    if (app.hasWingCrests) {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(gate.x + side * (app.baseRadius * 0.88), gate.y - 6);
        ctx.scale(side, 1);
        ctx.strokeStyle = ready ? '#fef08a' : '#7dd3fc';
        ctx.fillStyle = ready ? 'rgba(250, 204, 21, 0.36)' : 'rgba(56, 189, 248, 0.25)';
        ctx.shadowColor = ready ? '#f59e0b' : '#0284c7';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.quadraticCurveTo(14, -4, 24, -18);
        ctx.quadraticCurveTo(16, -2, 18, 4);
        ctx.quadraticCurveTo(10, 4, 14, 12);
        ctx.quadraticCurveTo(6, 10, 0, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 1..3 Nested Counter-Rotating Carved Golden Runic Barrier Rings!
    if (ready) {
      const pulse = 0.52 + Math.sin(t * 5) * 0.24;
      for (let rIdx = 0; rIdx < app.ringCount; rIdx++) {
        const ringR = app.baseRadius - rIdx * 9 + Math.sin(t * 4 + rIdx) * 2.5;
        ctx.save();
        ctx.translate(gate.x, gate.y);
        ctx.rotate(t * (rIdx % 2 === 0 ? 0.9 : -1.35));
        ctx.strokeStyle = rIdx === 0 ? `rgba(253, 224, 71, ${pulse + 0.26})` : app.accentColor;
        ctx.shadowColor = rIdx === 0 ? '#facc15' : app.accentColor;
        ctx.shadowBlur = rIdx === 0 ? 14 : 8;
        ctx.lineWidth = rIdx === 0 ? 2.8 : 1.9;
        if (rIdx > 0) ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else {
      const pct = 1 - gateAegis.cooldown / Math.max(1, gateAegis.maxCooldown);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, app.baseRadius, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }

    const label = ready
      ? `🏰 Lv.${gateAegis.level} ${app.stageName} · 就绪`
      : `🏰 Lv.${gateAegis.level} ${app.stageName} ${Math.ceil(gateAegis.cooldown)}s`;
    ctx.font = 'bold 11px sans-serif';
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = ready ? 'rgba(66, 32, 6, 0.92)' : 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = ready ? '#facc15' : '#38bdf8';
    ctx.lineWidth = gateAegis.level >= 4 ? 1.8 : 1.4;
    this.roundRect(ctx, gate.x - w / 2, gate.y + 40, w, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? '#fef08a' : '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(label, gate.x, gate.y + 54);
    ctx.restore();
  }

  private drawBossSlamTelegraph(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    if (engine.state.bossSlam.active) {
      this.drawSingleSlamRing(ctx, engine.state.bossSlam, false);
    }
    if (engine.state.abyss.secondSlam.active) {
      this.drawSingleSlamRing(ctx, engine.state.abyss.secondSlam, true);
    }
  }

  private drawSingleSlamRing(
    ctx: CanvasRenderingContext2D,
    slam: GameEngine['state']['bossSlam'],
    isSecond: boolean
  ) {
    const ratio = Math.min(1, slam.elapsed / Math.max(0.01, slam.duration));
    const rem = Math.max(0, slam.duration - slam.elapsed);
    const pulse = 0.55 + Math.sin(this.animClock * 26) * 0.25;

    ctx.save();
    // Pulsing crimson hazard zone
    const grad = ctx.createRadialGradient(slam.x, slam.y, 6, slam.x, slam.y, slam.radius);
    grad.addColorStop(0, `rgba(239, 68, 68, ${0.18 + ratio * 0.35})`);
    grad.addColorStop(0.75, `rgba(220, 38, 38, ${0.26 + ratio * 0.3})`);
    grad.addColorStop(1, isSecond ? 'rgba(250, 204, 21, 0.72)' : 'rgba(239, 68, 68, 0.65)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(slam.x, slam.y, slam.radius, 0, Math.PI * 2);
    ctx.fill();

    // Outer dashed crimson boundary
    ctx.strokeStyle = isSecond
      ? `rgba(254, 240, 138, ${0.8 + pulse * 0.2})`
      : `rgba(254, 202, 202, ${0.75 + pulse * 0.25})`;
    ctx.shadowColor = isSecond ? '#facc15' : '#ef4444';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(slam.x, slam.y, slam.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shrinking inner countdown ring (closes to center right at detonation!)
    const shrinkR = Math.max(4, slam.radius * (1 - ratio));
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(slam.x, slam.y, shrinkR, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair target
    ctx.strokeStyle = 'rgba(254, 226, 226, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(slam.x - 16, slam.y);
    ctx.lineTo(slam.x + 16, slam.y);
    ctx.moveTo(slam.x, slam.y - 16);
    ctx.lineTo(slam.x, slam.y + 16);
    ctx.stroke();

    // Urgent warning callout pill
    const txt = isSecond
      ? `⚡ 深渊魔雷红圈 ${rem.toFixed(1)}s`
      : slam.dodged
      ? `✅ 已闪出红圈 (${rem.toFixed(1)}s)`
      : `🔴 毁灭红圈 ${rem.toFixed(1)}s · 快点击瞬移闪避!`;
    ctx.shadowBlur = 0;
    ctx.font = 'bold 12px sans-serif';
    const tw = ctx.measureText(txt).width + 18;
    ctx.fillStyle = slam.dodged ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.95)';
    ctx.strokeStyle = slam.dodged ? '#34d399' : '#fde047';
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, slam.x - tw / 2, slam.y - slam.radius - 26, tw, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(txt, slam.x, slam.y - slam.radius - 11);
    ctx.restore();
  }

  private drawVoidBlackholes(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const holes = engine.state.abyss.blackholes;
    if (holes.length === 0) return;
    const t = this.animClock;

    for (let i = 0; i < holes.length; i++) {
      const bh = holes[i];
      if (!bh.active) continue;
      const fade =
        bh.life < 0.35
          ? bh.life / 0.35
          : bh.maxLife - bh.life < 0.5
          ? Math.max(0, (bh.maxLife - bh.life) / 0.5)
          : 1;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(bh.x, bh.y);

      // Gravity pull zone outer ring
      const pullGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, bh.radius);
      pullGrad.addColorStop(0, 'rgba(10, 4, 24, 0.95)');
      pullGrad.addColorStop(0.28, 'rgba(88, 28, 135, 0.72)');
      pullGrad.addColorStop(0.65, 'rgba(147, 51, 234, 0.28)');
      pullGrad.addColorStop(1, 'rgba(147, 51, 234, 0)');
      ctx.fillStyle = pullGrad;
      ctx.beginPath();
      ctx.arc(0, 0, bh.radius, 0, Math.PI * 2);
      ctx.fill();

      // Swirling violet-magenta accretion spiral arcs
      ctx.save();
      ctx.rotate(t * 3.8);
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 16;
      for (let arm = 0; arm < 4; arm++) {
        const a0 = (arm * Math.PI) / 2;
        ctx.strokeStyle = arm % 2 === 0 ? '#e879f9' : '#a855f7';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 0.42, a0, a0 + 1.15);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(240, 171, 252, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 0.72, a0 + 0.4, a0 + 1.3);
        ctx.stroke();
      }
      ctx.restore();

      // Dark event horizon singularity core + bright rim
      ctx.fillStyle = '#05020d';
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawSanctuaryLaser(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const laser = engine.state.abyss.sanctuaryLaser;
    if (!laser.active) return;
    const progress = laser.life / Math.max(0.01, laser.maxLife);
    const alpha = Math.max(0, 1 - Math.pow(progress, 1.5));
    const widthScale = 1 + Math.sin(progress * Math.PI) * 0.65;
    const gate = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    const startX = gate.x;
    const endX = 88;
    const y = laser.y;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Outer crimson-gold aura beam
    const outerH = 54 * widthScale;
    const beamGrad = ctx.createLinearGradient(0, y - outerH * 0.5, 0, y + outerH * 0.5);
    beamGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
    beamGrad.addColorStop(0.25, 'rgba(244, 63, 94, 0.78)');
    beamGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.96)');
    beamGrad.addColorStop(0.75, 'rgba(244, 63, 94, 0.78)');
    beamGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(endX, y - outerH * 0.5, startX - endX, outerH);

    // Incandescent white-gold core
    const coreH = 14 * widthScale;
    ctx.fillStyle = '#fffbeb';
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 22;
    ctx.fillRect(endX, y - coreH * 0.5, startX - endX, coreH);

    // Muzzle flash burst at Sanctuary Gate
    const muzzleGrad = ctx.createRadialGradient(startX, y, 6, startX, y, 66 * widthScale);
    muzzleGrad.addColorStop(0, '#ffffff');
    muzzleGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.92)');
    muzzleGrad.addColorStop(0.7, 'rgba(244, 63, 94, 0.55)');
    muzzleGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.arc(startX, y, 66 * widthScale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawGateDangerVignette(ctx: CanvasRenderingContext2D, level: number) {
    const pulse = (0.28 + Math.sin(this.animClock * 10) * 0.16) * (0.65 + level * 0.35);
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse + 0.25})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, WORLD_WIDTH - 14, WORLD_HEIGHT - 14);

    // Inner radial crimson vignette around edges
    const grad = ctx.createRadialGradient(
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      WORLD_HEIGHT * 0.34,
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      WORLD_WIDTH * 0.62
    );
    grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${pulse * 0.65})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();
  }

  private drawThief(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { thief, archiveHook, heroId } = engine.state;
    const { derived } = engine;
    const appearance = getEvoAppearance(thief.evoLevel);
    const heroDef = getHeroDef(heroId);
    const heroFormName = getHeroFormName(heroId, thief.evoLevel);
    const pal = appearance.palette;
    const displayGlow = heroId === 'rogue' ? pal.glowColor : heroDef.glowColor;

    ctx.save();
    // 1. ALWAYS-VISIBLE IN-RUN COMBAT AURA (Single, Twin, or ☯ 四象合一神域!)
    if (derived.omniAuraActive) {
      this.drawCombatFootAura(ctx, thief.x, thief.y + 22, 'gold', Math.max(5, thief.auras.levels.gold));
      this.drawCombatFootAura(ctx, thief.x, thief.y + 22, 'frost', Math.max(5, thief.auras.levels.frost));
      this.drawCombatFootAura(ctx, thief.x, thief.y + 22, 'crit', Math.max(5, thief.auras.levels.crit));
    } else {
      this.drawCombatFootAura(ctx, thief.x, thief.y + 22, derived.activeAura, derived.activeAuraLevel);
      if (derived.secondaryAura) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        this.drawCombatFootAura(
          ctx,
          thief.x,
          thief.y + 22,
          derived.secondaryAura,
          Math.max(1, thief.auras.levels[derived.secondaryAura])
        );
        ctx.restore();
      }
    }

    // 2. Prestige Outer Halo Rings when F4 Cosmetic Skins are enabled
    if (archiveHook.activeIceAura) {
      ctx.save();
      ctx.translate(thief.x, thief.y + 22);
      ctx.scale(1, 0.46);
      ctx.rotate(this.animClock * 1.15);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (archiveHook.activeBpAura) {
      ctx.save();
      ctx.translate(thief.x, thief.y + 22);
      ctx.scale(1, 0.46);
      ctx.rotate(-this.animClock * 1.0);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([14, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Contact shadow + per-level evolutionary aura glow
    if (thief.evoLevel >= 1) {
      const auraR = (32 + Math.min(26, thief.evoLevel * 0.7)) * appearance.scale;
      const grad = ctx.createRadialGradient(thief.x, thief.y + 18, 4, thief.x, thief.y + 18, auraR);
      grad.addColorStop(0, `${pal.glowColor}66`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(thief.x, thief.y + 18, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(thief.x, thief.y + 24, 24 * appearance.scale, 10 * appearance.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Breathing idle + Attack Squash & Stretch (scaleX=1.22, scaleY=0.84)
    const idleBob = Math.sin(this.animClock * 4.5) * 2.2;
    let sx = 1;
    let sy = 1;
    const attackProgress = thief.attackAnimTimer > 0 ? Math.min(1, thief.attackAnimTimer / 0.14) : 0;
    if (attackProgress > 0) {
      sx = 1 + 0.22 * attackProgress;
      sy = 1 - 0.16 * attackProgress;
    }

    // Mythic Perk 👥 暗金影分身: draw gleaming dark-gold Phantom Thief Clone beside Thief!
    if (engine.hasBossPerk('shadow_clone')) {
      const cloneX = thief.x - thief.facing * 46;
      const cloneY = thief.y - 10 + Math.sin(this.animClock * 5.2 + 1.4) * 3.0;
      ctx.save();
      // Spectral golden-amber ring under clone
      const cg = ctx.createRadialGradient(cloneX, cloneY + 20, 4, cloneX, cloneY + 20, 34);
      cg.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      cg.addColorStop(0.6, 'rgba(180, 83, 9, 0.25)');
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cloneX, cloneY + 20, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.78;
      drawEvolvedThief({
        ctx,
        x: cloneX,
        y: cloneY,
        baseSize: 80,
        evoLevel: thief.evoLevel,
        heroId,
        godhoodLevel: Math.min(2, thief.godhoodLevel),
        equipMaskSkin: archiveHook.activeMaskSkin,
        facing: thief.facing,
        animClock: this.animClock + 0.6,
        attackProgress,
        squashX: sx,
        squashY: sy,
        atlas: this.atlas,
        compactPortrait: false,
      });
      ctx.globalAlpha = 0.92;
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = 'rgba(10, 9, 18, 0.85)';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.strokeText('👥 暗金影分身', cloneX, cloneY - 46);
      ctx.fillText('👥 暗金影分身', cloneX, cloneY - 46);
      ctx.restore();
    }

    // Berserker Passive 【裂地悬赏令】: crimson battle-fire aura while Boss/Elite is active!
    if (heroId === 'berserker' && thief.berserkerFrenzyActive) {
      const fPulse = 44 + Math.sin(this.animClock * 12) * 5;
      const fg = ctx.createRadialGradient(thief.x, thief.y - 4, 8, thief.x, thief.y - 4, fPulse);
      fg.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
      fg.addColorStop(0.55, 'rgba(239, 68, 68, 0.28)');
      fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(thief.x, thief.y - 4, fPulse, 0, Math.PI * 2);
      ctx.fill();
    }

    if (thief.ultimateHiddenTimer <= 0) {
      drawEvolvedThief({
        ctx,
        x: thief.x,
        y: thief.y - 6 + idleBob,
        baseSize: 94,
        evoLevel: thief.evoLevel,
        heroId,
        godhoodLevel: thief.godhoodLevel,
        equipMaskSkin: archiveHook.activeMaskSkin,
        facing: thief.facing,
        animClock: this.animClock,
        attackProgress,
        squashX: sx,
        squashY: sy,
        atlas: this.atlas,
        compactPortrait: false,
      });
    }

    // Overhead Per-Level Form Nametag ({evoLevel}阶 · {heroFormName}) + 神格X重 badge!
    const crownClearance =
      (appearance.scale - 1) * 40 +
      (appearance.hasDharmaWheel ? 22 : appearance.hasHeadHalo ? 13 : thief.evoLevel >= 2 ? 8 : 0);
    const bannerY = thief.y - 55 - crownClearance + idleBob * 0.5;
    if (thief.evoLevel >= 4) {
      const flick = Math.sin(this.animClock * 11) * 3;
      const fg = ctx.createRadialGradient(thief.x, bannerY, 4, thief.x, bannerY, 38 + flick);
      fg.addColorStop(0, `${displayGlow}66`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(thief.x, bannerY, 38 + flick, 0, Math.PI * 2);
      ctx.fill();
    }

    const titleText =
      thief.godhoodLevel > 0
        ? `✨神格${thief.godhoodLevel}重 · ${heroFormName}`
        : `${thief.evoLevel}阶 · ${heroFormName}`;
    ctx.font = 'bold 12px sans-serif';
    const tw = ctx.measureText(titleText).width + 18;
    ctx.fillStyle = 'rgba(10, 9, 18, 0.88)';
    ctx.strokeStyle = displayGlow;
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, thief.x - tw / 2, bannerY - 12, tw, 21, 10.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = heroId === 'rogue' ? pal.nameColor : '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(titleText, thief.x, bannerY + 2.5);

    // Gambler Passive: 5 Glowing Floating Mini Tarot Cards above Caster's head + Rotating Brass Fate Wheel VFX!
    if (heroId === 'gambler') {
      const handY = bannerY - 22;
      for (let slot = 0; slot < 5; slot++) {
        const cx = thief.x + (slot - 2) * 14;
        const suit = thief.gamblerHand[slot];
        ctx.save();
        ctx.translate(cx, handY + Math.sin(this.animClock * 5 + slot) * 1.5);
        if (suit) {
          const col = suit === 'gold' ? '#facc15' : suit === 'blue' ? '#38bdf8' : '#fb7185';
          ctx.fillStyle = '#141126';
          ctx.strokeStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = 7;
          ctx.lineWidth = 1.4;
          ctx.fillRect(-4.5, -6.5, 9, 13);
          ctx.strokeRect(-4.5, -6.5, 9, 13);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(15, 13, 28, 0.6)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1;
          ctx.fillRect(-4.5, -6.5, 9, 13);
          ctx.strokeRect(-4.5, -6.5, 9, 13);
        }
        ctx.restore();
      }

      if (engine.gamblerWheelVfx.active) {
        const wv = engine.gamblerWheelVfx;
        const prog = wv.life / wv.maxLife;
        const alpha = prog < 0.15 ? prog / 0.15 : prog > 0.8 ? (1 - prog) / 0.2 : 1;
        ctx.save();
        ctx.translate(thief.x, handY - 24);
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.rotate(this.animClock * (wv.isJackpot ? 14 : 9) * (1 - prog * 0.65));
        const wr = wv.isJackpot ? 30 : 22;
        ctx.strokeStyle = wv.isJackpot ? '#fef08a' : '#facc15';
        ctx.shadowColor = wv.isJackpot ? '#f59e0b' : '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, wr, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr);
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = wv.isJackpot ? '#fef08a' : '#7dd3fc';
        ctx.strokeStyle = '#09080f';
        ctx.lineWidth = 3;
        ctx.font = `bold ${wv.isJackpot ? 13 : 11}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeText(wv.label, 0, 4);
        ctx.fillText(wv.label, 0, 4);
        ctx.restore();
      }
    }

    // Perfect Dodge Haste Aura Glow around Thief!
    if (thief.dodgeBuffTimer > 0) {
      ctx.strokeStyle = '#7dd3fc';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(thief.x, thief.y - 4, 38 + Math.sin(this.animClock * 16) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Stunned Stars overhead if hit by Boss Red-Circle Slam!
    if (thief.stunTimer > 0) {
      const sy = bannerY - 18;
      for (let k = 0; k < 3; k++) {
        const a = this.animClock * 8 + (k * Math.PI * 2) / 3;
        this.drawMiniStar(ctx, thief.x + Math.cos(a) * 20, sy + Math.sin(a) * 5, 6, '#fde047');
      }
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`💫 眩晕 ${thief.stunTimer.toFixed(1)}s`, thief.x, sy - 10);
    }

    ctx.restore();
  }

  private drawCombatFootAura(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    aura: 'gold' | 'frost' | 'haste' | 'crit',
    level: number
  ) {
    const t = this.animClock;
    const rBase = 50 + Math.min(10, (level - 1) * 1.1);
    const pulse = 1 + Math.sin(t * 4.2) * 0.04;

    ctx.save();
    ctx.translate(cx, cy);

    if (aura === 'gold') {
      // 💰 金辉贪婪光环: warm golden floor glow + thick double runic rings + orbiting 4-point gold stars!
      ctx.save();
      ctx.scale(1, 0.48);
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, rBase * 1.25);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
      glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.30)');
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Outer thick golden runic ring
      ctx.save();
      ctx.rotate(t * 1.15);
      ctx.strokeStyle = '#fde047';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Runic notch ticks around outer ring
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (rBase - 5), Math.sin(a) * (rBase - 5));
        ctx.lineTo(Math.cos(a) * (rBase + 2), Math.sin(a) * (rBase + 2));
        ctx.stroke();
      }
      ctx.restore();

      // Inner counter-rotating dashed golden ring
      ctx.save();
      ctx.rotate(-t * 1.6);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, rBase * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();

      // 4 Orbiting gleaming four-point gold stars in isometric orbit
      for (let k = 0; k < 4; k++) {
        const a = t * 2.1 + (k * Math.PI) / 2;
        const ox = Math.cos(a) * (rBase * 1.04);
        const oy = Math.sin(a) * (rBase * 0.48) - 4 - Math.sin(t * 5 + k) * 3;
        this.drawFourPointStar(ctx, ox, oy, 6.5, '#fef08a', '#f59e0b');
      }
    } else if (aura === 'frost') {
      // ❄️ 玄霜减速光环: vivid neon cyan-blue hexagram (2.5px glowing runes) + orbiting ice crystals!
      ctx.save();
      ctx.scale(1, 0.48);
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, rBase * 1.25);
      glow.addColorStop(0, 'rgba(125, 211, 252, 0.52)');
      glow.addColorStop(0.6, 'rgba(14, 165, 233, 0.28)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(t * 1.35);
      ctx.strokeStyle = '#7dd3fc';
      ctx.shadowColor = '#0ea5e9';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3 + tri * (Math.PI / 3);
          const px = Math.cos(ang) * (rBase - 3);
          const py = Math.sin(ang) * (rBase - 3);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // 6 Orbiting Ice Crystal Shards
      for (let k = 0; k < 6; k++) {
        const a = -t * 1.9 + (k * Math.PI) / 3;
        const ox = Math.cos(a) * (rBase * 1.02);
        const oy = Math.sin(a) * (rBase * 0.48) - 5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(3.5, 0);
        ctx.lineTo(0, 6);
        ctx.lineTo(-3.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (aura === 'haste') {
      // ⚡ 疾风狂暴光环: emerald-cyan swirling wind blades + electric arcs!
      ctx.save();
      ctx.scale(1, 0.48);
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, rBase * 1.22);
      glow.addColorStop(0, 'rgba(52, 211, 153, 0.5)');
      glow.addColorStop(0.6, 'rgba(16, 185, 129, 0.24)');
      glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * 1.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(t * 2.8);
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 12;
      // 4 swirling wind blades
      for (let k = 0; k < 4; k++) {
        const startA = (k * Math.PI) / 2;
        ctx.strokeStyle = k % 2 === 0 ? '#6ee7b7' : '#22d3ee';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, rBase * 0.94, startA, startA + 0.95);
        ctx.stroke();

        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, rBase * 0.66, startA + 0.35, startA + 1.2);
        ctx.stroke();
      }
      ctx.restore();

      // Electric lightning zigzags crackling on outer edge
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        const a = t * 4.5 + (k * Math.PI * 2) / 3;
        const x1 = Math.cos(a) * rBase;
        const y1 = Math.sin(a) * rBase * 0.48;
        const x2 = Math.cos(a + 0.38) * (rBase * 0.85);
        const y2 = Math.sin(a + 0.38) * (rBase * 0.48) - 8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo((x1 + x2) * 0.5 + Math.sin(t * 30 + k) * 4, (y1 + y2) * 0.5 - 4);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    } else {
      // 🔥 破甲裁决光环: crimson-gold judgement sigil + rising ember sparks!
      ctx.save();
      ctx.scale(1, 0.48);
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, rBase * 1.25);
      glow.addColorStop(0, 'rgba(251, 113, 133, 0.54)');
      glow.addColorStop(0.55, 'rgba(225, 29, 72, 0.28)');
      glow.addColorStop(1, 'rgba(225, 29, 72, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(t * 1.45);
      ctx.strokeStyle = '#fb7185';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, rBase * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Crimson-gold 8-point judgement star & inner square
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.1;
      for (let sq = 0; sq < 2; sq++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + sq * (Math.PI / 4);
          const px = Math.cos(ang) * (rBase - 4);
          const py = Math.sin(ang) * (rBase - 4);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // Rising ember sparks
      for (let k = 0; k < 6; k++) {
        const phase = (t * 1.6 + k * 0.37) % 1;
        const ang = k * 1.05 + t * 0.9;
        const ex = Math.cos(ang) * (rBase * 0.78);
        const ey = Math.sin(ang) * (rBase * 0.38) - phase * 28;
        ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#fb7185';
        ctx.globalAlpha = 1 - phase;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8 * (1 - phase * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawFourPointStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    fill: string,
    glow: string
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 8;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
    ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
    ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
    ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    const isPig = e.kind === 'gold_pig';
    const isTreasureGoblin = e.kind === 'treasure_goblin';
    const isBoss =
      e.kind === 'stage_boss' || e.kind === 'final_boss' || e.kind === 'phantom_beast';
    const drawSize = 62 * e.scale;

    ctx.save();
    // Golden Pig / Mimic Treasure radiant halo / Boss ambient floor glow
    if (isPig || isTreasureGoblin) {
      const pulse = 38 + Math.sin(this.animClock * 9) * 6;
      const g = ctx.createRadialGradient(e.x, e.y, 6, e.x, e.y, pulse);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      g.addColorStop(0.55, 'rgba(245, 158, 11, 0.30)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.isDoomReaper) {
      // ☠️ 终焉裁决死神: Rotating crimson-violet Doom Reaper Aura + Orbiting Death Scythes!
      const g = ctx.createRadialGradient(e.x, e.y + 8, 8, e.x, e.y + 8, 72);
      g.addColorStop(0, 'rgba(220, 38, 38, 0.72)');
      g.addColorStop(0.55, 'rgba(126, 34, 206, 0.44)');
      g.addColorStop(1, 'rgba(15, 5, 25, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y + 8, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(e.x, e.y + 8, 46, this.animClock * 3.8, this.animClock * 3.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (isBoss) {
      const g = ctx.createRadialGradient(e.x, e.y + 8, 6, e.x, e.y + 8, 56);
      g.addColorStop(0, e.abyssEnraged ? 'rgba(239, 68, 68, 0.72)' : e.bossEnraged ? 'rgba(250, 204, 21, 0.56)' : e.themeColor ? `${e.themeColor}66` : 'rgba(239, 68, 68, 0.44)');
      g.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y + 8, 56, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.abyssEnraged || e.abyssRankTier > 0) {
      // W41+ Monster Rank Tier Aura Ring (深渊I阶紫 / 魔化II阶绯红 / 混沌III阶烈焰 / 终焉不朽血红)
      const rankColors = ['', 'rgba(192,132,252,0.52)', 'rgba(244,63,94,0.56)', 'rgba(251,146,60,0.6)', 'rgba(239,68,68,0.72)'];
      ctx.save();
      ctx.strokeStyle = e.abyssEnraged ? 'rgba(239, 68, 68, 0.95)' : rankColors[e.abyssRankTier];
      ctx.lineWidth = e.abyssEnraged ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 12, e.radius + 4, Math.max(7, (e.radius + 4) * 0.46), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hit Squash
    let sx = 1;
    let sy = 1;
    if (e.squashTimer > 0) {
      sx = 1.16;
      sy = 0.86;
    }

    // Facing direction towards next waypoint
    const wp = ROAD_WAYPOINTS[e.waypointIndex];
    const facing: 1 | -1 = wp && wp.x < e.x ? -1 : 1;

    // 100% Hand-Painted Dark-Fantasy 2.5D Sprites for ALL Monsters, Mimics, Pigs & Bosses!
    drawDistinctMonster({
      ctx,
      enemy: e,
      drawSize,
      facing,
      animClock: this.animClock,
      sx,
      sy,
      atlas: this.atlas,
    });

    const walkBob = e.stunTimer > 0 ? 0 : Math.abs(Math.sin(this.animClock * 9 + e.id)) * 3.5;

    // 1. Frost Slow Rim
    if (e.slowTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(e.x, e.y - walkBob, e.radius * 1.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Absorb Barrier Ring (Blue Glacial/Arcane OR Golden Raid Boss Enrage Shield!)
    if (e.barrierHp > 0) {
      const br = Math.max(21, e.radius * 1.32);
      ctx.save();
      ctx.strokeStyle = e.isGoldenShield ? 'rgba(250, 204, 21, 0.95)' : 'rgba(56, 189, 248, 0.92)';
      ctx.fillStyle = e.isGoldenShield ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = e.isGoldenShield ? 3.0 : 2.2;
      ctx.beginPath();
      ctx.arc(e.x, e.y - walkBob, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Haste / Venom Sprint / Overdrive streaks
    if (e.hasteTimer > 0 || e.frenzied || e.overdriveActive) {
      ctx.strokeStyle = e.overdriveActive ? 'rgba(239, 68, 68, 0.9)' : e.frenzied ? 'rgba(163, 230, 53, 0.85)' : 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 1.8;
      const dir = -facing;
      for (let k = -1; k <= 1; k++) {
        const lx = e.x + dir * (e.radius + 4);
        const ly = e.y - 2 + k * 7;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + dir * 11, ly);
        ctx.stroke();
      }
    }

    // 4. Armor Shred (Crit Aura / Cannon Tower)
    if ((e.armorShredTimer > 0 || e.cannonShredTimer > 0) && !isPig) {
      ctx.strokeStyle = e.cannonShredTimer > 0 ? 'rgba(251, 146, 60, 0.9)' : 'rgba(251, 113, 133, 0.8)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(e.x - 6, e.y + drawSize * 0.22);
      ctx.lineTo(e.x + 6, e.y + drawSize * 0.34);
      ctx.moveTo(e.x + 6, e.y + drawSize * 0.22);
      ctx.lineTo(e.x - 6, e.y + drawSize * 0.34);
      ctx.stroke();
    }

    // Trial 6 OR Raid Boss 1.2s Unstoppable Phase Barrier: Visible Radiant Invulnerability Dome!
    if (e.shieldActiveTimer > 0 || e.phaseBarrierTimer > 0) {
      const isPhase = e.phaseBarrierTimer > 0;
      const shieldR = Math.max(24, e.radius * (isPhase ? 1.56 : 1.45));
      const pulse = 0.72 + Math.sin(this.animClock * 16) * 0.22;
      ctx.save();
      const sg = ctx.createRadialGradient(e.x - 5, e.y - 8, 4, e.x, e.y, shieldR);
      if (isPhase) {
        sg.addColorStop(0, 'rgba(254, 226, 226, 0.42)');
        sg.addColorStop(0.65, 'rgba(251, 113, 133, 0.28)');
        sg.addColorStop(1, 'rgba(250, 204, 21, 0.68)');
      } else {
        sg.addColorStop(0, 'rgba(254, 249, 195, 0.36)');
        sg.addColorStop(0.7, 'rgba(250, 204, 21, 0.24)');
        sg.addColorStop(1, 'rgba(234, 179, 8, 0.55)');
      }
      ctx.fillStyle = sg;
      ctx.strokeStyle = isPhase
        ? `rgba(254, 240, 138, ${pulse})`
        : `rgba(254, 240, 138, ${pulse})`;
      ctx.lineWidth = isPhase ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 2, shieldR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (e.trackProgress < 0.11 && !e.isChallenge && !isPig) {
      // Subtle Portal Momentum Ward shimmer while emerging from spawn corridor (first 11% track)
      ctx.save();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(e.x, e.y - walkBob, e.radius * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Spinning Yellow Stun Stars
    if (e.stunTimer > 0) {
      const starY = e.y - drawSize * 0.48;
      for (let k = 0; k < 3; k++) {
        const a = this.animClock * 6.5 + (k * Math.PI * 2) / 3;
        const starX = e.x + Math.cos(a) * 18;
        const syOff = Math.sin(a) * 5;
        this.drawMiniStar(ctx, starX, starY + syOff, 5, '#fde047');
      }
    }

    // HP Bar + Ice/Golden Shield Bar + Treasure Mimic Pulsing Callout!
    const hoverOffset = e.species === 'gargoyle' ? 14 : e.species === 'necromancer' ? 6 : 0;
    const barW = isBoss || isPig || isTreasureGoblin ? 68 : 40;
    const barH = isBoss || isPig || isTreasureGoblin ? 7 : 5;
    const barX = e.x - barW / 2;
    const barY = e.y - drawSize * (isBoss ? 0.74 : 0.62) - 6 - hoverOffset;

    ctx.fillStyle = 'rgba(8, 10, 18, 0.92)';
    ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);
    ctx.strokeStyle = isBoss ? 'rgba(250, 204, 21, 0.65)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);

    if (isPig) {
      const ratio = Math.max(0, e.lifetime / Math.max(1, e.maxLifetime));
      ctx.fillStyle = e.pigEpochTier === 3 ? '#f0abfc' : e.pigEpochTier === 2 ? '#7dd3fc' : '#fde047';
      ctx.fillRect(barX, barY, barW * ratio, barH);
      ctx.fillStyle = e.accentColor ?? '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${e.name} · ${e.lifetime.toFixed(1)}s`, e.x, barY - 4);
    } else {
      const ratio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
      ctx.fillStyle = isTreasureGoblin ? '#facc15' : isBoss ? '#ef4444' : e.isChallenge ? (e.themeColor ?? '#c084fc') : '#22c55e';
      ctx.fillRect(barX, barY, barW * ratio, barH);

      if (e.barrierHp > 0 && e.maxBarrierHp > 0) {
        const bRatio = Math.max(0, Math.min(1, e.barrierHp / e.maxBarrierHp));
        ctx.fillStyle = 'rgba(10, 10, 15, 0.85)';
        ctx.fillRect(barX - 1, barY - 5, barW + 2, 4);
        ctx.fillStyle = e.isGoldenShield ? '#fde047' : '#38bdf8';
        ctx.fillRect(barX, barY - 4, barW * bRatio, 3);
      }

      if (isTreasureGoblin) {
        const bounce = Math.sin(this.animClock * 12) * 3;
        const callout = '🌟【点击暴击夺宝!】';
        ctx.font = 'bold 12px sans-serif';
        const cw = ctx.measureText(callout).width + 14;
        ctx.fillStyle = 'rgba(120, 53, 15, 0.95)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        this.roundRect(ctx, e.x - cw / 2, barY - 26 + bounce, cw, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(callout, e.x, barY - 12 + bounce);
      } else if (isBoss) {
        ctx.fillStyle = e.isDoomReaper ? '#f87171' : e.abyssEnraged ? '#fca5a5' : e.bossEnraged ? '#fef08a' : '#fecaca';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        const statusSuffix = e.isDoomReaper
          ? ' [终焉霸体]'
          : e.abyssEnraged
          ? ' [灭世狂暴×3速]'
          : e.bossEnraged
          ? ' [狂暴]'
          : '';
        ctx.fillText(
          `${e.name}${statusSuffix} · 甲${e.armor}`,
          e.x,
          barY - (e.barrierHp > 0 ? 8 : 5)
        );
      } else if (e.isChallenge && (e.challengeEpoch ?? 0) >= 1) {
        ctx.fillStyle = e.accentColor ?? '#f5d0fe';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        const traitSuffix = e.buffTag ? ` ${e.buffTag}` : '';
        ctx.fillText(`${e.name}${traitSuffix}`, e.x, barY - (e.barrierHp > 0 ? 8 : 5));
      }
    }

    // 4-Hero Class Debuff Overlays: Necro Soul Curse wisps, Berserker Bounty Skull, Gambler Spade Vuln!
    if (e.soulCurseTimer > 0 && e.soulCurseStacks > 0) {
      const wispCount = Math.min(3, e.soulCurseStacks);
      for (let w = 0; w < wispCount; w++) {
        const wa = this.animClock * 4.8 + (w * Math.PI * 2) / wispCount;
        const wx = e.x + Math.cos(wa) * (e.radius + 7);
        const wy = e.y - 6 + Math.sin(wa) * 8;
        ctx.fillStyle = '#34d399';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(wx, wy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(wx, wy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }
    if (e.bountyMarkTimer > 0 && !isPig) {
      ctx.fillStyle = '#fdba74';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.5;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('💀悬赏×3', e.x, barY - (isBoss ? 19 : 7));
      ctx.fillText('💀悬赏×3', e.x, barY - (isBoss ? 19 : 7));
    } else if (e.gamblerVulnTimer > 0 && !isPig) {
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♠+60%', e.x, barY - (isBoss ? 19 : 6));
    }

    ctx.restore();
  }

  private drawGoldenSkeletons(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.goldenSkeletons.length; i++) {
      const sk = engine.goldenSkeletons[i];
      if (!sk.active) continue;

      ctx.save();
      ctx.save();
      ctx.translate(sk.x, sk.y + 16);
      ctx.scale(1, 0.45);
      ctx.rotate(this.animClock * 2.2 + sk.id);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.78)';
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(sk.x, sk.y + 17, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const bob = Math.sin(this.animClock * 9 + sk.id) * 1.8;
      const lunge = sk.attackAnimTimer > 0 ? Math.sin((sk.attackAnimTimer / 0.22) * Math.PI) : 0;
      const sx = 1 + lunge * 0.18;
      const sy = 1 - lunge * 0.1;
      this.drawSpriteCentered(
        ctx,
        'summon_gold_skeleton',
        sk.x + sk.facing * lunge * 7,
        sk.y - 6 + bob,
        62,
        sk.facing,
        sx,
        sy,
        'none'
      );

      const remainRatio = Math.max(0, 1 - sk.life / Math.max(1, sk.maxLife));
      const bw = 32;
      ctx.fillStyle = 'rgba(8, 12, 16, 0.8)';
      ctx.fillRect(sk.x - bw / 2, sk.y - 38, bw, 4);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(sk.x - bw / 2, sk.y - 38, bw * remainRatio, 4);
      ctx.restore();
    }
  }

  private drawHeroUltimateGroundLayer(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    if (engine.rogueShadowArray.active) {
      const arr = engine.rogueShadowArray;
      const fade = arr.life > 1.85 ? Math.max(0, 1 - (arr.life - 1.85) / 0.3) : Math.min(1, arr.life / 0.22);
      ctx.save();
      const vig = ctx.createRadialGradient(arr.x, arr.y, arr.radius * 0.7, arr.x, arr.y, 720);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, `rgba(18, 6, 36, ${0.58 * fade})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      ctx.translate(arr.x, arr.y);
      ctx.globalAlpha = fade;
      const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, arr.radius);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.38)');
      grad.addColorStop(0.65, 'rgba(88, 28, 135, 0.22)');
      grad.addColorStop(1, 'rgba(15, 6, 32, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, arr.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.animClock * 0.75);
      ctx.strokeStyle = '#c084fc';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, arr.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let v = 0; v <= 3; v++) {
          const a = (v * Math.PI * 2) / 3 + (tri * Math.PI) / 3;
          const px = Math.cos(a) * arr.radius * 0.92;
          const py = Math.sin(a) * arr.radius * 0.92;
          if (v === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    if (engine.gamblerSpadeMatrix.active) {
      const m = engine.gamblerSpadeMatrix;
      const fade = m.swordDropped ? Math.max(0, 1 - m.swordLife / 0.95) : Math.min(1, m.life / 0.25);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.globalAlpha = fade;

      const bg = ctx.createRadialGradient(0, 0, 18, 0, 0, m.radius);
      bg.addColorStop(0, 'rgba(20, 14, 34, 0.68)');
      bg.addColorStop(0.65, 'rgba(133, 77, 14, 0.32)');
      bg.addColorStop(1, 'rgba(10, 8, 20, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * 0.94, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
      ctx.lineWidth = 1.2;
      const step = 42;
      for (let g = -m.radius; g <= m.radius; g += step) {
        ctx.beginPath();
        ctx.moveTo(g, -m.radius);
        ctx.lineTo(g, m.radius);
        ctx.moveTo(-m.radius, g);
        ctx.lineTo(m.radius, g);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = '#facc15';
      ctx.shadowColor = '#eab308';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (!m.swordDropped) {
        const pct = Math.min(1, m.life / m.maxLife);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, m.radius - 10, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
      }

      const suits = [
        { ch: '♠', col: '#fef08a' },
        { ch: '♥', col: '#fb7185' },
        { ch: '♦', col: '#38bdf8' },
        { ch: '♣', col: '#c084fc' },
      ];
      for (let i = 0; i < 4; i++) {
        const a = this.animClock * 0.8 + (i * Math.PI) / 2;
        const hx = Math.cos(a) * (m.radius * 0.78);
        const hy = Math.sin(a) * (m.radius * 0.78);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.fillStyle = 'rgba(15, 11, 28, 0.88)';
        ctx.strokeStyle = suits[i].col;
        ctx.lineWidth = 2;
        this.roundRect(ctx, -16, -22, 32, 44, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = suits[i].col;
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(suits[i].ch, 0, 8);
        ctx.restore();
      }
      ctx.restore();
    }

    if (engine.berserkerGuillotine.active) {
      const g = engine.berserkerGuillotine;
      ctx.save();
      ctx.translate(g.x, g.y);
      if (!g.impacted) {
        const p = Math.min(1, g.life / g.impactTime);
        ctx.strokeStyle = '#fb923c';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius * (1.15 - p * 0.15), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-g.radius * 0.5, 0);
        ctx.lineTo(g.radius * 0.5, 0);
        ctx.moveTo(0, -g.radius * 0.5);
        ctx.lineTo(0, g.radius * 0.5);
        ctx.stroke();
      } else {
        const fade = g.craterLife > 4.2 ? Math.max(0, (5.0 - g.craterLife) / 0.8) : 1;
        ctx.globalAlpha = fade;
        const cg = ctx.createRadialGradient(0, 0, 16, 0, 0, g.radius);
        cg.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
        cg.addColorStop(0.4, 'rgba(234, 88, 12, 0.42)');
        cg.addColorStop(0.8, 'rgba(127, 29, 29, 0.34)');
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fde047';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + 0.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a + 0.12) * g.radius * 0.45, Math.sin(a + 0.12) * g.radius * 0.45);
          ctx.lineTo(Math.cos(a - 0.08) * g.radius * 0.88, Math.sin(a - 0.08) * g.radius * 0.88);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (engine.berserkerCleave.active) {
      const c = engine.berserkerCleave;
      const p = c.life / c.maxLife;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = '#fb923c';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 10 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * p, c.angle - 1.15, c.angle + 1.15);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * p * 0.92, c.angle - 0.95, c.angle + 0.95);
      ctx.stroke();
      ctx.restore();
    }

    if (engine.necroBoneDragon.active) {
      const d = engine.necroBoneDragon;
      const gateFade = d.life > 1.9 ? Math.max(0, (d.maxLife - d.life) / 0.5) : 1;
      ctx.save();
      ctx.translate(912, 586);
      ctx.globalAlpha = gateFade;
      ctx.rotate(-this.animClock * 3.8);
      const vg = ctx.createRadialGradient(0, 0, 8, 0, 0, 96);
      vg.addColorStop(0, 'rgba(167, 243, 208, 0.9)');
      vg.addColorStop(0.5, 'rgba(16, 185, 129, 0.58)');
      vg.addColorStop(1, 'rgba(6, 78, 59, 0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  private drawHeroUltimateForegroundLayer(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    if (engine.rogueShadowArray.active) {
      const arr = engine.rogueShadowArray;
      const spriteKey = getThiefSpriteKeyForEvo(engine.state.thief.evoLevel, 'rogue');
      if (arr.life < 1.82) {
        ctx.save();
        for (let k = 0; k < 6; k++) {
          const baseA = (k * Math.PI) / 3 + this.animClock * 2.8;
          const dashPhase = Math.sin(this.animClock * 15 + k * 1.4);
          const dist = arr.radius * (0.35 + Math.abs(dashPhase) * 0.55);
          const cx = arr.x + Math.cos(baseA) * dist;
          const cy = arr.y + Math.sin(baseA) * dist;
          const facing: 1 | -1 = Math.cos(baseA) >= 0 ? -1 : 1;

          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = k % 2 === 0 ? '#c084fc' : '#facc15';
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 12;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(arr.x - Math.cos(baseA) * dist * 0.5, arr.y - Math.sin(baseA) * dist * 0.5);
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.globalAlpha = 0.72;
          this.drawSpriteCentered(ctx, spriteKey, cx, cy, 78, facing, 1.08, 0.94, 'none');
          ctx.restore();
        }
        ctx.restore();
      }
    }

    if (engine.gamblerSpadeMatrix.active && engine.gamblerSpadeMatrix.swordDropped) {
      const m = engine.gamblerSpadeMatrix;
      const p = Math.min(1, m.swordLife / 0.2);
      const fade = m.swordLife > 0.55 ? Math.max(0, 1 - (m.swordLife - 0.55) / 0.4) : 1;
      const dropY = m.y - (1 - p) * 280;
      ctx.save();
      ctx.translate(m.x, dropY);
      ctx.globalAlpha = fade;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 24;

      const bGrad = ctx.createLinearGradient(-22, -160, 22, 10);
      bGrad.addColorStop(0, '#1e1b4b');
      bGrad.addColorStop(0.5, '#facc15');
      bGrad.addColorStop(1, '#fef9c3');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(22, -26);
      ctx.lineTo(16, -155);
      ctx.lineTo(-16, -155);
      ctx.lineTo(-22, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#eab308';
      ctx.fillRect(-52, -165, 104, 14);
      ctx.fillStyle = '#0f0c1d';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♠', 0, -68);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-7, -210, 14, 46);
      ctx.beginPath();
      ctx.arc(0, -216, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (
      engine.berserkerGuillotine.active &&
      (!engine.berserkerGuillotine.impacted || engine.berserkerGuillotine.craterLife < 0.45)
    ) {
      const g = engine.berserkerGuillotine;
      const fallP = g.impacted ? 1 : Math.min(1, g.life / g.impactTime);
      const fade = g.impacted ? Math.max(0, 1 - g.craterLife / 0.45) : 1;
      const dropY = g.y - (1 - fallP * fallP) * 320;
      ctx.save();
      ctx.translate(g.x, dropY);
      ctx.globalAlpha = fade;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.fillRect(-7, -180, 14, 190);
      ctx.strokeRect(-7, -180, 14, 190);
      const aGrad = ctx.createRadialGradient(0, -36, 10, 0, -36, 78);
      aGrad.addColorStop(0, '#fef08a');
      aGrad.addColorStop(0.5, '#f97316');
      aGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = aGrad;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 7, -64);
        ctx.quadraticCurveTo(s * 84, -92, s * 78, -28);
        ctx.quadraticCurveTo(s * 84, 24, s * 7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (engine.necroBoneDragon.active) {
      const d = engine.necroBoneDragon;
      const entry = this.atlas.get('vfx_bone_dragon');
      ctx.save();

      const tailDx = -Math.cos(d.angle);
      const tailDy = -Math.sin(d.angle);
      for (let w = 0; w < 10; w++) {
        const dist = 36 + w * 22;
        const sway = Math.sin(this.animClock * 12 + w * 0.9) * (16 + w * 2.5);
        const perpX = -tailDy * sway;
        const perpY = tailDx * sway;
        const wx = d.x + tailDx * dist + perpX;
        const wy = d.y + tailDy * dist + perpY;
        const wa = Math.max(0.1, 0.85 - w * 0.08);
        ctx.globalAlpha = wa;
        ctx.fillStyle = w % 2 === 0 ? '#34d399' : '#6ee7b7';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(wx, wy, Math.max(4, 15 - w * 1.1), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 0.96;
      ctx.translate(d.x, d.y - 12);
      const facing: 1 | -1 = Math.cos(d.angle) >= 0 ? 1 : -1;
      const flapScaleY = 1 + Math.sin(this.animClock * 16) * 0.08;
      ctx.scale(facing, flapScaleY);
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 24;
      if (entry && entry.loaded) {
        const sz = 236;
        ctx.drawImage(entry.img, -sz * 0.5, -sz * 0.5, sz, sz);
      }
      ctx.restore();
    }
  }

  private drawSpriteCentered(
    ctx: CanvasRenderingContext2D,
    key: SpriteKey,
    x: number,
    y: number,
    size: number,
    facing: 1 | -1,
    scaleX: number,
    scaleY: number,
    tint: 'none' | 'white' | 'frost'
  ) {
    const entry = this.atlas.get(key);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * scaleX, scaleY);

    if (entry && entry.loaded) {
      const src =
        tint === 'white' && entry.whiteFlash
          ? entry.whiteFlash
          : tint === 'frost' && entry.frostTint
          ? entry.frostTint
          : entry.img;
      ctx.drawImage(src, -size / 2, -size / 2, size, size);
    } else {
      // Crisp fallback emblem while PNG loads
      ctx.fillStyle = tint === 'white' ? '#ffffff' : tint === 'frost' ? '#38bdf8' : '#d97706';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSlashArcs(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.slashArcs.length; i++) {
      const s = engine.slashArcs[i];
      if (!s.active) continue;
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 5 * (1 - t * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + t * 14, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.shockwaves.length; i++) {
      const sw = engine.shockwaves[i];
      if (!sw.active) continue;
      const t = sw.life / sw.maxLife;
      const r = 12 + sw.maxRadius * (1 - Math.pow(1 - t, 2));
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.projectiles.length; i++) {
      const p = engine.projectiles[i];
      if (!p.active) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      if (p.kind === 'sword_slash') {
        // TianShu: 剑气裂空 — huge piercing golden-cyan slash wave!
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 16;
        ctx.lineWidth = p.isCrit ? 7.5 : 5.5;
        ctx.beginPath();
        ctx.arc(-8, 0, p.isCrit ? 30 : 24, -1.15, 1.15);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-6, 0, p.isCrit ? 26 : 20, -0.9, 0.9);
        ctx.stroke();
      } else if (p.kind === 'agi_wave' || p.kind === 'int_wave') {
        // Glowing crescent energy wave (ignores armor!)
        const isPhys = p.kind === 'agi_wave';
        ctx.strokeStyle = isPhys ? '#fb923c' : '#38bdf8';
        ctx.shadowColor = isPhys ? '#f97316' : '#0284c7';
        ctx.shadowBlur = 10;
        ctx.lineWidth = p.isCrit ? 5 : 3.5;
        ctx.beginPath();
        ctx.arc(-4, 0, p.isCrit ? 17 : 13, -1.05, 1.05);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-4, 0, p.isCrit ? 15 : 11, -0.75, 0.75);
        ctx.stroke();
      } else if (p.kind === 'storm_bolt') {
        // Spinning golden thunder hammer
        ctx.rotate(this.animClock * 18);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-9, -6, 18, 10);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-2, 4, 4, 11);
      } else if (p.kind === 'flying_sword') {
        // Boss Perk 🗡️ 万剑归宗: Luminous Ethereal Cyan-Gold Floating Flying Sword + Comet Trail!
        const trailLen = 46;
        const tGrad = ctx.createLinearGradient(-trailLen, 0, 14, 0);
        tGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        tGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.55)');
        tGrad.addColorStop(1, 'rgba(224, 242, 254, 0.95)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-trailLen, -4.5);
        ctx.lineTo(-trailLen, 4.5);
        ctx.closePath();
        ctx.fill();

        // Ethereal Sword Blade
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(3, -4.2);
        ctx.lineTo(-10, -2.4);
        ctx.lineTo(-10, 2.4);
        ctx.lineTo(3, 4.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Golden Crossguard & Pommel
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-12, -7.5, 3.2, 15);
        ctx.fillRect(-18, -2, 6, 4);
      } else if (p.kind === 'ricochet_coin') {
        // Boss Perk 🪙 弹射金镖: Electrified Gold-Cyan Ricochet Coin with Double Comet Trail!
        const trailLen = 40;
        const trailGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
        trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        trailGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.65)');
        trailGrad.addColorStop(1, 'rgba(254, 249, 195, 0.98)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.moveTo(0, -5.5);
        ctx.lineTo(-trailLen, -1);
        ctx.lineTo(-trailLen, 1);
        ctx.lineTo(0, 5.5);
        ctx.closePath();
        ctx.fill();

        const coinScaleX = 0.4 + 0.6 * Math.abs(Math.cos(this.animClock * 26 + p.spinPhase));
        const r = 8.6;
        ctx.save();
        ctx.scale(coinScaleX, 1);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-2.5, -2.5, 5, 5);
        ctx.restore();
      } else if (p.kind === 'mother_coin') {
        // Hero ① Rogue Passive 【诡盗母钱轮】: 44px Serrated Spinning Purple-Gold Gear Mother Coin!
        const rot = this.animClock * 20 + p.spinPhase;
        ctx.rotate(rot);
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 18;
        const outerR = 22;
        const innerR = 16;
        const teeth = 12;
        const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, outerR);
        g.addColorStop(0, '#fef9c3');
        g.addColorStop(0.55, '#facc15');
        g.addColorStop(0.85, '#c084fc');
        g.addColorStop(1, '#6b21a8');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let t = 0; t < teeth * 2; t++) {
          const a = (t * Math.PI) / teeth;
          const r = t % 2 === 0 ? outerR : innerR;
          if (t === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2e1065';
        ctx.fillRect(-5.5, -5.5, 11, 11);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-5.5, -5.5, 11, 11);
      } else if (p.kind === 'tarot_gold' || p.kind === 'tarot_blue' || p.kind === 'tarot_red') {
        // Hero ② Gambler Basic: Spinning Glowing Tri-Color Tarot Cards + Arcane Ribbon Trail!
        const cardCol =
          p.kind === 'tarot_gold' ? '#facc15' : p.kind === 'tarot_blue' ? '#38bdf8' : '#fb7185';
        const trailLen = 38;
        const tGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
        tGrad.addColorStop(0, 'rgba(0,0,0,0)');
        tGrad.addColorStop(0.6, `${cardCol}66`);
        tGrad.addColorStop(1, `${cardCol}ee`);
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(-trailLen, -1);
        ctx.lineTo(-trailLen, 1);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.rotate(this.animClock * 16 + p.spinPhase);
        ctx.shadowColor = cardCol;
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#141126';
        ctx.strokeStyle = cardCol;
        ctx.lineWidth = 2.0;
        ctx.fillRect(-6.5, -9.5, 13, 19);
        ctx.strokeRect(-6.5, -9.5, 13, 19);
        ctx.fillStyle = cardCol;
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.kind === 'tarot_gold' ? '★' : p.kind === 'tarot_blue' ? '♠' : '♦', 0, 3.5);
        ctx.restore();
      } else if (p.kind === 'lava_axe') {
        // Hero ③ Berserker Basic: Spinning Molten-Lava Chained Battleaxe + Fiery Trail!
        const trailLen = 42;
        const tGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
        tGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        tGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.55)');
        tGrad.addColorStop(1, 'rgba(254, 240, 138, 0.92)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(-trailLen, -1.5);
        ctx.lineTo(-trailLen, 1.5);
        ctx.lineTo(0, 7);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.rotate(this.animClock * 20 + p.spinPhase);
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#44403c';
        ctx.fillRect(-2.2, -13, 4.4, 26);
        const bladeGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
        bladeGrad.addColorStop(0, '#fef08a');
        bladeGrad.addColorStop(0.5, '#f97316');
        bladeGrad.addColorStop(1, '#991b1b');
        ctx.fillStyle = bladeGrad;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 2, -5);
          ctx.quadraticCurveTo(side * 16, -12, side * 14, 0);
          ctx.quadraticCurveTo(side * 16, 12, side * 2, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      } else if (p.kind === 'soul_orb') {
        // Hero ④ Necromancer Basic: Emerald-Gold Soul-Fire Skull Orb + Ghostly Wisp Trail!
        const trailLen = 38;
        const tGrad = ctx.createLinearGradient(-trailLen, 0, 6, 0);
        tGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
        tGrad.addColorStop(0.55, 'rgba(16, 185, 129, 0.52)');
        tGrad.addColorStop(1, 'rgba(167, 243, 208, 0.95)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-trailLen, -6);
        ctx.lineTo(-trailLen * 0.72, 0);
        ctx.lineTo(-trailLen, 6);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 14;
        const og = ctx.createRadialGradient(-2, -2, 1, 0, 0, 9.5);
        og.addColorStop(0, '#fef9c3');
        og.addColorStop(0.45, '#34d399');
        og.addColorStop(1, '#065f46');
        ctx.fillStyle = og;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#022c22';
        ctx.fillRect(1, -3.2, 2.6, 2.2);
        ctx.fillRect(1, 1.0, 2.6, 2.2);
      } else if (p.kind === 'coin' || p.kind === 'dagger') {
        // Thrown Spinning Gleaming Square-Hole Gold Coin (方孔金币) + Golden Comet Ribbon Trail!
        const trailLen = 34;
        const trailGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
        trailGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
        trailGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.42)');
        trailGrad.addColorStop(1, 'rgba(254, 240, 138, 0.92)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(-trailLen, -0.8);
        ctx.lineTo(-trailLen, 0.8);
        ctx.lineTo(0, 4.5);
        ctx.closePath();
        ctx.fill();

        // Bright white-gold core streak
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-trailLen * 0.6, 0);
        ctx.lineTo(0, 0);
        ctx.stroke();

        // Spinning Coin Face (mid-air flip rotation)
        const coinScaleX = 0.35 + 0.65 * Math.abs(Math.cos(this.animClock * 20 + p.spinPhase));
        const r = 7.8;
        ctx.save();
        ctx.scale(coinScaleX, 1);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 10;

        // Metallic gold radial gradient face
        const faceGrad = ctx.createRadialGradient(-2.2, -2.2, 1, 0, 0, r);
        faceGrad.addColorStop(0, '#fef9c3');
        faceGrad.addColorStop(0.45, '#fef08a');
        faceGrad.addColorStop(0.8, '#facc15');
        faceGrad.addColorStop(1, '#ca8a04');
        ctx.fillStyle = faceGrad;
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner specular rim highlight
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(0, 0, r - 2.2, 0, Math.PI * 2);
        ctx.stroke();

        // Classic embossed square-hole (方孔金币)
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-2.3, -2.3, 4.6, 4.6);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 0.85;
        ctx.strokeRect(-2.3, -2.3, 4.6, 4.6);
        ctx.restore();
      } else if (p.kind === 'frost_shard') {
        // ❄️ Frost Tower Ice Crystal Shard -> Tier 2 Twin-Finned Glacial Lance -> Tier 3 Divine Glacial Comet!
        const tLv = p.towerLevel ?? 1;
        const pScale = tLv >= 7 ? 1.55 : tLv >= 4 ? 1.28 : 1.0;
        const tailLen = 22 * pScale;
        const grad = ctx.createLinearGradient(-tailLen, 0, 12 * pScale, 0);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(0.55, tLv >= 7 ? 'rgba(125, 211, 252, 0.8)' : 'rgba(56, 189, 248, 0.6)');
        grad.addColorStop(1, '#f0f9ff');
        ctx.fillStyle = grad;
        ctx.shadowColor = tLv >= 7 ? '#fef08a' : '#38bdf8';
        ctx.shadowBlur = tLv >= 7 ? 14 : 8;
        ctx.beginPath();
        ctx.moveTo(12 * pScale, 0);
        ctx.lineTo(-4 * pScale, -5.8 * pScale);
        ctx.lineTo(-tailLen, 0);
        ctx.lineTo(-4 * pScale, 5.8 * pScale);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = tLv >= 7 ? '#fef08a' : '#e0f2fe';
        ctx.lineWidth = tLv >= 7 ? 2.0 : 1.4;
        ctx.stroke();
      } else if (p.kind === 'cannon_ball') {
        // 💥 Cannon Tower Molten Siege Shell -> Tier 2 Blazing Dual-Ring Shell -> Tier 3 Hellfire Dragon Meteor!
        const tLv = p.towerLevel ?? 1;
        const pScale = tLv >= 7 ? 1.55 : tLv >= 4 ? 1.28 : 1.0;
        const trailLen = 28 * pScale;
        const tGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
        tGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        tGrad.addColorStop(0.55, tLv >= 7 ? 'rgba(239, 68, 68, 0.72)' : 'rgba(249, 115, 22, 0.58)');
        tGrad.addColorStop(1, 'rgba(254, 240, 138, 0.98)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(0, -6.5 * pScale);
        ctx.lineTo(-trailLen, -1.2 * pScale);
        ctx.lineTo(-trailLen, 1.2 * pScale);
        ctx.lineTo(0, 6.5 * pScale);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = tLv >= 7 ? '#7c2d12' : '#1c1917';
        ctx.strokeStyle = tLv >= 7 ? '#fef08a' : '#fb923c';
        ctx.shadowColor = tLv >= 7 ? '#ef4444' : '#ea580c';
        ctx.shadowBlur = tLv >= 7 ? 16 : 10;
        ctx.lineWidth = tLv >= 7 ? 2.8 : 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 7.6 * pScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (tLv >= 4) {
          ctx.fillStyle = tLv >= 7 ? '#fef9c3' : '#fdba74';
          ctx.beginPath();
          ctx.arc(2 * pScale, 0, 3.2 * pScale, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Tower arrow
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawFlyingCoins(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.flyingCoins.length; i++) {
      const c = engine.flyingCoins[i];
      if (!c.active) continue;
      // Ease-in-out Quadratic Bezier trajectory into top-left Gold HUD
      const t = c.t;
      const omt = 1 - t;
      const x = omt * omt * c.startX + 2 * omt * t * c.ctrlX + t * t * c.endX;
      const y = omt * omt * c.startY + 2 * omt * t * c.ctrlY + t * t * c.endY;
      const spinX = Math.max(0.22, Math.abs(Math.cos(this.animClock * 16 + c.spinOffset)));

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(spinX, 1);
      ctx.fillStyle = c.isJackpot ? '#fef08a' : '#fbbf24';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, c.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, c.size * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < engine.floatingTexts.length; i++) {
      const f = engine.floatingTexts[i];
      if (!f.active) continue;
      const progress = f.life / f.maxLife;
      const alpha = progress > 0.65 ? (1 - progress) / 0.35 : 1;
      // Elastic pop-in scale for crits & gold
      const pop = progress < 0.14 ? 0.6 + (progress / 0.14) * 0.65 : 1.0;
      const fontSize = Math.round(15 * f.scale * (f.isCrit ? pop : 1));

      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  private drawPrepGridItems(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { x: px, y: py, cols, cellSize } = PREP_GRID_RECT;
    const bag = engine.state.equipment.bag;
    ctx.save();
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < bag.length; i++) {
      const it = bag[i];
      if (!it) continue;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = px + col * cellSize;
      const cy = py + row * cellSize;
      const tier = EQUIP_TIERS[it.tierIndex];
      ctx.fillStyle = tier.bg;
      ctx.strokeStyle = tier.border;
      ctx.lineWidth = it.tierIndex >= 9 ? 2 : 1.2;
      ctx.fillRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
      ctx.strokeRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
      ctx.fillStyle = tier.color;
      ctx.fillText(tier.code === '圣级' ? '圣' : tier.code, cx + cellSize / 2, cy + cellSize - 7);
    }
    ctx.restore();
  }

  private drawLightningChains(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.lightningChains.length; i++) {
      const lc = engine.lightningChains[i];
      if (!lc.active || lc.points.length < 2) continue;
      const alpha = 1 - lc.life / lc.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = lc.color;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(lc.points[0].x, lc.points[0].y);
      for (let k = 1; k < lc.points.length; k++) {
        const a = lc.points[k - 1];
        const b = lc.points[k];
        // Jagged midpoint for authentic lightning crackle
        const mx = (a.x + b.x) * 0.5 + (Math.sin(this.animClock * 40 + k * 7) * 14);
        const my = (a.y + b.y) * 0.5 + (Math.cos(this.animClock * 40 + k * 5) * 14);
        ctx.lineTo(mx, my);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#faf5ff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLightPillars(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    for (let i = 0; i < engine.lightPillars.length; i++) {
      const lp = engine.lightPillars[i];
      if (!lp.active) continue;
      const t = lp.life / lp.maxLife;
      const alpha = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      const w = lp.width * (1 - t * 0.35);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      const grad = ctx.createLinearGradient(lp.x - w / 2, 0, lp.x + w / 2, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, lp.kind === 'saint' ? 'rgba(250,204,21,0.55)' : 'rgba(168,85,247,0.55)');
      grad.addColorStop(0.5, lp.kind === 'saint' ? '#fef9c3' : '#f3e8ff');
      grad.addColorStop(0.65, lp.kind === 'saint' ? 'rgba(250,204,21,0.55)' : 'rgba(168,85,247,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(lp.x - w / 2, 0, w, lp.y + 18);

      // Ground glow ring
      ctx.fillStyle = lp.kind === 'saint' ? 'rgba(253,224,71,0.5)' : 'rgba(192,132,252,0.5)';
      ctx.beginPath();
      ctx.ellipse(lp.x, lp.y + 8, w * 0.7, w * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawMiniStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
