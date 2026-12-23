'use client';

import { useEffect, useRef } from 'react';
import { CHARSET } from '@/lib/glyphs';
import { WAVE_EVENT, type WaveDetail } from '@/lib/events';

const CELL_W = 11;
const CELL_H = 20;
const FONT_SIZE = 13;
/** Cursor influence radius in px */
const RADIUS = 130;

/** How fast a click wave travels, in px per second. The hero text uses it to jump on time */
export const WAVE_SPEED = 760;
/** Distance between two rings, and how far the rings trail behind the front */
const RING = 84;
const TAIL = 150;
/** How far a ring pushes characters away from the click, in px */
const PUSH = 15;

// Rows of the pre-drawn character sheet
const REST = 0;
const LIT = 1;
const HOT = 2;

interface Wave {
  x: number;
  y: number;
  start: number;
}

interface Props {
  className?: string;
  /** Called with viewport coordinates when a wave starts here */
  onWave?: (x: number, y: number) => void;
}

const randomIndex = () => (Math.random() * CHARSET.length) | 0;

/**
 * A full-bleed field of code characters on a canvas.
 * - Characters near the cursor light up and scramble, then fade back.
 * - A click drops a stone in it: rings of characters are pushed outwards, swell, and
 *   flash amber at the front. Several waves add up, so they interfere like real ones.
 * Colors come from the CSS variables at the canvas, so a section can restyle it.
 * The loop sleeps when nothing moves. With reduced motion the field is static.
 */
