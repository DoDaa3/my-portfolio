'use client';

import { useEffect, useRef } from 'react';

const CHARSET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789{}[]()<>/\\=+-*;:.,_$#@&|!?%~^';
const CELL_W = 11;
const CELL_H = 20;
const FONT_SIZE = 13;
/** Cursor influence radius in px */
const RADIUS = 130;

const randomChar = () => CHARSET[(Math.random() * CHARSET.length) | 0];

/**
 * A full-bleed field of code characters drawn on a canvas. Characters near the
 * cursor (or a finger on touch screens) light up in the accent color and scramble,
 * then fade back as it moves away. Only the cells that change are redrawn, and the
 * animation loop sleeps when nothing is lit. With reduced motion the field is static.
 */
export default function CodeField({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    let cols = 0;
    let rows = 0;
    let chars: string[] = [];
    let heat = new Float32Array(0);
    let lastScramble = new Float64Array(0);
    let fg = '250 250 250';
    let accent = '#3b82f6';
    let fontFamily = 'monospace';
    let pointer: { x: number; y: number } | null = null;
    let raf = 0;
    let running = false;

    const readTheme = () => {
      const styles = getComputedStyle(root);
      fg = styles.getPropertyValue('--fg').trim() || fg;
      accent = styles.getPropertyValue('--accent').trim() || accent;
      fontFamily = styles.getPropertyValue('--font-mono').trim() || 'ui-monospace, monospace';
    };

    const baseAlpha = () => (root.classList.contains('dark') ? 0.07 : 0.09);

    const drawCell = (i: number) => {
      const x = (i % cols) * CELL_W;
      const y = ((i / cols) | 0) * CELL_H;
      ctx.clearRect(x, y, CELL_W, CELL_H);
      const h = heat[i];
      if (h > 0.02) {
        ctx.globalAlpha = Math.min(1, 0.25 + h * 0.85);
        ctx.fillStyle = accent;
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgb(${fg} / ${baseAlpha()})`;
      }
      ctx.fillText(chars[i], x + CELL_W / 2, y + CELL_H / 2);
    };

    const drawAll = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < chars.length; i++) drawCell(i);
    };

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${FONT_SIZE}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      cols = Math.ceil(rect.width / CELL_W);
      rows = Math.ceil(rect.height / CELL_H);
      chars = Array.from({ length: cols * rows }, randomChar);
      heat = new Float32Array(cols * rows);
      lastScramble = new Float64Array(cols * rows);
      drawAll();
    };

    const frame = (now: number) => {
      let active = false;
      const rect = canvas.getBoundingClientRect();

      // Heat cells around the pointer
      if (pointer) {
        const px = pointer.x - rect.left;
        const py = pointer.y - rect.top;
        const c0 = Math.max(0, Math.floor((px - RADIUS) / CELL_W));
        const c1 = Math.min(cols - 1, Math.ceil((px + RADIUS) / CELL_W));
        const r0 = Math.max(0, Math.floor((py - RADIUS) / CELL_H));
        const r1 = Math.min(rows - 1, Math.ceil((py + RADIUS) / CELL_H));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const dx = c * CELL_W + CELL_W / 2 - px;
            const dy = r * CELL_H + CELL_H / 2 - py;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < RADIUS) {
              const i = r * cols + c;
              const t = 1 - d / RADIUS;
              heat[i] = Math.max(heat[i], t * t);
            }
          }
        }
      }

      // Scramble and cool every lit cell
      for (let i = 0; i < heat.length; i++) {
        const h = heat[i];
        if (h <= 0) continue;
        if (now - lastScramble[i] > 60 + (1 - h) * 260 && Math.random() < 0.35 + h * 0.5) {
          chars[i] = randomChar();
          lastScramble[i] = now;
        }
        heat[i] = h < 0.015 ? 0 : h * 0.93;
        drawCell(i);
        if (heat[i] > 0) active = true;
      }

      if (active || pointer) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    };

    const wake = () => {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };

    const inside = (x: number, y: number) => {
      const rect = canvas.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer = inside(e.clientX, e.clientY) ? { x: e.clientX, y: e.clientY } : null;
      if (pointer) wake();
    };
    const onPointerLeave = () => {
      pointer = null;
    };

    // A few characters change on their own now and then so the field feels alive
    const ambient = window.setInterval(() => {
      if (reduced || document.hidden || !chars.length) return;
      for (let k = 0; k < 4; k++) {
        const i = (Math.random() * chars.length) | 0;
        chars[i] = randomChar();
        if (heat[i] === 0) drawCell(i);
      }
    }, 140);

    // Redraw in the new colors when the theme toggles
    const themeObserver = new MutationObserver(() => {
      readTheme();
      drawAll();
    });
    themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });

    const resizeObserver = new ResizeObserver(() => setup());

    readTheme();
    setup();
    // Redraw once the mono web font has loaded so characters use it
    document.fonts?.ready.then(() => {
      readTheme();
      setup();
    });
    resizeObserver.observe(canvas);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(ambient);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
