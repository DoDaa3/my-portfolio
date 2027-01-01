'use client';

import Image from 'next/image';
import { useCallback, useEffect, useImperativeHandle, useRef, type PointerEvent, type Ref } from 'react';
import { GlyphCanvas, sampleImage, type Cell } from '@/lib/glyphs';

export interface GlyphImageHandle {
  /** Turn the whole image into the picture or into code, in a circle growing from a point */
  show: (picture: boolean, at?: { x: number; y: number }) => void;
}

interface Props {
  src: string;
  alt: string;
  sizes: string;
  look: 'portrait' | 'screen';
  position?: string;
  /** Crop closer than `cover` does, around `position` */
  zoom?: number;
  cell: Cell;
  /** What it shows at rest. The pointer always reveals the other one */
  start: 'code' | 'picture';
  /** Start as code and turn into the picture the first time it scrolls into view */
  compileOnView?: boolean;
  lens?: number;
  filler?: string;
  /** Load and convert it right after the page loads, instead of while scrolling to it */
  eager?: boolean;
  /** Send the file as it is instead of a resized, compressed copy */
  original?: boolean;
  className?: string;
  ref?: Ref<GlyphImageHandle>;
}

/**
 * A real image with a canvas on top that can redraw it in code characters.
 * Without JavaScript, or if the image can't be read, the plain image shows.
 */
export default function GlyphImage({ src, alt, sizes, look, position = '50% 50%', zoom = 1, cell, start, compileOnView, lens = 110, filler, eager, original, className = '', ref }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GlyphCanvas | null>(null);
  const cellKey = `${cell.w}/${cell.h}/${cell.font}`;

  const show = useCallback((picture: boolean, at?: { x: number; y: number }) => {
    const box = boxRef.current?.getBoundingClientRect();
    const engine = engineRef.current;
    if (!box || !engine) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return engine.settle(picture ? 1 : 0);
    engine.sweep(at ? at.x - box.left : box.width / 2, at ? at.y - box.top : box.height / 2, picture ? 1 : 0, 620);
  }, []);

  useImperativeHandle(ref, () => ({ show }), [show]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const img = box?.querySelector('img');
    if (!box || !canvas || !img) return;

    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const css = (name: string) => getComputedStyle(box).getPropertyValue(name).trim();
    const engine = new GlyphCanvas(canvas, {
      cell,
      picture: start === 'picture' && !(compileOnView && !reduced),
      lens,
      paper: '',
      ink: '',
    });

    // Cover the picture until its characters are ready, so it never flashes before compiling
    if (compileOnView && !reduced) {
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0b1636';
      ctx.fillRect(0, 0, 1, 1);
    }

    let ready = false;
    let drawn = '';
    const draw = () => {
      if (!img.complete || !img.naturalWidth) return;
      const rect = box.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      // Load, fonts, size and theme can all ask for a redraw: only do it if something changed
      const key = [Math.round(rect.width), Math.round(rect.height), root.classList.contains('dark'), img.currentSrc, document.fonts?.status].join();
      if (key === drawn) return;
      drawn = key;
      engine.setColors(look === 'portrait' ? `rgb(${css('--canvas')})` : '#0b1636', `rgb(${css('--signal')})`);
      const family = css('--font-mono') || 'monospace';
      engine.resize(rect.width, rect.height, family);
      try {
        engine.setSample(
          sampleImage(img, { cell, family, cols: engine.cols, rows: engine.rows, position, zoom, look, dark: root.classList.contains('dark'), filler })
        );
        engine.paintAll();
        engineRef.current = engine;
        ready = true;
      } catch {
        // The image can't be read back (e.g. another domain): leave the plain image
        engine.settle(1);
      }
    };

    let idle = 0;
    let gone = false;
    const drawSoon = () => {
      if (!img.complete || !img.naturalWidth) return;
      // Decode off the main thread first: reading a big image back would otherwise freeze the page
      img
        .decode()
        .catch(() => {})
        .then(() => {
          if (gone) return;
          if (!window.requestIdleCallback) return draw();
          window.cancelIdleCallback(idle);
          idle = window.requestIdleCallback(draw, { timeout: 400 });
        });
    };
    drawSoon();
    img.addEventListener('load', drawSoon);
    document.fonts?.ready.then(drawSoon);

    let size = '';
    const resize = new ResizeObserver(() => {
      const rect = box.getBoundingClientRect();
      const next = `${Math.round(rect.width)}x${Math.round(rect.height)}`;
      if (next !== size) drawSoon();
      size = next;
    });
    resize.observe(box);
    const theme = new MutationObserver(draw);
    theme.observe(root, { attributes: true, attributeFilter: ['class'] });

    let compiled = false;
    const view = new IntersectionObserver(
      ([entry]) => {
        // Half of the image is visible, or it fills half the screen (images taller than the screen)
        const seen = entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= window.innerHeight * 0.5;
        if (!compileOnView || reduced || compiled || !seen) return;
        compiled = true;
        const go = () => (ready ? show(true) : window.setTimeout(go, 120));
        window.setTimeout(go, 450);
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] }
    );
    view.observe(box);

    return () => {
      gone = true;
      engine.destroy();
      engineRef.current = null;
      window.cancelIdleCallback?.(idle);
      img.removeEventListener('load', drawSoon);
      resize.disconnect();
      theme.disconnect();
      view.disconnect();
    };
    // `cell` is compared by value through cellKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, look, position, zoom, start, compileOnView, lens, filler, cellKey, show]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const box = boxRef.current!.getBoundingClientRect();
    engineRef.current?.point({ x: e.clientX - box.left, y: e.clientY - box.top });
  };

  // Same math as object-position, in percent (only needed when zoomed)
  const [x, y] = zoom === 1 ? [0, 0] : position.split(' ').map(parseFloat);

  return (
    <div ref={boxRef} onPointerMove={onMove} onPointerLeave={() => engineRef.current?.point(null)} className={`relative overflow-hidden ${className}`}>
      <div className="absolute" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%`, left: `${(1 - zoom) * x}%`, top: `${(1 - zoom) * y}%` }}>
        <Image src={src} alt={alt} fill sizes={sizes} unoptimized={original} loading={eager ? 'eager' : 'lazy'} style={{ objectPosition: position }} className="object-cover" />
      </div>
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
