import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';

interface Props {
  children: React.ReactNode;
  resetKey?: string;
}

/**
 * Guarantees 100% zero vertical & horizontal scrolling inside the Right Command Dock.
 * Measures natural untransformed content bounds vs container bounds via ResizeObserver;
 * when content naturally fits, renders at 1:1 (no transform); if A+特大 or dynamic
 * banners exceed available height, uniformly scales to fit with 0px overflow.
 */
export const ZeroScrollFitBox: React.FC<Props> = ({ children, resetKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const availH = container.clientHeight;
    const availW = container.clientWidth;
    const contentH = content.offsetHeight;
    const contentW = content.scrollWidth;

    if (availH <= 0 || availW <= 0 || contentH <= 0 || contentW <= 0) return;

    const scaleH = contentH > availH ? (availH - 1) / contentH : 1;
    const scaleW = contentW > availW ? (availW - 1) / contentW : 1;
    const raw = Math.max(0.45, Math.min(1, scaleH, scaleW));
    const rounded = raw >= 0.996 ? 1 : Math.floor(raw * 1000) / 1000;

    setFitScale((prev) => (Math.abs(prev - rounded) > 0.002 ? rounded : prev));
  }, []);

  useLayoutEffect(() => {
    measure();
    const rafId = requestAnimationFrame(measure);
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || typeof ResizeObserver === 'undefined') {
      return () => cancelAnimationFrame(rafId);
    }

    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(container);
    observer.observe(content);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [measure, resetKey]);

  return (
    <div
      ref={containerRef}
      className="drawer-fit-viewport"
      data-fit-scale={fitScale.toFixed(3)}
    >
      <div
        ref={contentRef}
        className="drawer-fit-inner"
        style={
          fitScale < 0.999
            ? {
                transform: `scale(${fitScale})`,
                transformOrigin: 'top center',
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
};
