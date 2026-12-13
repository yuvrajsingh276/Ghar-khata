import React, { useEffect, useRef } from 'react';

interface PixelBackgroundProps {
  className?: string;
  colors?: string[];
  gap?: number;
  pixelSize?: number;
  speed?: number;
}

interface PixelCell {
  x: number;
  y: number;
  phase: number;
  freq: number;
  color: string;
  baseAlpha: number;
}

/**
 * Ambient non-interactive pixel-matrix background for hero/feature cards.
 * Uses soft radial weighting so foreground typography maintains high contrast,
 * has zero mouse-tracking, and respects prefers-reduced-motion.
 */
export const PixelBackground: React.FC<PixelBackgroundProps> = ({
  className = '',
  colors = ['#FFFFFF', '#DBEAFE', '#93C5FD'],
  gap = 14,
  pixelSize = 2.5,
  speed = 0.00035,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let cells: PixelCell[] = [];
    let width = 0;
    let height = 0;

    const buildGrid = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cells = [];
      for (let x = 6; x < width - pixelSize; x += gap) {
        for (let y = 6; y < height - pixelSize; y += gap) {
          // Weight pixel visibility toward right & bottom-right so top-left text stays ultra-crisp
          const nx = x / width;
          const ny = y / height;
          const radialWeight = Math.min(1, 0.22 + nx * 0.65 + ny * 0.25);

          cells.push({
            x,
            y,
            phase: (x * 0.13 + y * 0.19) % (Math.PI * 2),
            freq: 0.7 + (((x * 7 + y * 13) % 10) / 10) * 0.9,
            color: colors[(Math.floor(x / gap) + Math.floor(y / gap)) % colors.length],
            baseAlpha: 0.04 + radialWeight * 0.18,
          });
        }
      }
    };

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const span = Math.ceil(width / gap) * gap + gap;
      // Smooth, slow single-direction horizontal drift (left -> right)
      const drift = prefersReducedMotion ? 0 : (time * 0.0025) % span;

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const drawX = ((c.x + drift) % span) - pixelSize;
        const nx = Math.max(0, Math.min(1, drawX / width));
        const ny = Math.max(0, Math.min(1, c.y / height));

        // Blank-space weight: peaks in the middle open band (ny ~0.48..0.74) & far-right margin
        const midBand = Math.max(0, 1 - Math.abs(ny - 0.61) / 0.16);
        const rightMargin = Math.max(0, (nx - 0.72) / 0.28) * (ny > 0.12 && ny < 0.85 ? 1 : 0.3);
        const blankFactor = Math.min(1, Math.max(midBand, rightMargin * 0.85));

        // Double pixel size in blank space (1x behind text -> 2x in open space)
        const drawSize = pixelSize * (1 + blankFactor);
        const offset = (drawSize - pixelSize) * 0.5;

        const wave = prefersReducedMotion
          ? 0.55
          : (Math.sin(time * speed * c.freq + c.phase) + 1) * 0.5;
        const baseAlpha = 0.02 + blankFactor * 0.14 + nx * 0.03;
        const alpha = baseAlpha * (0.55 + wave * 0.45);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = c.color;
        ctx.fillRect(drawX - offset, c.y - offset, drawSize, drawSize);
      }
      ctx.globalAlpha = 1;
    };

    buildGrid();
    drawFrame(0);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      observer = new ResizeObserver(() => {
        buildGrid();
        if (prefersReducedMotion) drawFrame(0);
      });
      observer.observe(canvas.parentElement);
    }

    if (!prefersReducedMotion) {
      const tick = (t: number) => {
        drawFrame(t);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, [colors, gap, pixelSize, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
};
