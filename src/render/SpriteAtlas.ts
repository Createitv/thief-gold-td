import type { SpriteKey } from '../core/types';

export interface SpriteEntry {
  img: HTMLImageElement;
  whiteFlash: HTMLCanvasElement | null;
  frostTint: HTMLCanvasElement | null;
  loaded: boolean;
}

const SPRITE_KEYS: SpriteKey[] = [
  'thief_tier_0',
  'thief_tier_1',
  'thief_tier_2',
  'thief_tier_3',
  'thief_tier_4',
  'thief_tier_5',
  'thief_tier_6',
  'thief_tier_7',
  'gambler_tier_0',
  'gambler_tier_1',
  'gambler_tier_2',
  'gambler_tier_3',
  'gambler_tier_4',
  'gambler_tier_5',
  'berserker_tier_0',
  'berserker_tier_1',
  'berserker_tier_2',
  'berserker_tier_3',
  'berserker_tier_4',
  'berserker_tier_5',
  'necro_tier_0',
  'necro_tier_1',
  'necro_tier_2',
  'necro_tier_3',
  'necro_tier_4',
  'necro_tier_5',
  'summon_gold_skeleton',
  'vfx_bone_dragon',
  'thief_base',
  'thief_evolved',
  'mon_slime',
  'mon_goblin',
  'mon_treant',
  'mon_golem',
  'mon_spider',
  'mon_skeleton',
  'mon_gargoyle',
  'mon_assassin',
  'mon_magma',
  'mon_necromancer',
  'mon_mech',
  'mon_mimic',
  'boss_demon',
  'boss_overlord',
  'beast_mammoth',
  'tower_frost',
  'tower_frost_t2',
  'tower_frost_t3',
  'tower_tesla',
  'tower_tesla_t2',
  'tower_tesla_t3',
  'tower_cannon',
  'tower_cannon_t2',
  'tower_cannon_t3',
  'gold_pig',
  'gold_pig_armored',
  'gold_pig_divine',
  'chal_lich_king',
  'chal_void_reaver',
  'chal_inferno_titan',
  'chal_bone_wyrm',
  'gold_mine',
  'arrow_tower',
  'creep_gnoll',
];

function createTintedCanvas(img: HTMLImageElement, color: string, alpha = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || 256;
  c.height = img.naturalHeight || 256;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export class SpriteAtlas {
  private map = new Map<SpriteKey, SpriteEntry>();
  private hueCache = new Map<string, HTMLCanvasElement>();

  constructor() {
    if (typeof Image === 'undefined') return;
    for (const key of SPRITE_KEYS) {
      const img = new Image();
      const entry: SpriteEntry = {
        img,
        whiteFlash: null,
        frostTint: null,
        loaded: false,
      };
      img.onload = () => {
        entry.loaded = true;
        // Pre-bake white hit-flash & frost cyan slow tint for zero-GC 60fps rendering!
        entry.whiteFlash = createTintedCanvas(img, '#ffffff', 0.85);
        entry.frostTint = createTintedCanvas(img, '#38bdf8', 0.42);
      };
      img.src = `${import.meta.env.BASE_URL}assets/sprites/${key}.png`;
      this.map.set(key, entry);
    }
  }

  get(key: SpriteKey): SpriteEntry | undefined {
    return this.map.get(key);
  }

  /**
   * Returns a cached painterly hue/saturation/brightness graded variant of any sprite
   * using Canvas 2D offscreen `ctx.filter` — preserves 100% of dark ink lines and shading
   * with zero per-frame allocations.
   */
  getHueVariant(
    key: SpriteKey,
    hueDeg: number,
    saturatePct = 108,
    brightnessPct = 103
  ): HTMLCanvasElement | HTMLImageElement | null {
    const entry = this.map.get(key);
    if (!entry || !entry.loaded) return null;

    const normHue = ((Math.round(hueDeg) % 360) + 360) % 360;
    if (normHue === 0 && saturatePct === 100 && brightnessPct === 100) {
      return entry.img;
    }

    const cacheKey = `${key}|h${normHue}|s${saturatePct}|b${brightnessPct}`;
    const existing = this.hueCache.get(cacheKey);
    if (existing) return existing;

    if (typeof document === 'undefined') return entry.img;
    const c = document.createElement('canvas');
    const w = Math.min(256, entry.img.naturalWidth || 256);
    const h = Math.min(256, entry.img.naturalHeight || 256);
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return entry.img;

    if ('filter' in g) {
      g.filter = `hue-rotate(${normHue}deg) saturate(${saturatePct}%) brightness(${brightnessPct}%)`;
    }
    g.drawImage(entry.img, 0, 0, w, h);
    if ('filter' in g) {
      g.filter = 'none';
    }

    // Cap cache size safely
    if (this.hueCache.size > 180) {
      const firstKey = this.hueCache.keys().next().value;
      if (firstKey) this.hueCache.delete(firstKey);
    }
    this.hueCache.set(cacheKey, c);
    return c;
  }
}

let sharedAtlas: SpriteAtlas | null = null;

export function getSharedSpriteAtlas(): SpriteAtlas {
  if (!sharedAtlas) {
    sharedAtlas = new SpriteAtlas();
  }
  return sharedAtlas;
}
