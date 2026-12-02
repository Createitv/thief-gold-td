import type { Enemy, MonsterSpecies, SpriteKey } from '../core/types';
import { getSharedSpriteAtlas, type SpriteAtlas } from './SpriteAtlas';

export interface DrawDistinctMonsterOptions {
  ctx: CanvasRenderingContext2D;
  enemy: Enemy;
  drawSize: number;
  facing: 1 | -1;
  animClock: number;
  sx: number;
  sy: number;
  atlas?: SpriteAtlas;
}

const SPECIES_SPRITE_MAP: Record<MonsterSpecies, SpriteKey> = {
  slime: 'mon_slime',
  goblin: 'mon_goblin',
  treant: 'mon_treant',
  golem: 'mon_golem',
  spider: 'mon_spider',
  skeleton: 'mon_skeleton',
  gargoyle: 'mon_gargoyle',
  assassin: 'mon_assassin',
  magma: 'mon_magma',
  mammoth: 'beast_mammoth',
  necromancer: 'mon_necromancer',
  mech: 'mon_mech',
};

// Sprites whose source PNG natively faces LEFT (need horizontal flip when marching right)
const LEFT_FACING_SPRITES = new Set<SpriteKey>([
  'beast_mammoth',
  'gold_pig',
  'gold_pig_armored',
  'gold_pig_divine',
]);

function resolveMonsterSpriteKey(e: Enemy): SpriteKey {
  if (e.kind === 'gold_pig') {
    if (e.sprite === 'gold_pig_armored' || e.sprite === 'gold_pig_divine') {
      return e.sprite;
    }
    return 'gold_pig';
  }

  // Evolved Wave-Epoch Challenges directly carry their Epoch hand-painted sprite!
  if (e.isChallenge && e.sprite && e.sprite !== 'creep_gnoll') {
    return e.sprite;
  }

  // Bonus Treasure Goblin & fallback Gold Challenge -> Iconic Toothy Golden Mimic Chest!
  if (e.kind === 'treasure_goblin' || e.kind === 'challenge_gold') {
    return 'mon_mimic';
  }

  if (e.kind === 'challenge_wood') return 'mon_treant';
  if (e.kind === 'challenge_kill') return 'mon_skeleton';
  if (e.kind === 'challenge_pop') return 'mon_goblin';

  if (e.kind === 'elite_ogre') return 'mon_golem';
  if (e.kind === 'elite_warlock') return 'mon_necromancer';
  if (e.kind === 'elite_dreadlord') return 'boss_demon';
  if (e.kind === 'elite_ghoul') return 'mon_skeleton';

  if (e.kind === 'phantom_beast') {
    switch (e.phantomBeastId) {
      case 'frost_mammoth':
        return 'beast_mammoth';
      case 'ice_overlord':
        return 'boss_overlord';
      case 'shadow_hydra':
        return 'boss_demon';
      case 'earth_ogre':
        return 'mon_golem';
      case 'boar_king':
      default:
        return 'gold_pig';
    }
  }

  if (e.kind === 'final_boss') {
    return 'boss_overlord';
  }

  if (e.kind === 'stage_boss') {
    switch (e.species) {
      case 'mammoth':
        return 'beast_mammoth';
      case 'golem':
        return 'boss_demon';
      case 'magma':
        return 'boss_overlord';
      case 'spider':
        return 'mon_spider';
      case 'gargoyle':
        return 'mon_gargoyle';
      case 'mech':
        return 'mon_mech';
      case 'necromancer':
        return 'mon_necromancer';
      default:
        return 'boss_overlord';
    }
  }

  if (e.species && SPECIES_SPRITE_MAP[e.species]) {
    return SPECIES_SPRITE_MAP[e.species];
  }

  return e.sprite === 'creep_gnoll' ? 'mon_goblin' : e.sprite;
}

/**
 * Curated subtle hue shifts for Waves 13–40 so every high-wave variant looks distinct
 * while Waves 1–12 showcase the pristine original hand-painted sprites!
 */