export default function CodeField({ className = '', onWave }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onWaveRef = useRef(onWave);
  useEffect(() => {
    onWaveRef.current = onWave;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let chars = new Uint8Array(0);
    let heat = new Float32Array(0);
    let lastScramble = new Float64Array(0);
    let restAlpha = 0.1;
    let pointer: { x: number; y: number } | null = null;
    let waves: Wave[] = [];
    let raf = 0;
    let running = false;
    let visible = true;

    // Every character pre-drawn in the three colors, so a full redraw is only image copies
    const sheet = document.createElement('canvas');

    const buildSheet = () => {
      const styles = getComputedStyle(canvas);
      const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
      restAlpha = parseFloat(read('--field-alpha', '0.1'));
      const colors = [`rgb(${read('--fg', '236 242 255')})`, read('--accent', '#5c8dff'), `rgb(${read('--signal', '255 184 46')})`];
      sheet.width = CHARSET.length * CELL_W * dpr;
      sheet.height = colors.length * CELL_H * dpr;
      const s = sheet.getContext('2d')!;
      s.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.font = `${FONT_SIZE}px ${read('--font-mono', 'monospace')}`;
      s.textAlign = 'center';
      s.textBaseline = 'middle';
      colors.forEach((color, row) => {
        s.fillStyle = color;
        for (let c = 0; c < CHARSET.length; c++) s.fillText(CHARSET[c], c * CELL_W + CELL_W / 2, row * CELL_H + CELL_H / 2);
      });
    };

    const stamp = (i: number, tone: number, alpha: number, dx = 0, dy = 0, scale = 1) => {
      const w = CELL_W * scale;
      const h = CELL_H * scale;
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        sheet,
        chars[i] * CELL_W * dpr,
        tone * CELL_H * dpr,
        CELL_W * dpr,
        CELL_H * dpr,
        (i % cols) * CELL_W + (CELL_W - w) / 2 + dx,
        ((i / cols) | 0) * CELL_H + (CELL_H - h) / 2 + dy,
        w,
        h
      );
    };

    const drawCell = (i: number) => {
      ctx.clearRect((i % cols) * CELL_W, ((i / cols) | 0) * CELL_H, CELL_W, CELL_H);
      const h = heat[i];
      if (h > 0.02) stamp(i, LIT, Math.min(1, 0.25 + h * 0.85));
      else stamp(i, REST, restAlpha);
    };

    const drawAll = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < chars.length; i++) drawCell(i);
    };

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / CELL_W);
      rows = Math.ceil(height / CELL_H);
      const total = cols * rows;
      chars = Uint8Array.from({ length: total }, randomIndex);
      heat = new Float32Array(total);
      lastScramble = new Float64Array(total);
      buildSheet();
      drawAll();
    };

    /** Redraws the whole field, displaced by every running wave */
    const drawWaves = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const live = waves.map((w) => {
        const r = ((now - w.start) / 1000) * WAVE_SPEED;
        return { x: w.x, y: w.y, r, power: Math.exp(-r / 780) };
      });
      for (let i = 0; i < chars.length; i++) {
        const x = (i % cols) * CELL_W + CELL_W / 2;
        const y = ((i / cols) | 0) * CELL_H + CELL_H / 2;
        let dx = 0;
        let dy = 0;
        let glow = 0;
        let front = 0;
        for (const w of live) {
          const ox = x - w.x;
          const oy = y - w.y;
          const d = Math.sqrt(ox * ox + oy * oy) || 1;
          const behind = w.r - d;
          if (behind < -RING / 2 || behind > TAIL * 2.4) continue;
          // A sharp rise ahead of the front, then rings that die out behind it
          const envelope = (behind < 0 ? 1 + behind / (RING / 2) : Math.exp(-behind / TAIL)) * w.power;
          const crest = Math.cos((behind / RING) * Math.PI * 2);
          const push = crest * envelope * PUSH;
          dx += (ox / d) * push;
          dy += (oy / d) * push;
          glow += Math.max(0, crest) * envelope;
          if (behind < RING * 0.4) front = Math.max(front, Math.max(0, crest) * envelope);
          if (behind > -6 && behind < 14 && now - lastScramble[i] > 60) {
            chars[i] = randomIndex();
            lastScramble[i] = now;
          }
        }
        const h = heat[i];
        glow = Math.min(1, glow);
        if (front > 0.12) stamp(i, HOT, Math.min(1, 0.2 + front * 1.1), dx, dy, 1 + front * 0.9);
        else if (glow > 0.05 || h > 0.02) stamp(i, LIT, Math.min(1, 0.14 + Math.max(glow, h) * 0.85), dx, dy, 1 + glow * 0.6);
        else stamp(i, REST, restAlpha, dx, dy);
      }
      const reach = Math.min(Math.hypot(width, height) + TAIL * 2.4, 2600);
      waves = waves.filter((w) => ((now - w.start) / 1000) * WAVE_SPEED < reach);
    };

    const frame = (now: number) => {
      let active = false;

      // Heat cells around the pointer
      if (pointer) {
        const rect = canvas.getBoundingClientRect();
        const px = pointer.x - rect.left;
        const py = pointer.y - rect.top;
        const c0 = Math.max(0, Math.floor((px - RADIUS) / CELL_W));
        const c1 = Math.min(cols - 1, Math.ceil((px + RADIUS) / CELL_W));
        const r0 = Math.max(0, Math.floor((py - RADIUS) / CELL_H));
        const r1 = Math.min(rows - 1, Math.ceil((py + RADIUS) / CELL_H));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const d = Math.hypot(c * CELL_W + CELL_W / 2 - px, r * CELL_H + CELL_H / 2 - py);
            if (d < RADIUS) {
              const t = 1 - d / RADIUS;
              const i = r * cols + c;
              heat[i] = Math.max(heat[i], t * t);
            }
          }
        }
      }

      const waving = waves.length > 0;
      for (let i = 0; i < heat.length; i++) {
        const h = heat[i];
        if (h <= 0) continue;
        if (now - lastScramble[i] > 60 + (1 - h) * 260 && Math.random() < 0.35 + h * 0.5) {
          chars[i] = randomIndex();
          lastScramble[i] = now;
        }
        heat[i] = h < 0.015 ? 0 : h * 0.93;
        if (!waving) drawCell(i);
        if (heat[i] > 0) active = true;
      }
      if (waving) {
        drawWaves(now);
        // Leave a clean, undisplaced field once the last wave is gone
        if (!waves.length) drawAll();
      }

      if ((active || pointer || waves.length) && visible) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const wake = () => {
      if (running || reduced || !visible) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };

    const inside = (x: number, y: number) => {
      const rect = canvas.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    };

    const startWave = (x: number, y: number) => {
      if (reduced || !inside(x, y)) return;
      const rect = canvas.getBoundingClientRect();
      waves = [...waves.slice(-3), { x: x - rect.left, y: y - rect.top, start: performance.now() }];
      onWaveRef.current?.(x, y);
      wake();
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer = inside(e.clientX, e.clientY) ? { x: e.clientX, y: e.clientY } : null;
      if (pointer) wake();
    };
    const onPointerLeave = () => {
      pointer = null;
    };
    const onClick = (e: MouseEvent) => {
      // Only clicks that belong to this section: menus and the chat float above it.
      // Keyboard "clicks" on buttons report 0,0 and are ignored
      const section = canvas.closest('section');
      if (e.detail > 0 && section && e.target instanceof Node && section.contains(e.target)) startWave(e.clientX, e.clientY);
    };
    const onWaveEvent = (e: Event) => {
      const { x, y } = (e as CustomEvent<WaveDetail>).detail;
      startWave(x, y);
    };

    // A few characters change on their own now and then so the field feels alive
    const ambient = window.setInterval(() => {
      if (reduced || document.hidden || !visible || waves.length || !chars.length) return;
      for (let k = 0; k < 4; k++) {
        const i = (Math.random() * chars.length) | 0;
        chars[i] = randomIndex();
        if (heat[i] === 0) drawCell(i);
      }
    }, 140);

    // Redraw in the new colors when the theme toggles
    const themeObserver = new MutationObserver(() => {
      buildSheet();
      drawAll();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      if (Math.abs(rect.width - width) > 1 || Math.abs(rect.height - height) > 1) setup();
    });
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && waves.length) wake();
    });

    setup();
    // Redraw once the mono web font has loaded so characters use it
    document.fonts?.ready.then(() => {
      buildSheet();
      drawAll();
    });
    resizeObserver.observe(canvas);
    viewObserver.observe(canvas);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick);
    window.addEventListener(WAVE_EVENT, onWaveEvent);
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(ambient);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener(WAVE_EVENT, onWaveEvent);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
