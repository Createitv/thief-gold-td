import React from 'react';

export type GameIconName =
  // Painterly PNG Icons (from public/assets/icons/)
  | 'sword_divine'
  | 'gale_blade'
  | 'judgement_cannon'
  | 'arcane_wand'
  | 'orb_verdant'
  | 'orb_omni'
  | 'crimson_gem'
  | 'ring_str'
  // Sprite Thumbnails (from public/assets/sprites/)
  | 'thief_base'
  | 'thief_evolved'
  | 'gold_pig'
  | 'gold_mine'
  | 'arrow_tower'
  | 'boss_demon'
  | 'creep_gnoll'
  | 'beast_mammoth'
  // High-Craft Illustrated Dark-Fantasy SVG Icons
  | 'sword_basic'
  | 'sword_adv'
  | 'sword_super'
  | 'gloves'
  | 'bow'
  | 'claws'
  | 'orb_temper'
  | 'ring_agi'
  | 'ring_int'
  | 'magic_blade'
  | 'gold'
  | 'wood'
  | 'kills'
  | 'pop'
  | 'crystal'
  | 'stomp'
  | 'evolve'
  | 'frost'
  | 'storm'
  | 'auto'
  | 'settings'
  | 'shield';

const BASE = import.meta.env.BASE_URL;

const PNG_ICONS: Record<string, string> = {
  sword_divine: `${BASE}assets/icons/sword_divine.png`,
  gale_blade: `${BASE}assets/icons/gale_blade.png`,
  judgement_cannon: `${BASE}assets/icons/judgement_cannon.png`,
  arcane_wand: `${BASE}assets/icons/arcane_wand.png`,
  orb_verdant: `${BASE}assets/icons/orb_verdant.png`,
  orb_omni: `${BASE}assets/icons/orb_omni.png`,
  crimson_gem: `${BASE}assets/icons/crimson_gem.png`,
  ring_str: `${BASE}assets/icons/ring_str.png`,
  thief_base: `${BASE}assets/sprites/thief_tier_0.png`,
  thief_evolved: `${BASE}assets/sprites/thief_tier_5.png`,
  thief_tier_0: `${BASE}assets/sprites/thief_tier_0.png`,
  thief_tier_1: `${BASE}assets/sprites/thief_tier_1.png`,
  thief_tier_2: `${BASE}assets/sprites/thief_tier_2.png`,
  thief_tier_3: `${BASE}assets/sprites/thief_tier_3.png`,
  thief_tier_4: `${BASE}assets/sprites/thief_tier_4.png`,
  thief_tier_5: `${BASE}assets/sprites/thief_tier_5.png`,
  thief_tier_6: `${BASE}assets/sprites/thief_tier_6.png`,
  thief_tier_7: `${BASE}assets/sprites/thief_tier_7.png`,
  tower_frost: `${BASE}assets/sprites/tower_frost.png`,
  tower_frost_t2: `${BASE}assets/sprites/tower_frost_t2.png`,
  tower_frost_t3: `${BASE}assets/sprites/tower_frost_t3.png`,
  tower_tesla: `${BASE}assets/sprites/tower_tesla.png`,
  tower_tesla_t2: `${BASE}assets/sprites/tower_tesla_t2.png`,
  tower_tesla_t3: `${BASE}assets/sprites/tower_tesla_t3.png`,
  tower_cannon: `${BASE}assets/sprites/tower_cannon.png`,
  tower_cannon_t2: `${BASE}assets/sprites/tower_cannon_t2.png`,
  tower_cannon_t3: `${BASE}assets/sprites/tower_cannon_t3.png`,
  mon_slime: `${BASE}assets/sprites/mon_slime.png`,
  mon_goblin: `${BASE}assets/sprites/mon_goblin.png`,
  mon_treant: `${BASE}assets/sprites/mon_treant.png`,
  mon_golem: `${BASE}assets/sprites/mon_golem.png`,
  mon_spider: `${BASE}assets/sprites/mon_spider.png`,
  mon_skeleton: `${BASE}assets/sprites/mon_skeleton.png`,
  mon_gargoyle: `${BASE}assets/sprites/mon_gargoyle.png`,
  mon_assassin: `${BASE}assets/sprites/mon_assassin.png`,
  mon_magma: `${BASE}assets/sprites/mon_magma.png`,
  mon_necromancer: `${BASE}assets/sprites/mon_necromancer.png`,
  mon_mech: `${BASE}assets/sprites/mon_mech.png`,
  mon_mimic: `${BASE}assets/sprites/mon_mimic.png`,
  summon_gold_skeleton: `${BASE}assets/sprites/summon_gold_skeleton.png`,
  gold_pig: `${BASE}assets/sprites/gold_pig.png`,
  gold_pig_armored: `${BASE}assets/sprites/gold_pig_armored.png`,
  gold_pig_divine: `${BASE}assets/sprites/gold_pig_divine.png`,
  chal_lich_king: `${BASE}assets/sprites/chal_lich_king.png`,
  chal_void_reaver: `${BASE}assets/sprites/chal_void_reaver.png`,
  chal_inferno_titan: `${BASE}assets/sprites/chal_inferno_titan.png`,
  chal_bone_wyrm: `${BASE}assets/sprites/chal_bone_wyrm.png`,
  gold_mine: `${BASE}assets/sprites/gold_mine.png`,
  arrow_tower: `${BASE}assets/sprites/tower_frost.png`,
  boss_demon: `${BASE}assets/sprites/boss_demon.png`,
  boss_overlord: `${BASE}assets/sprites/boss_overlord.png`,
  creep_gnoll: `${BASE}assets/sprites/mon_goblin.png`,
  beast_mammoth: `${BASE}assets/sprites/beast_mammoth.png`,
};