function resolveWaveHueShift(e: Enemy): number {
  if (e.kind === 'gold_pig' || e.kind === 'treasure_goblin' || e.kind === 'final_boss') {
    return 0;
  }
  if (e.isChallenge) {
    return e.challengeHueShift ?? 0;
  }
  if (e.waveNum <= 12) return 0;
  if (e.waveNum <= 24) {
    // Mid-game variants (e.g., W14 Blood Treant, W18 Abyss Skeleton, W22 Arcane Priest)
    const table: Partial<Record<MonsterSpecies, number>> = {
      slime: -45,
      treant: -115,
      assassin: 48,
      goblin: 32,
      golem: 145,
      skeleton: 65,
      gargoyle: 110,
      spider: 28,
      magma: -22,
      necromancer: 135,
      mammoth: -25,
      mech: 165,
    };
    return (e.species && table[e.species]) ?? 45;
  }
  // Late-game Imperial / Abyssal variants (Waves 25–40+)
  const lateTable: Partial<Record<MonsterSpecies, number>> = {
    slime: 95,
    skeleton: -40,
    treant: 38,
    assassin: -38,
    mech: -35,
    goblin: 18,
    golem: 195,
    spider: 72,
    necromancer: 190,
    magma: -36,
    gargoyle: 155,
    mammoth: 22,
  };
  return (e.species && lateTable[e.species]) ?? 110;
}

/**
 * 100% Hand-Painted Dark-Fantasy 2.5D Sprite Monster Renderer for all 12 species,
 * Mimic Treasure Chests, Elites, Phantom Beasts, and Raid Bosses.
 * Zero stick-figures or cartoon vector shapes!
 */
