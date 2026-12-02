import React, { useState } from 'react';
import type { GameEngine } from '../core/engine';
import { HERO_CATALOG, getHeroFormName } from '../core/heroCatalog';
import type { HeroId } from '../core/types';
import { ThiefEvoPortrait } from './ThiefEvoPortrait';

interface Props {
  engine: GameEngine;
}

export const HeroSelectModal: React.FC<Props> = ({ engine }) => {
  const { state } = engine;
  const [previewEvo, setPreviewEvo] = useState<0 | 51>(0);
  const [hoveredHero, setHoveredHero] = useState<HeroId | null>(null);

  if (state.heroSelected) return null;

  const isGodPreview = previewEvo === 51;

  return (
    <div className="modal-backdrop" style={{ zIndex: 90 }}>
      <div
        className="modal-card hero-select-modal"
        style={{
          borderColor: '#facc15',
          borderWidth: 2,
          boxShadow: '0 0 54px rgba(250, 204, 21, 0.28), 0 24px 60px rgba(0, 0, 0, 0.92)',
        }}
      >
        {/* Modal Header with Live Tier 0 <-> Tier 51 Toggle */}
        <div className="hero-select-header">
          <div>
            <div className="hero-select-title">
              ⚔️ 暗影掠金团 · 选择你的本局出战传奇英雄
            </div>
            <div className="hero-select-sub">
              4 大暗黑奇幻职业 · 专属普攻打金机制 · 独立 52 阶手绘进化外观 · 全屏专属 [Z] 终极必杀技
            </div>
          </div>

          <button
            type="button"
            className={`df-btn ${isGodPreview ? 'df-btn-primary' : 'df-btn-frost'}`}
            data-hero-preview-toggle={isGodPreview ? '51' : '0'}
            onClick={() => setPreviewEvo((prev) => (prev === 0 ? 51 : 0))}
            style={{
              padding: '8px 16px',
              borderRadius: 999,
              fontWeight: 900,
              fontSize: 'var(--fs-sm)',
              whiteSpace: 'nowrap',
              borderWidth: 2,
            }}
          >
            {isGodPreview
              ? '✨ 预览: 51阶六翼神形态 ↔ 切回初阶'
              : '👁 预览: 初阶形态 ↔ 51阶神形态'}
          </button>
        </div>

        {/* 4-Column Dark-Fantasy Hero Selection Grid */}
        <div className="hero-select-grid">
          {HERO_CATALOG.map((hero) => {
            const isHovered = hoveredHero === hero.id;
            const formTitle = getHeroFormName(hero.id, previewEvo);
            return (
              <div
                key={hero.id}
                className="hero-select-card"
                data-hero-card={hero.id}
                onMouseEnter={() => setHoveredHero(hero.id)}
                onMouseLeave={() => setHoveredHero(null)}
                style={{
                  background: hero.cardBg,
                  borderColor: isHovered ? '#fef08a' : hero.borderColor,
                  boxShadow: isHovered
                    ? `0 0 26px ${hero.glowColor}66, inset 0 0 18px rgba(0,0,0,0.45)`
                    : `0 0 14px ${hero.glowColor}28`,
                }}
              >
                {/* Top Portrait & Identity */}
                <div className="hero-card-top">
                  <ThiefEvoPortrait
                    heroId={hero.id}
                    evoLevel={previewEvo}
                    godhoodLevel={isGodPreview ? 1 : 0}
                    size={104}
                    fixedSize
                  />
                  <div className="hero-card-identity">
                    <div className="hero-card-name" style={{ color: '#fef08a' }}>
                      {hero.emoji} {hero.name}
                    </div>
                    <div className="hero-card-en">{hero.enSubtitle}</div>
                    <span
                      className="badge-mini"
                      style={{
                        background: 'rgba(10, 9, 18, 0.85)',
                        color: hero.accentColor,
                        border: `1px solid ${hero.borderColor}`,
                        marginTop: 4,
                        display: 'inline-block',
                      }}
                    >
                      {hero.roleBadge}
                    </span>
                    <div className="hero-card-form-pill" style={{ color: isGodPreview ? '#fef08a' : '#cbd5e1' }}>
                      {isGodPreview ? `✨ 51阶: ${formTitle}` : `0阶: ${formTitle}`}
                    </div>
                  </div>
                </div>

                {/* Innate Stat Perk Strip */}
                <div
                  className="hero-innate-strip"
                  style={{ borderColor: `${hero.borderColor}66`, color: '#fde68a' }}
                >
                  ✦ {hero.innateSummary}
                </div>

                {/* Skills Breakdown: Basic / Passive / [Z] Ultimate */}
                <div className="hero-skills-box">
                  <div className="hero-skill-row">
                    <span className="hero-skill-tag" style={{ color: '#fde047' }}>
                      普攻 · {hero.basicName}
                    </span>
                    <p className="hero-skill-text">{hero.basicDesc}</p>
                  </div>

                  <div className="hero-skill-row">
                    <span className="hero-skill-tag" style={{ color: hero.accentColor }}>
                      被动 · {hero.passiveName}
                    </span>
                    <p className="hero-skill-text">{hero.passiveDesc}</p>
                  </div>

                  <div className="hero-skill-row hero-ult-row" style={{ borderColor: `${hero.glowColor}55` }}>
                    <span className="hero-skill-tag" style={{ color: '#fef08a' }}>
                      [Z] 大招 · {hero.ultIcon} {hero.ultName} ({hero.ultCd}s)
                    </span>
                    <p className="hero-skill-text">{hero.ultDesc}</p>
                  </div>
                </div>

                {/* Golden CTA Button */}
                <button
                  type="button"
                  className="df-btn df-btn-primary hero-pick-cta"
                  data-select-hero={hero.id}
                  onClick={() => engine.selectHero(hero.id)}
                >
                  ⚔️ 选择出战 · {hero.shortClass}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
