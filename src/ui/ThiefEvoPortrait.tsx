import React, { useEffect, useRef } from 'react';
import { getEvoAppearance } from '../core/evoAppearance';
import { drawEvolvedThief } from '../render/drawThiefEvolution';

interface Props {
  evoLevel: number;
  equipMaskSkin?: boolean;
  size?: number;
}

export const ThiefEvoPortrait: React.FC<Props> = ({
  evoLevel,
  equipMaskSkin = false,
  size = 68,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ evoLevel, equipMaskSkin });
  propsRef.current = { evoLevel, equipMaskSkin };

  const appearance = getEvoAppearance(evoLevel);
  const pal = appearance.palette;

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const cw = canvas.clientWidth || size;
        const ch = canvas.clientHeight || size;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.max(1, Math.round(cw * dpr));
        const th = Math.max(1, Math.round(ch * dpr));
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = (now - startTime) / 1000;
          const curLv = propsRef.current.evoLevel;
          const curMask = propsRef.current.equipMaskSkin;
          const app = getEvoAppearance(curLv);
          const p = app.palette;

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cw, ch);

          // Level-themed radiant backdrop inside Hero Card portrait
          const bg = ctx.createRadialGradient(cw * 0.5, ch * 0.48, 3, cw * 0.5, ch * 0.5, cw * 0.62);
          bg.addColorStop(0, `${p.glowColor}55`);
          bg.addColorStop(0.55, `${p.armorDark}cc`);
          bg.addColorStop(1, '#0b0914');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, cw, ch);

          // Subtle rotating inner magic circle for Lv.4+
          if (curLv >= 4) {
            ctx.save();
            ctx.translate(cw * 0.5, ch * 0.54);
            ctx.rotate(t * 0.7);
            ctx.strokeStyle = `${p.trimColor}44`;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, cw * 0.42, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Ground shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
          ctx.beginPath();
          ctx.ellipse(cw * 0.5, ch * 0.84, cw * 0.28, ch * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();

          // Live animated evolved Thief character (exact same 52-stage renderer as Battlefield!)
          const bob = Math.sin(t * 3.8) * 1.4;
          const charBaseSize = cw * (app.hasDharmaWheel ? 0.66 : curLv >= 4 ? 0.7 : 0.78);
          const centerY = ch * (app.hasHeadHalo || curLv >= 3 ? 0.62 : 0.58) + bob;

          drawEvolvedThief({
            ctx,
            x: cw * 0.5,
            y: centerY,
            baseSize: charBaseSize,
            evoLevel: curLv,
            equipMaskSkin: curMask,
            facing: 1,
            animClock: t,
            attackProgress: 0,
            squashX: 1,
            squashY: 1,
            compactPortrait: true,
          });
        }
      }
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [size]);

  return (
    <div
      style={{
        width: `clamp(56px, calc(${size}px * var(--ui-scale)), 88px)`,
        height: `clamp(56px, calc(${size}px * var(--ui-scale)), 88px)`,
        borderRadius: 12,
        border: `2px solid ${pal.glowColor}`,
        boxShadow: `0 0 12px ${pal.glowColor}55, inset 0 0 10px ${pal.armorDark}`,
        overflow: 'hidden',
        flexShrink: 0,
        position: 'relative',
        background: '#0b0914',
      }}
      title={`${evoLevel}阶 · ${appearance.formName} (${appearance.featureHint})`}
    >
      <canvas
        ref={canvasRef}
        data-evo-portrait-level={evoLevel}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
      <span
        style={{
          position: 'absolute',
          right: 3,
          bottom: 2,
          fontSize: '10px',
          lineHeight: 1.15,
          fontWeight: 900,
          padding: '1px 4px',
          borderRadius: 5,
          background: 'rgba(9, 8, 15, 0.85)',
          border: `1px solid ${pal.glowColor}`,
          color: pal.nameColor,
          pointerEvents: 'none',
        }}
      >
        {evoLevel}阶
      </span>
    </div>
  );
};
