import {
  GOLD_MINE_LEVELS,
  GOLDEN_SPOT,
  PREP_GRID_RECT,
  ROAD_WAYPOINTS,
  ROAD_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getEvoTitle,
} from '../core/constants';
import type { GameEngine } from '../core/engine';
import { getVisualRangeRadius } from '../core/formulas';
import { EQUIP_TIERS } from '../core/stage2Data';
import type { Enemy, SpriteKey } from '../core/types';
import { SpriteAtlas } from './SpriteAtlas';

export class BattlefieldRenderer {
  private atlas = new SpriteAtlas();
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

    // 1. Dark-Fantasy Enchanted Forest Turf Backdrop (seamlessly fades to #0b0e14 at edges)
    const bgGrad = ctx.createRadialGradient(500, 360, 80, 500, 360, 580);
    bgGrad.addColorStop(0, '#1f2e26');
    bgGrad.addColorStop(0.62, '#141e1b');
    bgGrad.addColorStop(1, '#0b0e14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle organic grass texture patches
    for (let i = 0; i < 120; i++) {
      const gx = ((i * 197) % (WORLD_WIDTH - 40)) + 20;
      const gy = ((i * 131) % (WORLD_HEIGHT - 40)) + 20;
      const gr = 14 + (i % 22);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 62, 46, 0.28)' : 'rgba(15, 28, 24, 0.35)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr, gr * 0.6, (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. U-Shaped / Switchback Dalaran Marble Stone Corridor
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer recessed shadow border
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = ROAD_WIDTH + 16;
    ctx.stroke();

    // Carved gold-trimmed curb
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#474354';
    ctx.lineWidth = ROAD_WIDTH + 8;
    ctx.stroke();

    // Dalaran marble slate base
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#2c2938';
    ctx.lineWidth = ROAD_WIDTH;
    ctx.stroke();

    // Inner bright marble center strip
    this.traceRoadPath(ctx);
    ctx.strokeStyle = '#383447';
    ctx.lineWidth = ROAD_WIDTH - 14;
    ctx.stroke();

    // Marble paving tile seams along each road segment
    ctx.strokeStyle = 'rgba(15, 14, 24, 0.55)';
    ctx.lineWidth = 2;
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
      const step = 38;
      for (let d = 20; d < dist - 12; d += step) {
        const cx = a.x + ux * d;
        const cy = a.y + uy * d;
        ctx.beginPath();
        ctx.moveTo(cx - px * (ROAD_WIDTH * 0.46), cy - py * (ROAD_WIDTH * 0.46));
        ctx.lineTo(cx + px * (ROAD_WIDTH * 0.46), cy + py * (ROAD_WIDTH * 0.46));
        ctx.stroke();
      }
      // Subtle center directional rune chevrons
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.16)';
      ctx.lineWidth = 2;
      for (let d = 55; d < dist - 40; d += 110) {
        const cx = a.x + ux * d;
        const cy = a.y + uy * d;
        ctx.beginPath();
        ctx.moveTo(cx - ux * 7 + px * 8, cy - uy * 7 + py * 8);
        ctx.lineTo(cx + ux * 6, cy + uy * 6);
        ctx.lineTo(cx - ux * 7 - px * 8, cy - uy * 7 - py * 8);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(15, 14, 24, 0.55)';
    }
    ctx.restore();

    // 3. Spawn Portal (Top-Left) & Base Gate (Bottom-Right)
    const spawn = ROAD_WAYPOINTS[0];
    const spawnGrad = ctx.createRadialGradient(spawn.x, spawn.y, 4, spawn.x, spawn.y, 38);
    spawnGrad.addColorStop(0, 'rgba(192, 38, 211, 0.85)');
    spawnGrad.addColorStop(0.5, 'rgba(126, 34, 206, 0.45)');
    spawnGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = spawnGrad;
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5d0fe';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('出怪口', spawn.x, spawn.y - 34);

    const exit = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    const exitGrad = ctx.createRadialGradient(exit.x, exit.y, 4, exit.x, exit.y, 40);
    exitGrad.addColorStop(0, 'rgba(56, 189, 248, 0.8)');
    exitGrad.addColorStop(0.55, 'rgba(37, 99, 235, 0.35)');
    exitGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = exitGrad;
    ctx.beginPath();
    ctx.arc(exit.x, exit.y, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('基地大门', exit.x, exit.y - 34);

    // 4. Courtyard Recessed Sanctuary Border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(175, 325, 720, 205);
    ctx.setLineDash([]);

    // 5. Golden Standing Spot Marker (黄金站位角)
    ctx.save();
    const gsGrad = ctx.createRadialGradient(
      GOLDEN_SPOT.x,
      GOLDEN_SPOT.y,
      4,
      GOLDEN_SPOT.x,
      GOLDEN_SPOT.y,
      GOLDEN_SPOT.radius + 10
    );
    gsGrad.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
    gsGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.12)');
    gsGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = gsGrad;
    ctx.beginPath();
    ctx.arc(GOLDEN_SPOT.x, GOLDEN_SPOT.y, GOLDEN_SPOT.radius + 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(GOLDEN_SPOT.x, GOLDEN_SPOT.y, GOLDEN_SPOT.radius - 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ 黄金站位角', GOLDEN_SPOT.x, GOLDEN_SPOT.y - 34);
    ctx.restore();

    // 6. Stage 2 Yellow Tile Equipment Prep Area (6x4 grid on right courtyard)
    ctx.save();
    const { x: px, y: py, cols, rows, cellSize } = PREP_GRID_RECT;
    ctx.fillStyle = 'rgba(202, 138, 4, 0.12)';
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.28)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = px + col * cellSize;
        const cy = py + r * cellSize;
        ctx.fillRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);
        ctx.strokeRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);
      }
    }
    ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('备战方砖区 (6×4)', px + (cols * cellSize) / 2, py - 6);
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

    // 1. Draw static cached terrain
    if (this.terrainCache) {
      ctx.drawImage(this.terrainCache, 0, 0);
    }

    // 2. Animated Frost Auras & Thief Range Ring (ground decals) + Live 6x4 Yellow-Brick Items
    this.drawGroundAuras(ctx, engine);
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

    // 6. Slash Arcs, Shockwaves, TianShu Lightning Chains & Meteor/Saint Pillars
    this.drawSlashArcs(ctx, engine);
    this.drawShockwaves(ctx, engine);
    this.drawLightningChains(ctx, engine);
    this.drawLightPillars(ctx, engine);

    // 7. Projectiles & Energy Waves
    this.drawProjectiles(ctx, engine);

    // 8. Burst Particles
    for (let i = 0; i < engine.particles.length; i++) {
      const pt = engine.particles[i];
      if (!pt.active) continue;
      const alpha = 1 - pt.life / pt.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. Parabolic 3D-Spinning Flying Gold Coins
    this.drawFlyingCoins(ctx, engine);

    // 10. Pooled Floating Gold & Damage Popups
    this.drawFloatingTexts(ctx, engine);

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

    // Thief Range Ring (highlights bright gold when covering Golden Spot!)
    if (settings.showRangeRing) {
      const r = getVisualRangeRadius(derived.attackRange);
      ctx.save();
      ctx.strokeStyle = derived.inGoldenSpot
        ? 'rgba(253, 224, 71, 0.42)'
        : 'rgba(148, 163, 184, 0.25)';
      ctx.fillStyle = derived.inGoldenSpot
        ? 'rgba(251, 191, 36, 0.045)'
        : 'rgba(148, 163, 184, 0.025)';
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
    const bounce = mine.hitFlashTimer > 0 ? 1.07 : 1.0;

    ctx.save();
    // Ambient golden glow under mine
    const glowR = 54 + mine.level * 5;
    const g = ctx.createRadialGradient(mine.x, mine.y + 8, 8, mine.x, mine.y + 8, glowR);
    g.addColorStop(0, `rgba(251, 191, 36, ${0.28 + Math.sin(this.animClock * 4) * 0.08})`);
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mine.x, mine.y + 8, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (selectedWorldEntity === 'mine') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(mine.x, mine.y + 24, 52, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.drawSpriteCentered(
      ctx,
      'gold_mine',
      mine.x,
      mine.y,
      106,
      1,
      bounce,
      bounce > 1 ? 0.94 : 1,
      mine.hitFlashTimer > 0 ? 'white' : 'none'
    );

    // Crisp clickable badge underneath
    const pillW = 114;
    ctx.fillStyle = 'rgba(15, 12, 20, 0.85)';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, mine.x - pillW / 2, mine.y + 38, pillW, 22, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`金矿 Lv.${mine.level} · ${cfg.label}`, mine.x, mine.y + 53);
    ctx.restore();
  }

  private drawTower(ctx: CanvasRenderingContext2D, tower: GameEngine['state']['towers'][0], selected: boolean) {
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 34, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (selected) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(tower.x, tower.y + 30, 44, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.drawSpriteCentered(ctx, 'arrow_tower', tower.x, tower.y - 4, 96, 1, 1, 1, 'none');

    // Skill status badges
    const badges: string[] = [];
    if (tower.hasFrostAura) badges.push('❄减速');
    if (tower.hasStormBolt) badges.push('⚡风暴锤');
    const label = badges.length > 0 ? badges.join(' ') : `${tower.name} (点选)`;

    const w = badges.length > 0 ? 104 : 96;
    ctx.fillStyle = 'rgba(12, 16, 26, 0.85)';
    ctx.strokeStyle = tower.hasStormBolt ? '#facc15' : tower.hasFrostAura ? '#38bdf8' : '#64748b';
    ctx.lineWidth = 1.3;
    this.roundRect(ctx, tower.x - w / 2, tower.y + 36, w, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = badges.length > 0 ? '#e0f2fe' : '#cbd5e1';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, tower.x, tower.y + 50);
    ctx.restore();
  }

  private drawThief(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { thief, archiveHook } = engine.state;
    const sprite: SpriteKey =
      thief.evoLevel >= 6 || archiveHook.activeMaskSkin ? 'thief_evolved' : 'thief_base';
    const titleTier = getEvoTitle(thief.evoLevel);

    ctx.save();
    // Gift Code xttj888: Rotating Ice-Blue Star Array (冰蓝星阵) Foot Aura!
    if (archiveHook.activeIceAura) {
      ctx.save();
      ctx.translate(thief.x, thief.y + 22);
      ctx.scale(1, 0.46);
      ctx.rotate(this.animClock * 1.4);
      const r = 44;
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      grad.addColorStop(0.7, 'rgba(14, 165, 233, 0.22)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating 6-point hexagram star
      for (let t = 0; t < 2; t++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3 + t * (Math.PI / 3);
          const px = Math.cos(ang) * (r - 8);
          const py = Math.sin(ang) * (r - 8);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }

    // S1 Battle Pass Lv.30 Exclusive Dark-Gold Aura
    if (archiveHook.activeBpAura) {
      ctx.save();
      ctx.translate(thief.x, thief.y + 22);
      ctx.scale(1, 0.46);
      ctx.rotate(-this.animClock * 1.1);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Contact shadow + evolutionary aura
    if (thief.evoLevel >= 3) {
      const auraR = 34 + Math.min(20, thief.evoLevel * 0.5);
      const grad = ctx.createRadialGradient(thief.x, thief.y + 20, 4, thief.x, thief.y + 20, auraR);
      grad.addColorStop(0, `${titleTier.glow}55`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(thief.x, thief.y + 20, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(thief.x, thief.y + 24, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Breathing idle + Attack Squash & Stretch (scaleX=1.25, scaleY=0.80)
    const idleBob = Math.sin(this.animClock * 4.5) * 2.2;
    let sx = 1;
    let sy = 1;
    if (thief.attackAnimTimer > 0) {
      const p = thief.attackAnimTimer / 0.14; // 1 -> 0
      sx = 1 + 0.25 * p;
      sy = 1 - 0.2 * p;
    }

    this.drawSpriteCentered(ctx, sprite, thief.x, thief.y - 4 + idleBob, 86, thief.facing, sx, sy, 'none');

    // Overhead Flame Title Banner (初出茅庐 -> 出神入化)
    const bannerY = thief.y - 54 + idleBob * 0.5;
    if (thief.evoLevel >= 10) {
      // Flickering flame halo behind title
      const flick = Math.sin(this.animClock * 12) * 3;
      const fg = ctx.createRadialGradient(thief.x, bannerY, 4, thief.x, bannerY, 36 + flick);
      fg.addColorStop(0, `${titleTier.glow}70`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(thief.x, bannerY, 36 + flick, 0, Math.PI * 2);
      ctx.fill();
    }

    const titleText = `${titleTier.title} · ${thief.evoLevel}阶`;
    ctx.font = 'bold 12px sans-serif';
    const tw = ctx.measureText(titleText).width + 16;
    ctx.fillStyle = 'rgba(13, 10, 20, 0.82)';
    ctx.strokeStyle = titleTier.glow;
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, thief.x - tw / 2, bannerY - 12, tw, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = titleTier.color;
    ctx.textAlign = 'center';
    ctx.fillText(titleText, thief.x, bannerY + 2);
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    const isPig = e.kind === 'gold_pig';
    const isBoss =
      e.kind === 'stage_boss' || e.kind === 'final_boss' || e.kind === 'phantom_beast';
    const drawSize = 62 * e.scale;

    ctx.save();
    // Golden Pig radiant jackpot halo
    if (isPig) {
      const pulse = 36 + Math.sin(this.animClock * 9) * 6;
      const g = ctx.createRadialGradient(e.x, e.y, 6, e.x, e.y, pulse);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      g.addColorStop(0.55, 'rgba(245, 158, 11, 0.32)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (isBoss) {
      const g = ctx.createRadialGradient(e.x, e.y + 8, 6, e.x, e.y + 8, 42);
      g.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
      g.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y + 8, 42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + drawSize * 0.28, e.radius * 0.95, e.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hit Squash & Walk Bounce
    const walkBob = e.stunTimer > 0 ? 0 : Math.abs(Math.sin(this.animClock * 9 + e.id)) * 3.5;
    let sx = 1;
    let sy = 1;
    if (e.squashTimer > 0) {
      sx = 1.18;
      sy = 0.84;
    }

    // Facing direction towards next waypoint
    const wp = ROAD_WAYPOINTS[e.waypointIndex];
    const facing: 1 | -1 = wp && wp.x < e.x ? -1 : 1;

    // 40ms White Hit-Flash takes priority over Frost Cyan tint
    const tint = e.hitFlashTimer > 0 ? 'white' : e.slowTimer > 0 ? 'frost' : 'none';
    this.drawSpriteCentered(ctx, e.sprite, e.x, e.y - walkBob, drawSize, facing, sx, sy, tint);

    // Trial 6: Visible Golden Invulnerability Bubble Shield!
    if (e.shieldActiveTimer > 0) {
      const shieldR = Math.max(24, e.radius * 1.45);
      const pulse = 0.72 + Math.sin(this.animClock * 14) * 0.2;
      ctx.save();
      const sg = ctx.createRadialGradient(e.x - 5, e.y - 8, 4, e.x, e.y, shieldR);
      sg.addColorStop(0, 'rgba(254, 249, 195, 0.36)');
      sg.addColorStop(0.7, 'rgba(250, 204, 21, 0.24)');
      sg.addColorStop(1, 'rgba(234, 179, 8, 0.55)');
      ctx.fillStyle = sg;
      ctx.strokeStyle = `rgba(254, 240, 138, ${pulse})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 2, shieldR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glint arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 2, shieldR - 4, -2.3, -1.4);
      ctx.stroke();
      ctx.restore();
    }

    // Spinning Yellow Stun Stars
    if (e.stunTimer > 0) {
      const starY = e.y - drawSize * 0.46;
      for (let k = 0; k < 3; k++) {
        const a = this.animClock * 6.5 + (k * Math.PI * 2) / 3;
        const starX = e.x + Math.cos(a) * 18;
        const syOff = Math.sin(a) * 5;
        this.drawMiniStar(ctx, starX, starY + syOff, 5, '#fde047');
      }
    }

    // HP Bar or Golden Pig 30s Countdown Bar
    const barW = isBoss || isPig ? 58 : 38;
    const barH = isBoss || isPig ? 7 : 5;
    const barX = e.x - barW / 2;
    const barY = e.y - drawSize * 0.52 - 6;

    ctx.fillStyle = 'rgba(10, 10, 15, 0.85)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    if (isPig) {
      const ratio = Math.max(0, e.lifetime / Math.max(1, e.maxLifetime));
      ctx.fillStyle = '#fde047';
      ctx.fillRect(barX, barY, barW * ratio, barH);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`无敌金猪 ${e.lifetime.toFixed(1)}s`, e.x, barY - 4);
    } else {
      const ratio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
      ctx.fillStyle = isBoss ? '#ef4444' : e.isChallenge ? '#c084fc' : '#22c55e';
      ctx.fillRect(barX, barY, barW * ratio, barH);

      if (isBoss) {
        ctx.fillStyle = '#fecaca';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${e.name} [甲${e.armor}]`, e.x, barY - 4);
      }
    }

    ctx.restore();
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
      } else if (p.kind === 'dagger') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -3.5);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 3.5);
        ctx.closePath();
        ctx.fill();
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
