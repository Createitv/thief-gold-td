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
import { EQUIP_TIERS } from '../core/stage2Data';
import type { Enemy, SpriteKey } from '../core/types';
import { drawDistinctMonster } from './drawDistinctMonster';
import { drawEvolvedThief } from './drawThiefEvolution';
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

    // 2. Animated Frost Auras & Thief Range Ring (ground decals) + Boss Red-Circle Slam Telegraph + Gate Aegis + Live 6x4 Yellow-Brick Items
    this.drawGroundAuras(ctx, engine);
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

    // 6. Slash Arcs, Shockwaves, TianShu Lightning Chains & Meteor/Saint Pillars
    this.drawSlashArcs(ctx, engine);
    this.drawShockwaves(ctx, engine);
    this.drawLightningChains(ctx, engine);
    this.drawLightPillars(ctx, engine);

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
    const t = this.animClock;
    const specCfg = TOWER_SPEC_CONFIGS.find((s) => s.id === tower.spec) ?? TOWER_SPEC_CONFIGS[0];

    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 34, 36, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spec ambient floor ring
    ctx.save();
    ctx.translate(tower.x, tower.y + 28);
    ctx.scale(1, 0.45);
    ctx.strokeStyle = `${specCfg.color}99`;
    ctx.lineWidth = selected ? 3.2 : 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, selected ? 44 : 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(tower.x, tower.y);

    // Shared fortified stone base pedestal
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-24, 32);
    ctx.lineTo(-19, -4);
    ctx.lineTo(19, -4);
    ctx.lineTo(24, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Masonry trim band
    ctx.fillStyle = '#475569';
    ctx.fillRect(-21, 14, 42, 6);
    ctx.strokeStyle = specCfg.color;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-18, -3, 36, 6);

    if (tower.spec === 'frost_tower') {
      // ❄️ 寒霜凝滞塔: Crystalline sapphire spire + levitating rotating ice prism!
      ctx.fillStyle = '#0369a1';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.lineTo(-10, -26);
      ctx.lineTo(10, -26);
      ctx.lineTo(16, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Side frost wings
      ctx.fillStyle = '#38bdf8';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 12, -8);
        ctx.lineTo(side * 25, -22);
        ctx.lineTo(side * 14, -22);
        ctx.closePath();
        ctx.fill();
      }

      // Levitating rotating diamond crystal atop spire
      const bob = Math.sin(t * 4.5 + tower.id) * 4;
      ctx.save();
      ctx.translate(0, -40 + bob);
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (tower.spec === 'cannon_tower') {
      // 💥 碎甲重炮塔: Heavy bronze-iron siege turret + molten heavy mortar barrel!
      ctx.fillStyle = '#44403c';
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-22, -20, 44, 18, 6);
      ctx.fill();
      ctx.stroke();

      // Heavy angled siege cannon barrel
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(-0.22 + Math.sin(t * 2 + tower.id) * 0.08);
      ctx.fillStyle = '#1c1917';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-14, -12, 36, 17, 4);
      ctx.fill();
      ctx.stroke();
      // Glowing molten muzzle ring
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#ea580c';
      ctx.shadowBlur = 12;
      ctx.fillRect(19, -9, 5, 11);
      ctx.restore();

      // Bronze rivets & blast shield
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(-13, -10, 3.2, 0, Math.PI * 2);
      ctx.arc(13, -10, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // ⚡ 雷霆电塔: Copper-brass Tesla spire + crackling violet electric orb & arcs!
      ctx.fillStyle = '#4c1d95';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(-5, -36);
      ctx.lineTo(5, -36);
      ctx.lineTo(12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3 Copper Tesla coil rings
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.2;
      for (const cy of [-12, -20, -28]) {
        const rw = 16 + (cy + 12) * 0.25;
        ctx.beginPath();
        ctx.moveTo(-rw, cy);
        ctx.lineTo(rw, cy);
        ctx.stroke();
      }

      // Crackling violet-white plasma orb
      const pulse = 9 + Math.sin(t * 14 + tower.id) * 2;
      ctx.save();
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#f3e8ff';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -42, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny animated arcs
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        const a = t * 8 + k * 2.1 + tower.id;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * pulse, -42 + Math.sin(a) * pulse);
        ctx.lineTo(Math.cos(a + 0.3) * (pulse + 9), -42 + Math.sin(a + 0.3) * (pulse + 9));
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // Skill & Spec status pill badge
    const extras: string[] = [];
    if (tower.hasFrostAura) extras.push('❄环');
    if (tower.hasStormBolt) extras.push('⚡锤');
    const label = `${specCfg.emoji}${specCfg.shortName} Lv.${tower.level}${extras.length ? ` ${extras.join('')}` : ''}`;

    ctx.font = 'bold 11px sans-serif';
    const w = Math.max(106, ctx.measureText(label).width + 16);
    ctx.fillStyle = 'rgba(12, 16, 26, 0.9)';
    ctx.strokeStyle = specCfg.borderColor;
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, tower.x - w / 2, tower.y + 36, w, 21, 10.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, tower.x, tower.y + 50);
    ctx.restore();
  }

  private drawGateAegisMarker(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const { gateAegis } = engine.state;
    const gate = ROAD_WAYPOINTS[ROAD_WAYPOINTS.length - 1];
    const ready = gateAegis.cooldown <= 0;
    const t = this.animClock;

    ctx.save();
    if (ready) {
      const pulse = 0.5 + Math.sin(t * 5) * 0.25;
      ctx.strokeStyle = `rgba(253, 224, 71, ${pulse + 0.25})`;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, 44 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else {
      const pct = 1 - gateAegis.cooldown / Math.max(1, gateAegis.maxCooldown);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, 42, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }

    const label = ready
      ? `🏰 守门圣盾Lv.${gateAegis.level} 就绪`
      : `🏰 圣盾 ${Math.ceil(gateAegis.cooldown)}s`;
    ctx.font = 'bold 11px sans-serif';
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = ready ? 'rgba(66, 32, 6, 0.92)' : 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = ready ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, gate.x - w / 2, gate.y + 38, w, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? '#fef08a' : '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(label, gate.x, gate.y + 52);
    ctx.restore();
  }

  private drawBossSlamTelegraph(ctx: CanvasRenderingContext2D, engine: GameEngine) {
    const slam = engine.state.bossSlam;
    if (!slam.active) return;

    const ratio = Math.min(1, slam.elapsed / Math.max(0.01, slam.duration));
    const rem = Math.max(0, slam.duration - slam.elapsed);
    const pulse = 0.55 + Math.sin(this.animClock * 26) * 0.25;

    ctx.save();
    // Pulsing crimson hazard zone
    const grad = ctx.createRadialGradient(slam.x, slam.y, 6, slam.x, slam.y, slam.radius);
    grad.addColorStop(0, `rgba(239, 68, 68, ${0.18 + ratio * 0.35})`);
    grad.addColorStop(0.75, `rgba(220, 38, 38, ${0.26 + ratio * 0.3})`);
    grad.addColorStop(1, 'rgba(239, 68, 68, 0.65)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(slam.x, slam.y, slam.radius, 0, Math.PI * 2);
    ctx.fill();

    // Outer dashed crimson boundary
    ctx.strokeStyle = `rgba(254, 202, 202, ${0.75 + pulse * 0.25})`;
    ctx.shadowColor = '#ef4444';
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
    const txt = slam.dodged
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
    const { thief, archiveHook } = engine.state;
    const { derived } = engine;
    const appearance = getEvoAppearance(thief.evoLevel);
    const pal = appearance.palette;

    ctx.save();
    // 1. ALWAYS-VISIBLE IN-RUN COMBAT AURA (Gold / Frost / Haste / Crit — vivid from 00:00!)
    this.drawCombatFootAura(ctx, thief.x, thief.y + 22, derived.activeAura, derived.activeAuraLevel);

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

    const baseEntry = this.atlas.get('thief_base');
    drawEvolvedThief({
      ctx,
      x: thief.x,
      y: thief.y - 4 + idleBob,
      baseSize: 86,
      evoLevel: thief.evoLevel,
      equipMaskSkin: archiveHook.activeMaskSkin,
      facing: thief.facing,
      animClock: this.animClock,
      attackProgress,
      squashX: sx,
      squashY: sy,
      baseSpriteImg: baseEntry?.loaded ? baseEntry.img : null,
      compactPortrait: false,
    });

    // Overhead Per-Level Form Nametag ({evoLevel}阶 · {formName}) tinted in level theme color!
    const crownClearance =
      (appearance.scale - 1) * 40 +
      (appearance.hasDharmaWheel ? 22 : appearance.hasHeadHalo ? 13 : thief.evoLevel >= 2 ? 8 : 0);
    const bannerY = thief.y - 55 - crownClearance + idleBob * 0.5;
    if (thief.evoLevel >= 4) {
      const flick = Math.sin(this.animClock * 11) * 3;
      const fg = ctx.createRadialGradient(thief.x, bannerY, 4, thief.x, bannerY, 38 + flick);
      fg.addColorStop(0, `${pal.glowColor}66`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(thief.x, bannerY, 38 + flick, 0, Math.PI * 2);
      ctx.fill();
    }

    const titleText = `${thief.evoLevel}阶 · ${appearance.formName}`;
    ctx.font = 'bold 12px sans-serif';
    const tw = ctx.measureText(titleText).width + 18;
    ctx.fillStyle = 'rgba(10, 9, 18, 0.88)';
    ctx.strokeStyle = pal.glowColor;
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, thief.x - tw / 2, bannerY - 12, tw, 21, 10.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.nameColor;
    ctx.textAlign = 'center';
    ctx.fillText(titleText, thief.x, bannerY + 2.5);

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
    // Golden Pig / Treasure Goblin radiant halo / Boss halo / Distinct Wave Theme Ground Ring
    if (isPig || isTreasureGoblin) {
      const pulse = 36 + Math.sin(this.animClock * 9) * 6;
      const g = ctx.createRadialGradient(e.x, e.y, 6, e.x, e.y, pulse);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      g.addColorStop(0.55, 'rgba(245, 158, 11, 0.35)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (isBoss) {
      const g = ctx.createRadialGradient(e.x, e.y + 8, 6, e.x, e.y + 8, 52);
      g.addColorStop(0, e.bossEnraged ? 'rgba(250, 204, 21, 0.65)' : e.themeColor ? `${e.themeColor}88` : 'rgba(239, 68, 68, 0.5)');
      g.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y + 8, 52, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.themeColor) {
      ctx.save();
      ctx.translate(e.x, e.y + drawSize * 0.25);
      ctx.scale(1, 0.45);
      ctx.strokeStyle = `${e.themeColor}99`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 1.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hit Squash
    let sx = 1;
    let sy = 1;
    if (e.squashTimer > 0) {
      sx = 1.18;
      sy = 0.84;
    }

    // Facing direction towards next waypoint
    const wp = ROAD_WAYPOINTS[e.waypointIndex];
    const facing: 1 | -1 = wp && wp.x < e.x ? -1 : 1;

    if (isPig) {
      // Keep the iconic cute Golden Pig sprite
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + drawSize * 0.28, e.radius * 0.95, e.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      const walkBob = Math.abs(Math.sin(this.animClock * 9 + e.id)) * 3.5;
      const tint = e.hitFlashTimer > 0 ? 'white' : 'none';
      this.drawSpriteCentered(ctx, 'gold_pig', e.x, e.y - walkBob, drawSize, facing, sx, sy, tint);
    } else {
      // 12 Full-Body Distinct Animated Creature Species (NO creep_gnoll clones!)
      drawDistinctMonster({
        ctx,
        enemy: e,
        drawSize,
        facing,
        animClock: this.animClock,
        sx,
        sy,
      });
    }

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

    // HP Bar + Ice/Golden Shield Bar + Treasure Goblin Pulsing Callout!
    const hoverOffset = e.species === 'gargoyle' ? 14 : e.species === 'necromancer' ? 6 : 0;
    const barW = isBoss || isPig || isTreasureGoblin ? 64 : 38;
    const barH = isBoss || isPig || isTreasureGoblin ? 7 : 5;
    const barX = e.x - barW / 2;
    const barY = e.y - drawSize * 0.54 - 6 - hoverOffset;

    ctx.fillStyle = 'rgba(10, 10, 15, 0.88)';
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
      ctx.fillStyle = isTreasureGoblin ? '#facc15' : isBoss ? '#ef4444' : e.isChallenge ? '#c084fc' : '#22c55e';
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
        ctx.fillStyle = e.bossEnraged ? '#fef08a' : '#fecaca';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${e.name}${e.bossEnraged ? ' [狂暴]' : ''} · 甲${e.armor}`,
          e.x,
          barY - (e.barrierHp > 0 ? 8 : 5)
        );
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
        // ❄️ Frost Tower Ice Crystal Shard + Icy Trail
        const grad = ctx.createLinearGradient(-22, 0, 10, 0);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(1, 'rgba(186, 230, 253, 0.95)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-4, -5.5);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-4, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (p.kind === 'cannon_ball') {
        // 💥 Cannon Tower Molten Siege Shell + Fiery Trail
        const tGrad = ctx.createLinearGradient(-26, 0, 0, 0);
        tGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
        tGrad.addColorStop(0.6, 'rgba(249, 115, 22, 0.55)');
        tGrad.addColorStop(1, 'rgba(254, 240, 138, 0.95)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(-26, -1);
        ctx.lineTo(-26, 1);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = '#fb923c';
        ctx.shadowColor = '#ea580c';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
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