interface Props {
  name: GameIconName | string;
  size?: number | string;
  className?: string;
}

export const GameIcon: React.FC<Props> = ({ name, size = 22, className }) => {
  const pngSrc = PNG_ICONS[name];
  const numericSize = typeof size === 'number' ? size : undefined;
  if (pngSrc) {
    const isFramedIcon = pngSrc.includes('/icons/');
    return (
      <img
        src={pngSrc}
        alt={name}
        width={numericSize}
        height={numericSize}
        draggable={false}
        className={className}
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          borderRadius: isFramedIcon ? 6 : 4,
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <svg
      width={numericSize}
      height={numericSize}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      style={{ width: size, height: size, flexShrink: 0 }}
    >
      {renderSvgGlyph(name)}
    </svg>
  );
};

function renderSvgGlyph(name: string): React.ReactNode {
  switch (name) {
    case 'gold':
      return (
        <>
          <circle cx="16" cy="16" r="13" fill="#b45309" stroke="#fde047" strokeWidth="2" />
          <circle cx="16" cy="16" r="9.5" fill="#fbbf24" />
          <path d="M16 9v14M12.5 13c0-1.6 1.5-2.5 3.5-2.5s3.5.9 3.5 2.5-1.5 2.3-3.5 2.8-3.5 1.2-3.5 2.8 1.5 2.5 3.5 2.5 3.5-.9 3.5-2.5" stroke="#78350f" strokeWidth="2.1" strokeLinecap="round" />
        </>
      );
    case 'wood':
      return (
        <>
          <rect x="4" y="13" width="24" height="10" rx="4" fill="#78350f" stroke="#4ade80" strokeWidth="1.6" />
          <ellipse cx="7.5" cy="18" rx="3" ry="4.5" fill="#d97706" />
          <path d="M16 5c4 0 7 3.5 7 7H9c0-3.5 3-7 7-7z" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.2" />
        </>
      );
    case 'kills':
      return (
        <>
          <path d="M16 4c-6 0-10 4.5-10 10 0 3.4 1.6 6.2 4 8v4h12v-4c2.4-1.8 4-4.6 4-8 0-5.5-4-10-10-10z" fill="#991b1b" stroke="#f87171" strokeWidth="1.8" />
          <circle cx="12" cy="14" r="2.3" fill="#fef2f2" />
          <circle cx="20" cy="14" r="2.3" fill="#fef2f2" />
          <path d="M14 23v3M18 23v3" stroke="#fecaca" strokeWidth="1.6" />
        </>
      );
    case 'pop':
      return (
        <>
          <circle cx="16" cy="10" r="5" fill="#3b82f6" stroke="#bae6fd" strokeWidth="1.8" />
          <path d="M6 27c0-5.5 4.5-9.5 10-9.5s10 4 10 9.5H6z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.8" />
        </>
      );
    case 'crystal':
      return (
        <>
          <polygon points="16,3 26,13 16,29 6,13" fill="#9333ea" stroke="#e9d5ff" strokeWidth="1.8" />
          <polygon points="16,3 21,13 16,29 11,13" fill="#c084fc" />
        </>
      );
    case 'sword_basic':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
          <path d="M23 7L12 18l-2-2L21 5l3-1-1 3z" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1" />
          <path d="M9 15l6 6M11 20l-4 4" stroke="#d97706" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    case 'sword_adv':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#0f293a" stroke="#38bdf8" strokeWidth="1.8" />
          <path d="M25 6L12 19l-2.5-2.5L22.5 3.5 26 3l-1 3z" fill="#7dd3fc" stroke="#e0f2fe" strokeWidth="1.1" />
          <path d="M8 15l7 7M10.5 20.5L6 25" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 'sword_super':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#2e1042" stroke="#c084fc" strokeWidth="1.8" />
          <path d="M25 6L12 19l-3-3L22 3l4 0-1 3z" fill="#e879f9" stroke="#fae8ff" strokeWidth="1.2" />
          <path d="M8 14l8 8M10 21l-4 4" stroke="#facc15" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 'gloves':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#2a190d" stroke="#f59e0b" strokeWidth="1.8" />
          <path d="M10 15V9a2 2 0 114 0v4m0-5a2 2 0 114 0v5m0-4a2 2 0 114 0v8c0 4.5-3 7-7.5 7S8 22 8 18v-3a2 2 0 112 0z" fill="#d97706" stroke="#fef08a" strokeWidth="1.4" />
        </>
      );
    case 'bow':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#12261e" stroke="#34d399" strokeWidth="1.8" />
          <path d="M9 7c9 2 14 7 16 16" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="9" y1="7" x2="25" y2="23" stroke="#d1fae5" strokeWidth="1.3" />
          <path d="M8 24L22 10m-5 0h5v5" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'claws':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#2e0f17" stroke="#f43f5e" strokeWidth="1.8" />
          <path d="M7 22c3-7 7-11 13-15M12 24c3-6 7-10 13-13M17 25c2-4 5-7 9-9" stroke="#fda4af" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    case 'orb_temper':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#18181b" stroke="#f97316" strokeWidth="1.8" />
          <circle cx="16" cy="16" r="9" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.8" />
          <circle cx="13" cy="13" r="3" fill="#fef08a" />
        </>
      );
    case 'ring_agi':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#2b0f16" stroke="#f43f5e" strokeWidth="1.8" />
          <circle cx="16" cy="17" r="7.5" stroke="#fb7185" strokeWidth="3.2" />
          <polygon points="16,5 20,10 16,13 12,10" fill="#fde047" />
        </>
      );
    case 'ring_int':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#0f1d38" stroke="#38bdf8" strokeWidth="1.8" />
          <circle cx="16" cy="17" r="7.5" stroke="#60a5fa" strokeWidth="3.2" />
          <polygon points="16,5 20,10 16,13 12,10" fill="#e0f2fe" />
        </>
      );
    case 'magic_blade':
      return (
        <>
          <rect x="2" y="2" width="28" height="28" rx="5" fill="#16143a" stroke="#818cf8" strokeWidth="1.8" />
          <path d="M24 6c-3 6-6 10-12 14l-3-3C13 11 17 8 24 6z" fill="#60a5fa" stroke="#e0e7ff" strokeWidth="1.4" />
          <path d="M9 17l5 5M10 21l-4 4" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'stomp':
      return (
        <>
          <circle cx="16" cy="16" r="12" fill="#451a03" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="16" cy="16" r="7" stroke="#fde047" strokeWidth="2" strokeDasharray="3 2" />
          <path d="M16 7l3 7h-6l3 11" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'evolve':
      return (
        <>
          <circle cx="16" cy="16" r="13" fill="#422006" stroke="#fde047" strokeWidth="2" />
          <path d="M16 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" fill="#facc15" />
        </>
      );
    case 'frost':
      return (
        <>
          <circle cx="16" cy="16" r="12" fill="#082f49" stroke="#38bdf8" strokeWidth="2" />
          <path d="M16 6v20M6 16h20M9 9l14 14M23 9L9 23" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'storm':
      return (
        <>
          <circle cx="16" cy="16" r="12" fill="#422006" stroke="#facc15" strokeWidth="2" />
          <path d="M18 5L9 17h6l-1 10 9-12h-6l1-10z" fill="#fde047" />
        </>
      );
    case 'auto':
      return (
        <>
          <circle cx="16" cy="16" r="12" fill="#052e16" stroke="#4ade80" strokeWidth="2" />
          <path d="M22 14a6 6 0 10-1.5 6.2M22 9v5h-5" stroke="#86efac" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'shield':
      return (
        <>
          <path d="M16 4l10 4v8c0 6-4.5 10-10 12-5.5-2-10-6-10-12V8l10-4z" fill="#1e293b" stroke="#fbbf24" strokeWidth="2" />
          <path d="M16 9v14M11 14h10" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'settings':
    default:
      return (
        <>
          <circle cx="16" cy="16" r="5" stroke="#fbbf24" strokeWidth="2.4" />
          <path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M24.5 7.5l-2.8 2.8M10.3 21.7l-2.8 2.8" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
  }
}
