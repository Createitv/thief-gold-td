import type { Enemy, MonsterSpecies } from '../core/types';

export interface DrawDistinctMonsterOptions {
  ctx: CanvasRenderingContext2D;
  enemy: Enemy;
  drawSize: number;
  facing: 1 | -1;
  animClock: number;
  sx: number;
  sy: number;
}

/**
 * Full-Body Procedural Animated Monster Renderer for all 12 distinct creature species
 * plus Bonus Treasure Goblin, Vanguard Raiders, and Epic Raid Boss variants.
 * Zero dependency on creep_gnoll.png — every species has an unmistakable silhouette & motion!
 */
export function drawDistinctMonster(opts: DrawDistinctMonsterOptions): void {
  const { ctx, enemy: e, drawSize, facing, animClock: t, sx, sy } = opts;
  const species: MonsterSpecies = e.species ?? 'slime';
  const isBoss = e.kind === 'stage_boss' || e.kind === 'final_boss' || e.kind === 'phantom_beast';
  const isTreasureGoblin = e.kind === 'treasure_goblin';
  const isHit = e.hitFlashTimer > 0;
  const isSlowed = e.slowTimer > 0 && !isHit;
  const phase = t * 8 + e.id * 1.37;
  const u = drawSize / 62; // normalized unit (~1.0 for normal creeps, ~1.3-1.5 for bosses)

  const primary = isTreasureGoblin ? '#facc15' : e.themeColor ?? '#38bdf8';
  const accent = isTreasureGoblin ? '#fef9c3' : e.accentColor ?? '#e0f2fe';

  // Flying / levitating species offset height above track shadow
  let hoverY = 0;
  let walkBob = 0;
  let hopSx = sx;
  let hopSy = sy;

  if (e.stunTimer <= 0) {
    if (species === 'gargoyle') {
      hoverY = -15 * u - Math.sin(t * 6.5 + e.id) * 4.5 * u;
    } else if (species === 'necromancer') {
      hoverY = -7 * u - Math.sin(t * 4.2 + e.id) * 3.5 * u;
    } else if (species === 'slime') {
      const hopWave = Math.abs(Math.sin(t * 6.8 + e.id));
      walkBob = hopWave * 9.5 * u;
      hopSx *= 1.16 - hopWave * 0.28;
      hopSy *= 0.84 + hopWave * 0.30;
    } else if (species === 'mech') {
      walkBob = Math.sin(t * 22 + e.id) * 1.1 * u;
    } else {
      walkBob = Math.abs(Math.sin(phase)) * 3.8 * u;
    }
  }

  ctx.save();

  // 1. Ground contact shadow (gargoyle casts a distant smaller shadow beneath flight height!)
  ctx.fillStyle = species === 'gargoyle' ? 'rgba(0, 0, 0, 0.34)' : 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  const shadowW = (species === 'gargoyle' ? 16 : species === 'mammoth' || species === 'mech' ? 24 : 19) * u;
  const shadowH = shadowW * 0.42;
  ctx.ellipse(e.x, e.y + 18 * u, shadowW, shadowH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Translate to monster center
  ctx.translate(e.x, e.y - walkBob + hoverY);
  ctx.scale(facing * hopSx, hopSy);

  // Boss imposing back halo & dark warlord spikes
  if (isBoss) {
    drawBossBackAura(ctx, u, t, primary, accent, e.bossEnraged);
  }

  // 2. Species Full-Body Render
  switch (species) {
    case 'slime':
      drawSlime(ctx, u, t, e.id, primary, accent, isBoss, !!e.isSplitChild);
      break;
    case 'goblin':
      drawGoblin(ctx, u, t, e.id, primary, accent, isBoss, isTreasureGoblin);
      break;
    case 'treant':
      drawTreant(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'golem':
      drawGolem(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'spider':
      drawSpider(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'skeleton':
      drawSkeleton(ctx, u, t, e.id, primary, accent, isBoss, e.undyingTimer > 0);
      break;
    case 'gargoyle':
      drawGargoyle(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'assassin':
      drawAssassin(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'magma':
      drawMagma(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'mammoth':
      drawMammoth(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'necromancer':
      drawNecromancer(ctx, u, t, e.id, primary, accent, isBoss);
      break;
    case 'mech':
      drawMech(ctx, u, t, e.id, primary, accent, isBoss, e.overdriveActive);
      break;
  }

  // Boss Warlord Crown on top for epic silhouette
  if (isBoss) {
    drawBossCrown(ctx, u, primary, accent, e.bossEnraged);
  }

  // Hit Flash / Frost Chill Visual Feedback
  if (isHit) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.arc(0, -2 * u, 22 * u, 0, Math.PI * 2);
    ctx.fill();
  } else if (isSlowed) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.arc(0, -2 * u, 21 * u, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBossBackAura(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  primary: string,
  accent: string,
  enraged: boolean
) {
  ctx.save();
  ctx.rotate(t * (enraged ? 2.2 : 1.1));
  ctx.strokeStyle = enraged ? '#facc15' : accent;
  ctx.shadowColor = enraged ? '#ef4444' : primary;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 2.4 * u;
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes;
    const r = i % 2 === 0 ? 31 * u : 21 * u;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r - 4 * u;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = enraged ? 'rgba(220, 38, 38, 0.22)' : 'rgba(15, 23, 42, 0.25)';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBossCrown(
  ctx: CanvasRenderingContext2D,
  u: number,
  primary: string,
  accent: string,
  enraged: boolean
) {
  ctx.save();
  ctx.translate(0, -24 * u);
  ctx.fillStyle = enraged ? '#facc15' : primary;
  ctx.strokeStyle = enraged ? '#fef9c3' : accent;
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.moveTo(-12 * u, 2 * u);
  ctx.lineTo(-14 * u, -10 * u);
  ctx.lineTo(-5 * u, -3 * u);
  ctx.lineTo(0, -14 * u);
  ctx.lineTo(5 * u, -3 * u);
  ctx.lineTo(14 * u, -10 * u);
  ctx.lineTo(12 * u, 2 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Gem in crown
  ctx.fillStyle = enraged ? '#ef4444' : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -3 * u, 2.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 1. 弹跳魔晶史莱姆 (Translucent bouncy crystal jelly + glowing core)
function drawSlime(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean,
  isSplitChild: boolean
) {
  const s = isSplitChild ? 0.78 : 1.0;
  const wobble = Math.sin(t * 9 + id) * 1.5 * u;

  // Translucent jelly dome
  const grad = ctx.createRadialGradient(-5 * u * s, -9 * u * s, 2 * u, 0, 0, 23 * u * s);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.5, primary);
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');

  ctx.save();
  ctx.fillStyle = grad;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.0 * u;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(-21 * u * s, 14 * u * s);
  ctx.bezierCurveTo(
    -24 * u * s, -8 * u * s,
    -13 * u * s + wobble, -21 * u * s,
    0, -20 * u * s
  );
  ctx.bezierCurveTo(
    13 * u * s + wobble, -21 * u * s,
    24 * u * s, -8 * u * s,
    21 * u * s, 14 * u * s
  );
  ctx.quadraticCurveTo(0, 19 * u * s, -21 * u * s, 14 * u * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner glowing diamond crystal core
  const pulse = 0.85 + Math.sin(t * 7 + id) * 0.2;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, -8 * u * s * pulse);
  ctx.lineTo(6.5 * u * s * pulse, 2 * u * s);
  ctx.lineTo(0, 10 * u * s * pulse);
  ctx.lineTo(-6.5 * u * s * pulse, 2 * u * s);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // Glossy gel specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(-8 * u * s, -9 * u * s, 5.5 * u * s, 2.8 * u * s, -0.55, 0, Math.PI * 2);
  ctx.fill();

  // Fierce cute glowing eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(4 * u * s, -2 * u * s, 2.6 * u * s, 3.6 * u * s, 0, 0, Math.PI * 2);
  ctx.ellipse(12 * u * s, -2 * u * s, 2.4 * u * s, 3.4 * u * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(4.8 * u * s, -3 * u * s, 1.1 * u * s, 0, Math.PI * 2);
  ctx.arc(12.6 * u * s, -3 * u * s, 1.0 * u * s, 0, Math.PI * 2);
  ctx.fill();

  // Back crystal shards on Boss Slime
  if (isBoss) {
    ctx.fillStyle = accent;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 9 * u - 3 * u, -16 * u);
      ctx.lineTo(k * 12 * u, -29 * u);
      ctx.lineTo(k * 9 * u + 3 * u, -16 * u);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// 2. 背袋盗金哥布林 / 黄金盗宝哥布林 (Pointy-eared green/gold imp + giant gold sack!)
function drawGoblin(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean,
  isTreasureGoblin: boolean
) {
  const legSwing = Math.sin(t * 16 + id) * 5.5 * u;
  const skinCol = isTreasureGoblin ? '#fde047' : '#4ade80';
  const skinDark = isTreasureGoblin ? '#b45309' : '#15803d';

  // Oversized bulging loot sack on back
  ctx.save();
  ctx.fillStyle = isTreasureGoblin ? '#f59e0b' : primary;
  ctx.strokeStyle = isTreasureGoblin ? '#fef9c3' : '#78350f';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.ellipse(-11 * u, -2 * u, 13 * u, 15 * u, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Overflowing gleaming gold coins at sack mouth
  ctx.fillStyle = '#fef08a';
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.arc((-14 + k * 3.5) * u, -14 * u + (k % 2) * 2 * u, 3.2 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isTreasureGoblin) {
    // Rainbow gems sticking out of sack!
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-17 * u, -12 * u, 3 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(-6 * u, -15 * u, 3 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fast scurrying legs
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 4.2 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2 * u, 8 * u);
  ctx.lineTo(-4 * u + legSwing, 18 * u);
  ctx.moveTo(5 * u, 8 * u);
  ctx.lineTo(7 * u - legSwing, 18 * u);
  ctx.stroke();

  // Tunic body
  ctx.fillStyle = isTreasureGoblin ? '#b91c1c' : '#581c87';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.roundRect(-5 * u, -5 * u, 15 * u, 15 * u, 5 * u);
  ctx.fill();
  ctx.stroke();

  // Goblin Head + Big Pointed Ears
  ctx.fillStyle = skinCol;
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 1.6 * u;
  // Back pointed ear
  ctx.beginPath();
  ctx.moveTo(-2 * u, -12 * u);
  ctx.lineTo(-16 * u, -18 * u);
  ctx.lineTo(-3 * u, -7 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Head oval
  ctx.beginPath();
  ctx.ellipse(4 * u, -11 * u, 9.5 * u, 8 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Front pointed ear
  ctx.beginPath();
  ctx.moveTo(2 * u, -11 * u);
  ctx.lineTo(-9 * u, -10 * u);
  ctx.lineTo(2 * u, -6 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bandana / Treasure Jester Crown
  ctx.fillStyle = isTreasureGoblin ? '#ef4444' : accent;
  ctx.beginPath();
  ctx.arc(4 * u, -13 * u, 8.8 * u, Math.PI * 1.05, -0.05);
  ctx.fill();

  // Wicked glowing eyes & grinning fang
  ctx.fillStyle = isTreasureGoblin ? '#dc2626' : '#facc15';
  ctx.beginPath();
  ctx.arc(7 * u, -11 * u, 2.2 * u, 0, Math.PI * 2);
  ctx.arc(12 * u, -11 * u, 1.9 * u, 0, Math.PI * 2);
  ctx.fill();

  // Curved Dagger in front hand
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.6 * u;
  ctx.beginPath();
  ctx.moveTo(9 * u, 2 * u);
  ctx.quadraticCurveTo(19 * u, 0, 21 * u, -8 * u);
  ctx.stroke();

  // Sparkling treasure aura on Treasure Goblin
  if (isTreasureGoblin || isBoss) {
    for (let k = 0; k < 4; k++) {
      const a = t * 5 + k * 1.57;
      ctx.fillStyle = k % 2 === 0 ? '#fef9c3' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 23 * u, Math.sin(a) * 18 * u - 4 * u, 2.6 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// 3. 腐木古树妖 (Gnarled bark torso + emerald hollow eyes + swaying leafy crown)
function drawTreant(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const sway = Math.sin(t * 4.5 + id) * 2.5 * u;
  const stride = Math.sin(t * 7 + id) * 4 * u;

  ctx.save();
  // Twisting root legs
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 6 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6 * u, 9 * u);
  ctx.lineTo(-10 * u + stride, 19 * u);
  ctx.moveTo(6 * u, 9 * u);
  ctx.lineTo(10 * u - stride, 19 * u);
  ctx.stroke();

  // Gnarled wooden bark trunk
  ctx.fillStyle = '#5c3317';
  ctx.strokeStyle = '#291509';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.moveTo(-12 * u, 13 * u);
  ctx.lineTo(-14 * u, -9 * u);
  ctx.lineTo(13 * u, -10 * u);
  ctx.lineTo(11 * u, 13 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bark grain lines
  ctx.strokeStyle = '#3b1e0a';
  ctx.lineWidth = 1.4 * u;
  ctx.beginPath();
  ctx.moveTo(-5 * u, -7 * u);
  ctx.lineTo(-6 * u, 10 * u);
  ctx.moveTo(4 * u, -6 * u);
  ctx.lineTo(3 * u, 9 * u);
  ctx.stroke();

  // Waving branch arms
  ctx.strokeStyle = '#5c3317';
  ctx.lineWidth = 4.5 * u;
  ctx.beginPath();
  ctx.moveTo(11 * u, -3 * u);
  ctx.lineTo(22 * u, -8 * u + sway);
  ctx.lineTo(25 * u, -14 * u + sway);
  ctx.moveTo(-11 * u, -3 * u);
  ctx.lineTo(-21 * u, -6 * u - sway);
  ctx.stroke();

  // Lush swaying multi-lobe leafy crown
  ctx.fillStyle = primary;
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 1.8 * u;
  const lobes = [
    { x: -12 * u + sway, y: -15 * u, r: 9.5 * u },
    { x: 11 * u + sway, y: -15 * u, r: 9.5 * u },
    { x: 0 + sway, y: -21 * u, r: 12 * u },
  ];
  for (const lb of lobes) {
    ctx.beginPath();
    ctx.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Luminous emerald leaf highlights
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-5 * u + sway, -22 * u, 3.2 * u, 0, Math.PI * 2);
  ctx.arc(6 * u + sway, -18 * u, 2.8 * u, 0, Math.PI * 2);
  ctx.fill();

  // Glowing emerald hollow eyes & carved roar mouth
  ctx.fillStyle = '#4ade80';
  ctx.shadowColor = '#22c55e';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(0, -3 * u, 2.8 * u, 0, Math.PI * 2);
  ctx.arc(8 * u, -3 * u, 2.8 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.ellipse(4 * u, 4 * u, 4.5 * u, 2.2 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  if (isBoss) {
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.arc(0, -18 * u, 16 * u, Math.PI * 1.1, -0.1);
    ctx.stroke();
  }
  ctx.restore();
}

// 4. 花岗岩巨盾傀儡 (Chunky angular stone titan + rune chest + massive front tower shield!)
function drawGolem(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const stomp = Math.sin(t * 6.5 + id) * 3.5 * u;

  ctx.save();
  // Heavy stone legs
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2 * u;
  ctx.fillRect(-12 * u, 8 * u + stomp * 0.4, 9 * u, 11 * u);
  ctx.strokeRect(-12 * u, 8 * u + stomp * 0.4, 9 * u, 11 * u);
  ctx.fillRect(3 * u, 8 * u - stomp * 0.4, 9 * u, 11 * u);
  ctx.strokeRect(3 * u, 8 * u - stomp * 0.4, 9 * u, 11 * u);

  // Broad angular granite torso
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.moveTo(-18 * u, -14 * u);
  ctx.lineTo(15 * u, -15 * u);
  ctx.lineTo(13 * u, 10 * u);
  ctx.lineTo(-14 * u, 10 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Craggy boulder shoulder pauldron
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(-22 * u, -12 * u);
  ctx.lineTo(-14 * u, -21 * u);
  ctx.lineTo(-4 * u, -14 * u);
  ctx.lineTo(-12 * u, -3 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Small monolith stone head + glowing visor slit
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.roundRect(-6 * u, -23 * u, 14 * u, 11 * u, 3 * u);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#0ea5e9';
  ctx.shadowBlur = 8;
  ctx.fillRect(0, -19 * u, 7 * u, 3 * u);

  // Glowing carved chest rune diamond
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-2 * u, -8 * u);
  ctx.lineTo(3 * u, -2 * u);
  ctx.lineTo(-2 * u, 4 * u);
  ctx.lineTo(-7 * u, -2 * u);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // MASSIVE FRONT TOWER SHIELD (unmistakable silhouette!)
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  ctx.moveTo(9 * u, -15 * u);
  ctx.lineTo(23 * u, -12 * u);
  ctx.lineTo(23 * u, 11 * u);
  ctx.lineTo(16 * u, 17 * u);
  ctx.lineTo(9 * u, 11 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shield vertical rune ridge
  ctx.strokeStyle = isBoss ? '#facc15' : '#38bdf8';
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.moveTo(16 * u, -9 * u);
  ctx.lineTo(16 * u, 11 * u);
  ctx.moveTo(12 * u, 0);
  ctx.lineTo(20 * u, 0);
  ctx.stroke();

  ctx.restore();
}

// 5. 幽暗八足毒蛛 (Bulbous neon venom sac + 8 animated scuttling legs + red eyes)
function drawSpider(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  ctx.save();
  // 8 animated scuttling spider legs (4 back, 4 front)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.8 * u;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {
    const swing = Math.sin(t * 17 + id + k * 1.55) * 4.5 * u;
    const baseX = (-8 + k * 5.5) * u;
    // Upper/far legs
    ctx.beginPath();
    ctx.moveTo(baseX, -2 * u);
    ctx.lineTo(baseX + (k - 1.5) * 6 * u, -14 * u + swing);
    ctx.lineTo(baseX + (k - 1.5) * 10 * u, -4 * u + swing);
    ctx.stroke();
    // Lower/near legs
    ctx.beginPath();
    ctx.moveTo(baseX, 4 * u);
    ctx.lineTo(baseX + (k - 1.5) * 6 * u, 15 * u - swing);
    ctx.lineTo(baseX + (k - 1.5) * 11 * u, 19 * u - swing);
    ctx.stroke();
  }

  // Huge bulbous neon-venom abdomen (back half)
  const sacGrad = ctx.createRadialGradient(-13 * u, -4 * u, 2 * u, -11 * u, 0, 15 * u);
  sacGrad.addColorStop(0, accent);
  sacGrad.addColorStop(0.6, primary);
  sacGrad.addColorStop(1, '#1a2e05');
  ctx.fillStyle = sacGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.ellipse(-11 * u, -1 * u, 14 * u, 12 * u, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing venom pattern on abdomen
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-16 * u, -3 * u);
  ctx.lineTo(-10 * u, -7 * u);
  ctx.lineTo(-6 * u, -3 * u);
  ctx.lineTo(-10 * u, 1 * u);
  ctx.closePath();
  ctx.fill();

  // Dark chitin cephalothorax head (front half)
  ctx.fillStyle = '#1f2937';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.ellipse(8 * u, 2 * u, 9.5 * u, 8 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing crimson cluster of spider eyes
  ctx.fillStyle = '#ef4444';
  ctx.shadowColor = '#dc2626';
  ctx.shadowBlur = 7;
  const eyeCoords = [
    [12, -2], [15, -1], [12, 2], [15, 3], [9.5, -3], [9.5, 4],
  ];
  for (const [ex, ey] of eyeCoords) {
    ctx.beginPath();
    ctx.arc(ex * u, ey * u, (isBoss ? 1.8 : 1.45) * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Dripping venom mandibles
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  ctx.moveTo(15 * u, 4 * u);
  ctx.lineTo(22 * u, 8 * u);
  ctx.moveTo(15 * u, -1 * u);
  ctx.lineTo(21 * u, -4 * u);
  ctx.stroke();
  ctx.restore();
}

// 6. 不屈骷髅死士 (Crisp white skull/ribcage + cyan soul-fire eyes + bone shield & cleaver!)
function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean,
  undyingActive: boolean
) {
  const step = Math.sin(t * 11 + id) * 5 * u;

  ctx.save();
  // Undying cyan soul-fire invulnerability shroud!
  if (undyingActive) {
    ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.strokeStyle = '#67e8f9';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2.6 * u;
    ctx.beginPath();
    ctx.arc(0, -2 * u, 24 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Tattered dark war cape behind spine
  ctx.fillStyle = isBoss ? '#4c1d95' : '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-6 * u, -10 * u);
  ctx.lineTo(-16 * u, 13 * u);
  ctx.lineTo(-5 * u, 10 * u);
  ctx.lineTo(0, 14 * u);
  ctx.lineTo(4 * u, -8 * u);
  ctx.closePath();
  ctx.fill();

  // Bone legs
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 3.2 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3 * u, 7 * u);
  ctx.lineTo(-5 * u + step, 18 * u);
  ctx.moveTo(4 * u, 7 * u);
  ctx.lineTo(6 * u - step, 18 * u);
  ctx.stroke();

  // Spine & crisp white ribcage
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3 * u;
  ctx.beginPath();
  ctx.moveTo(0, -9 * u);
  ctx.lineTo(0, 8 * u);
  ctx.stroke();
  ctx.lineWidth = 2.2 * u;
  for (let r = -6; r <= 3; r += 4) {
    ctx.beginPath();
    ctx.moveTo(-7 * u, r * u);
    ctx.lineTo(7 * u, r * u);
    ctx.stroke();
  }

  // Crisp White Skull
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.arc(1 * u, -15 * u, 9.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Jaw
  ctx.fillRect(-3.5 * u, -9 * u, 9 * u, 4.5 * u);
  ctx.strokeRect(-3.5 * u, -9 * u, 9 * u, 4.5 * u);

  // Cyan soul-fire eyes!
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, -15 * u, 2.8 * u, 0, Math.PI * 2);
  ctx.arc(6.5 * u, -15 * u, 2.6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.shadowColor = '#06b6d4';
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(0.4 * u, -15 * u, 1.6 * u, 0, Math.PI * 2);
  ctx.arc(6.8 * u, -15 * u, 1.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Jagged iron cleaver raised in front hand
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5 * u;
  ctx.beginPath();
  ctx.moveTo(11 * u, 1 * u);
  ctx.lineTo(22 * u, -13 * u);
  ctx.lineTo(25 * u, -6 * u);
  ctx.lineTo(15 * u, 5 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bone shield on off-arm
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.ellipse(-10 * u, 1 * u, 6.5 * u, 10 * u, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-10 * u, 1 * u, 2.4 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 7. 深渊双翼石像鬼 — Flying! (Flapping bat/stone wings hovering above ground)
function drawGargoyle(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const flap = Math.sin(t * 12 + id) * 0.42;

  ctx.save();
  // Sweeping flapping wings (Left & Right)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(flap);
    ctx.fillStyle = isBoss ? '#581c87' : '#334155';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.moveTo(4 * u, -4 * u);
    ctx.lineTo(29 * u, -21 * u);
    ctx.lineTo(26 * u, -2 * u);
    ctx.lineTo(19 * u, -6 * u);
    ctx.lineTo(15 * u, 6 * u);
    ctx.lineTo(6 * u, 3 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Wing bone ridge
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.moveTo(4 * u, -4 * u);
    ctx.lineTo(29 * u, -21 * u);
    ctx.stroke();
    ctx.restore();
  }

  // Curled stone tail
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3 * u;
  ctx.beginPath();
  ctx.moveTo(-4 * u, 8 * u);
  ctx.quadraticCurveTo(-14 * u, 16 * u, -10 * u, 21 * u);
  ctx.stroke();

  // Muscular stone torso + dangling talons
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.ellipse(0, 1 * u, 10 * u, 12 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Horned gargoyle head
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(2 * u, -13 * u, 8 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swept obsidian horns
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3 * u;
  ctx.beginPath();
  ctx.moveTo(-2 * u, -18 * u);
  ctx.quadraticCurveTo(-11 * u, -27 * u, -6 * u, -30 * u);
  ctx.moveTo(6 * u, -18 * u);
  ctx.quadraticCurveTo(14 * u, -27 * u, 10 * u, -30 * u);
  ctx.stroke();

  // Glowing piercing violet/amber eyes
  ctx.fillStyle = '#f472b6';
  ctx.shadowColor = primary;
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(0, -13 * u, 2.2 * u, 0, Math.PI * 2);
  ctx.arc(6.5 * u, -13 * u, 2.2 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

// 8. 虚空暗影刺客 (Hooded dark-violet phantom cloak + twin glowing daggers)
function drawAssassin(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const flutter = Math.sin(t * 13 + id) * 3.5 * u;

  ctx.save();
  // Trailing shadow scarf ribbons
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3.2 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4 * u, -8 * u);
  ctx.quadraticCurveTo(-16 * u, -10 * u + flutter, -24 * u, -3 * u - flutter);
  ctx.moveTo(-4 * u, -4 * u);
  ctx.quadraticCurveTo(-15 * u, 1 * u - flutter, -21 * u, 7 * u + flutter);
  ctx.stroke();

  // Sleek crouched phantom cloak body
  ctx.fillStyle = '#1e1038';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.moveTo(0, -21 * u);
  ctx.lineTo(12 * u, -9 * u);
  ctx.lineTo(11 * u, 14 * u);
  ctx.lineTo(3 * u, 10 * u);
  ctx.lineTo(-4 * u, 16 * u);
  ctx.lineTo(-13 * u, 12 * u);
  ctx.lineTo(-11 * u, -9 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Deep pointed assassin cowl & shadowed face
  ctx.fillStyle = '#090612';
  ctx.beginPath();
  ctx.ellipse(3 * u, -11 * u, 6.5 * u, 6 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing magenta slit eyes
  ctx.fillStyle = '#f0abfc';
  ctx.shadowColor = '#d946ef';
  ctx.shadowBlur = 10;
  ctx.fillRect(1 * u, -12 * u, 3.6 * u, 1.8 * u);
  ctx.fillRect(6.5 * u, -12 * u, 3.6 * u, 1.8 * u);

  // Twin curved neon glowing daggers!
  ctx.strokeStyle = accent;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 11;
  ctx.lineWidth = 3 * u;
  // Front dagger
  ctx.beginPath();
  ctx.moveTo(9 * u, 1 * u);
  ctx.quadraticCurveTo(19 * u, -2 * u, 24 * u, -10 * u);
  ctx.stroke();
  // Off-hand reverse dagger
  ctx.beginPath();
  ctx.moveTo(-6 * u, 4 * u);
  ctx.quadraticCurveTo(-15 * u, 10 * u, -21 * u, 15 * u);
  ctx.stroke();

  if (isBoss) {
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.arc(0, -4 * u, 22 * u, -0.8, 0.8);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

// 9. 熔火狂暴元素 (Jagged blazing magma body + lava cracks + rising embers!)
function drawMagma(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const pulse = Math.sin(t * 10 + id) * 2 * u;

  ctx.save();
  // Animated flame crown behind head/shoulders
  ctx.fillStyle = '#f97316';
  ctx.shadowColor = '#ea580c';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(-16 * u, -2 * u);
  ctx.lineTo(-14 * u, -19 * u - pulse);
  ctx.lineTo(-7 * u, -13 * u);
  ctx.lineTo(0, -27 * u + pulse);
  ctx.lineTo(8 * u, -14 * u);
  ctx.lineTo(15 * u, -20 * u - pulse);
  ctx.lineTo(16 * u, -2 * u);
  ctx.closePath();
  ctx.fill();

  // Jagged obsidian-crust volcanic body
  ctx.fillStyle = '#291512';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.moveTo(-15 * u, -10 * u);
  ctx.lineTo(0, -18 * u);
  ctx.lineTo(15 * u, -10 * u);
  ctx.lineTo(12 * u, 9 * u);
  ctx.lineTo(0, 17 * u);
  ctx.lineTo(-12 * u, 9 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Incandescent lava fissure veins
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  ctx.moveTo(0, -14 * u);
  ctx.lineTo(-4 * u, -2 * u);
  ctx.lineTo(5 * u, 4 * u);
  ctx.lineTo(-2 * u, 13 * u);
  ctx.moveTo(-4 * u, -2 * u);
  ctx.lineTo(-11 * u, 3 * u);
  ctx.stroke();

  // Blazing white-yellow magma eyes
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.moveTo(-1 * u, -9 * u);
  ctx.lineTo(4 * u, -7 * u);
  ctx.lineTo(-1 * u, -5 * u);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11 * u, -9 * u);
  ctx.lineTo(6 * u, -7 * u);
  ctx.lineTo(11 * u, -5 * u);
  ctx.closePath();
  ctx.fill();

  // Floating molten boulder fists
  const fistBob = Math.sin(t * 9 + id) * 3.5 * u;
  ctx.fillStyle = '#451a03';
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.arc(20 * u, 1 * u + fistBob, 6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-19 * u, 2 * u - fistBob, 5.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rising ember sparks
  ctx.shadowBlur = 0;
  for (let k = 0; k < (isBoss ? 5 : 3); k++) {
    const p = (t * 1.8 + k * 0.31 + id * 0.1) % 1;
    ctx.fillStyle = k % 2 === 0 ? accent : '#f97316';
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.arc(Math.sin(k * 2.4 + t * 3) * 14 * u, -10 * u - p * 22 * u, 2.3 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 10. 寒霜重甲巨兽 (Tusks + ice-plate war barding + wide quadruped war mammoth!)
function drawMammoth(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const stomp = Math.sin(t * 7 + id) * 3.5 * u;

  ctx.save();
  // 4 thick stomping war-beast legs
  ctx.fillStyle = '#1e3a5f';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8 * u;
  ctx.fillRect(-16 * u, 6 * u + stomp * 0.5, 7 * u, 12 * u);
  ctx.strokeRect(-16 * u, 6 * u + stomp * 0.5, 7 * u, 12 * u);
  ctx.fillRect(-5 * u, 7 * u - stomp * 0.5, 7 * u, 11 * u);
  ctx.strokeRect(-5 * u, 7 * u - stomp * 0.5, 7 * u, 11 * u);
  ctx.fillRect(6 * u, 6 * u + stomp * 0.5, 7 * u, 12 * u);
  ctx.strokeRect(6 * u, 6 * u + stomp * 0.5, 7 * u, 12 * u);

  // Massive shaggy frost-blue mammoth body
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.ellipse(-2 * u, -2 * u, 21 * u, 14 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ice-plate war barding saddle & frost spikes across back!
  ctx.fillStyle = primary;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.moveTo(-16 * u, -5 * u);
  ctx.lineTo(-10 * u, -17 * u);
  ctx.lineTo(8 * u, -16 * u);
  ctx.lineTo(13 * u, -4 * u);
  ctx.lineTo(0, -1 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glacial dorsal crystal spikes
  ctx.fillStyle = '#e0f2fe';
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo((k * 7 - 3) * u, -15 * u);
    ctx.lineTo(k * 8 * u, (-24 - (isBoss ? 4 : 0)) * u);
    ctx.lineTo((k * 7 + 3) * u, -15 * u);
    ctx.closePath();
    ctx.fill();
  }

  // Heavy head & trunk
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(14 * u, -6 * u, 9.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Trunk
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 5 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20 * u, -3 * u);
  ctx.quadraticCurveTo(25 * u, 5 * u, 21 * u, 12 * u);
  ctx.stroke();

  // Massive sweeping ivory war tusks!
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 3.8 * u;
  ctx.beginPath();
  ctx.moveTo(17 * u, -1 * u);
  ctx.quadraticCurveTo(28 * u, 1 * u, 31 * u, -11 * u);
  ctx.stroke();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.6 * u;
  ctx.beginPath();
  ctx.moveTo(15 * u, 2 * u);
  ctx.quadraticCurveTo(25 * u, 5 * u, 28 * u, -5 * u);
  ctx.stroke();

  // Glowing frost eye
  ctx.fillStyle = '#7dd3fc';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(16 * u, -9 * u, 2.3 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

// 11. 暗金护盾祭司 (Floating dark-gold cultist robe + skull staff + arcane ward orb!)
function drawNecromancer(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean
) {
  const orbPulse = 0.85 + Math.sin(t * 8 + id) * 0.22;

  ctx.save();
  // Floating runic halo ring behind shoulders
  ctx.strokeStyle = accent;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.arc(0, -11 * u, 14 * u, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Flowing dark-obsidian & gold-trimmed levitating robe
  ctx.fillStyle = '#1c152e';
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.moveTo(-7 * u, -14 * u);
  ctx.lineTo(7 * u, -14 * u);
  ctx.lineTo(13 * u, 15 * u);
  ctx.lineTo(4 * u, 11 * u);
  ctx.lineTo(0, 17 * u);
  ctx.lineTo(-5 * u, 11 * u);
  ctx.lineTo(-13 * u, 15 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden cultist stole down center
  ctx.fillStyle = primary;
  ctx.fillRect(-3 * u, -8 * u, 6 * u, 20 * u);

  // Hooded dark-gold head & glowing eyes
  ctx.fillStyle = '#2e1065';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.moveTo(0, -25 * u);
  ctx.lineTo(10 * u, -11 * u);
  ctx.lineTo(-10 * u, -11 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(-1 * u, -15 * u, 1.9 * u, 0, Math.PI * 2);
  ctx.arc(4.5 * u, -15 * u, 1.9 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Tall Skull-Topped Arcane Staff held forward!
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 3 * u;
  ctx.beginPath();
  ctx.moveTo(15 * u, 14 * u);
  ctx.lineTo(17 * u, -18 * u);
  ctx.stroke();

  // Skull finial + pulsing arcane orb
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(17 * u, -19 * u, 4.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isBoss ? '#f43f5e' : '#c084fc';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(17 * u, -24 * u, 4.2 * u * orbPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

// 12. 蒸汽齿轮战车 (Brass armored hull + spinning side gears + exhaust smoke + overdrive siren!)
function drawMech(
  ctx: CanvasRenderingContext2D,
  u: number,
  t: number,
  id: number,
  primary: string,
  accent: string,
  isBoss: boolean,
  overdrive: boolean
) {
  ctx.save();
  // Exhaust smokestack & rising steam puffs
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6 * u;
  ctx.fillRect(-15 * u, -22 * u, 6 * u, 12 * u);
  ctx.strokeRect(-15 * u, -22 * u, 6 * u, 12 * u);

  for (let k = 0; k < 3; k++) {
    const p = (t * 2.2 + k * 0.33 + id * 0.1) % 1;
    ctx.fillStyle = overdrive ? 'rgba(251, 146, 60, 0.72)' : 'rgba(226, 232, 240, 0.58)';
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.arc((-12 - p * 9) * u, (-23 - p * 14) * u, (3 + p * 4.5) * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Armored dark tank treads
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.roundRect(-21 * u, 6 * u, 42 * u, 11 * u, 5.5 * u);
  ctx.fill();
  ctx.stroke();

  // Riveted brass armored war-hull
  ctx.fillStyle = primary;
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.moveTo(-19 * u, 8 * u);
  ctx.lineTo(-17 * u, -10 * u);
  ctx.lineTo(13 * u, -10 * u);
  ctx.lineTo(22 * u, 2 * u);
  ctx.lineTo(19 * u, 8 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front iron ramming plow spikes
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(19 * u, 0);
  ctx.lineTo(27 * u, 5 * u);
  ctx.lineTo(19 * u, 11 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top turret dome + cannon snout
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(0, -10 * u, 9.5 * u, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.fillRect(6 * u, -15 * u, 14 * u, 4.5 * u);

  // Two visibly SPINNING toothed brass side gears!
  for (const gx of [-9 * u, 9 * u]) {
    ctx.save();
    ctx.translate(gx, 9 * u);
    ctx.rotate(t * (overdrive ? 12 : 6));
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.arc(0, 0, 6.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let tooth = 0; tooth < 6; tooth++) {
      const a = (tooth * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 4.5 * u, Math.sin(a) * 4.5 * u);
      ctx.lineTo(Math.cos(a) * 8.2 * u, Math.sin(a) * 8.2 * u);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Overdrive flashing crimson siren light on top!
  if (overdrive || isBoss) {
    const sirenFlash = Math.sin(t * 20) > 0;
    ctx.fillStyle = sirenFlash ? '#ef4444' : '#fca5a5';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = sirenFlash ? 16 : 6;
    ctx.beginPath();
    ctx.arc(0, -21 * u, 4.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