export function drawDistinctMonster(opts: DrawDistinctMonsterOptions): void {
  const { ctx, enemy: e, drawSize, facing, animClock: t, sx, sy, atlas: providedAtlas } = opts;
  const atlas = providedAtlas ?? getSharedSpriteAtlas();
  const species: MonsterSpecies = e.species ?? 'slime';
  const isBoss = e.kind === 'stage_boss' || e.kind === 'final_boss' || e.kind === 'phantom_beast';
  const isMimic = e.kind === 'treasure_goblin' || e.kind === 'challenge_gold';
  const isHit = e.hitFlashTimer > 0;
  const isSlowed = e.slowTimer > 0 && !isHit;

  const spriteKey = resolveMonsterSpriteKey(e);
  const entry = atlas.get(spriteKey);
  const phase = t * 7.8 + e.id * 1.37;

  // Give sprites generous visual presence matching Blizzard/Diablo 2.5D RPG proportions
  const speciesSizeBoost =
    isBoss
      ? 1.36
      : isMimic
      ? 1.18
      : species === 'golem' || species === 'mammoth' || species === 'mech'
      ? 1.24
      : species === 'gargoyle' || species === 'treant'
      ? 1.2
      : e.isSplitChild
      ? 0.86
      : 1.14;
  const renderSize = drawSize * speciesSizeBoost;
  const u = drawSize / 62;

  // Species-specific natural motion (bob, hover, lean-into-motion, bounce)
  let hoverY = 0;
  let walkBob = 0;
  let leanAngle = 0;
  let animSx = sx;
  let animSy = sy;

  if (e.stunTimer <= 0) {
    if (species === 'gargoyle') {
      hoverY = -12 * u - Math.sin(t * 5.8 + e.id) * 4.2 * u;
      leanAngle = Math.sin(t * 5.8 + e.id) * 0.05;
    } else if (species === 'necromancer') {
      hoverY = -6 * u - Math.sin(t * 3.8 + e.id) * 3.0 * u;
    } else if (species === 'slime' || isMimic) {
      const hop = Math.abs(Math.sin(t * (isMimic ? 7.5 : 6.4) + e.id));
      walkBob = hop * (isMimic ? 7.5 : 8.5) * u;
      animSx *= 1.09 - hop * 0.16;
      animSy *= 0.91 + hop * 0.18;
    } else if (species === 'mech') {
      walkBob = Math.sin(t * 20 + e.id) * 1.1 * u;
    } else if (species === 'golem' || species === 'mammoth') {
      walkBob = Math.abs(Math.sin(phase * 0.75)) * 2.8 * u;
      leanAngle = Math.sin(phase * 0.75) * 0.038;
    } else {
      walkBob = Math.abs(Math.sin(phase)) * 3.4 * u;
      leanAngle = Math.sin(phase) * 0.055;
    }
  }

  ctx.save();

  // 1. Soft dark ground contact shadow (smaller & softer for airborne gargoyles)
  const shadowRx = renderSize * (species === 'gargoyle' ? 0.24 : 0.34);
  const shadowRy = shadowRx * 0.38;
  ctx.fillStyle = species === 'gargoyle' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + renderSize * 0.31, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Boss & Epoch II+ Elite Challenge Dark-Fantasy Runic Ground Seal!
  const isEliteChallenge =
    e.kind === 'elite_ogre' ||
    e.kind === 'elite_warlock' ||
    e.kind === 'elite_dreadlord' ||
    e.kind === 'elite_ghoul';
  if (isBoss || (isEliteChallenge && (e.challengeEpoch ?? 1) >= 2)) {
    drawBossGroundSigil(
      ctx,
      e.x,
      e.y + renderSize * 0.27,
      renderSize * (isBoss ? 0.48 : 0.42),
      t,
      e.bossEnraged || (e.challengeEpoch ?? 1) >= 4,
      e.themeColor
    );
  }

  // 3. Undying Skeleton Soul-Fire Shroud (when 1 HP invulnerable active)
  if (e.undyingTimer > 0) {
    const sg = ctx.createRadialGradient(e.x, e.y - walkBob, 4, e.x, e.y - walkBob, renderSize * 0.52);
    sg.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
    sg.addColorStop(0.75, 'rgba(6, 182, 212, 0.22)');
    sg.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(e.x, e.y - walkBob, renderSize * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Mimic / Treasure Goblin sparkling gold aura
  if (isMimic) {
    for (let k = 0; k < 4; k++) {
      const a = t * 4.5 + k * 1.57;
      const gx = e.x + Math.cos(a) * renderSize * 0.44;
      const gy = e.y - walkBob + Math.sin(a) * renderSize * 0.28 - 4;
      ctx.fillStyle = k % 2 === 0 ? '#fef08a' : '#facc15';
      ctx.beginPath();
      ctx.arc(gx, gy, 2.4 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Render the Hand-Painted Sprite (with pre-baked hit flash / frost tint / wave hue variant)
  const spriteFacing = LEFT_FACING_SPRITES.has(spriteKey) ? -facing : facing;
  ctx.translate(e.x, e.y - walkBob + hoverY);
  ctx.rotate(leanAngle * facing);
  ctx.scale(spriteFacing * animSx, animSy);

  if (entry && entry.loaded) {
    let drawSrc: HTMLImageElement | HTMLCanvasElement = entry.img;
    if (isHit && entry.whiteFlash) {
      drawSrc = entry.whiteFlash;
    } else if (isSlowed && entry.frostTint) {
      drawSrc = entry.frostTint;
    } else {
      const hueShift = resolveWaveHueShift(e);
      if (hueShift !== 0) {
        drawSrc = atlas.getHueVariant(spriteKey, hueShift, 108, 102) ?? entry.img;
      }
    }

    // Boss enrage crimson-gold rim glow
    if (isBoss && e.bossEnraged) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 16;
    } else if (isMimic) {
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
    }

    ctx.drawImage(drawSrc, -renderSize * 0.5, -renderSize * 0.54, renderSize, renderSize);
    ctx.shadowBlur = 0;
  } else {
    // Minimal dark-fantasy shadow fallback while image loads on first frame
    ctx.fillStyle = isHit ? '#ffffff' : e.themeColor ?? '#64748b';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, renderSize * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBossGroundSigil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  t: number,
  enraged: boolean,
  themeColor?: string
) {
  const color = enraged ? '#facc15' : themeColor ?? '#ef4444';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.44);
  ctx.rotate(t * (enraged ? 1.5 : 0.7));

  ctx.strokeStyle = `${color}cc`;
  ctx.shadowColor = enraged ? '#ef4444' : color;
  ctx.shadowBlur = 14;
  ctx.lineWidth = enraged ? 3.0 : 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${color}88`;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
