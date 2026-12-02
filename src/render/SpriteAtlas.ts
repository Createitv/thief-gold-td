import type { SpriteKey } from '../core/types';

export interface SpriteEntry {
  img: HTMLImageElement;
  whiteFlash: HTMLCanvasElement | null;
  frostTint: HTMLCanvasElement | null;
  loaded: boolean;
}

const SPRITE_KEYS: SpriteKey[] = [
  'thief_base',
  'thief_evolved',
  'gold_pig',
  'gold_mine',
  'arrow_tower',
  'boss_demon',
  'creep_gnoll',
  'beast_mammoth',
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

  constructor() {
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
        entry.whiteFlash = createTintedCanvas(img, '#ffffff', 0.88);
        entry.frostTint = createTintedCanvas(img, '#38bdf8', 0.45);
      };
      img.src = `${import.meta.env.BASE_URL}assets/sprites/${key}.png`;
      this.map.set(key, entry);
    }
  }

  get(key: SpriteKey): SpriteEntry | undefined {
    return this.map.get(key);
  }
}
