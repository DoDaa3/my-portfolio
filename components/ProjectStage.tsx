'use client';

import Image from 'next/image';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { drawCover, GlyphCanvas, sampleImage, type Sample } from '@/lib/glyphs';
import type { Project } from '@/lib/projects';

const CELL = { w: 8, h: 14, font: 12 };
const PAPER = '#0b1636';
/** Screenshots are anchored to their left edge, so headlines never lose their first letters */
export const shotPosition = ({ imagePosition }: Project) =>
  !imagePosition || imagePosition === 'top' || imagePosition === 'bottom' ? `left ${imagePosition || 'top'}` : imagePosition;

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * The preview that stays on screen while the project list scrolls. Changing project
 * sweeps across the old screenshot, breaks it into code, and compiles the next one out
 * of its own characters. Pointing at it shows the source under the cursor.
 */
export default function ProjectStage({ projects, active }: { projects: Project[]; active: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GlyphCanvas | null>(null);
  const samples = useRef(new Map<number, Sample | null>());
  const previous = useRef(active);
  const activeRef = useRef(active);
  const [took, setTook] = useState<number | null>(null);

  const imageAt = (i: number) => {
    const img = boxRef.current?.querySelector<HTMLImageElement>(`[data-shot="${i}"] img`);
    return img?.complete && img.naturalWidth ? img : null;
  };

  const sampleAt = useCallback(
    (i: number) => {
      const known = samples.current.get(i);
      if (known !== undefined) return known;
      const engine = engineRef.current;
      const img = imageAt(i);
      if (!engine || !img || !engine.cols) return null;
      let sample: Sample | null = null;
      try {
        sample = sampleImage(img, {
          cell: CELL,
          family: getComputedStyle(boxRef.current!).getPropertyValue('--font-mono').trim() || 'monospace',
          cols: engine.cols,
          rows: engine.rows,
          position: shotPosition(projects[i]),
          look: 'screen',
          dark: true,
        });
      } catch {
        // Not readable (another domain): the swap still works with random characters
      }
      samples.current.set(i, sample);
      return sample;
    },
    [projects]
  );

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const styles = getComputedStyle(box);
    const engine = new GlyphCanvas(canvas, { cell: CELL, picture: true, lens: 120, paper: PAPER, ink: `rgb(${styles.getPropertyValue('--signal')})` });
    engineRef.current = engine;
    const observer = new ResizeObserver(() => {
      if (!box.clientWidth) return;
      samples.current.clear();
      engine.resize(box.clientWidth, box.clientHeight, styles.getPropertyValue('--font-mono').trim() || 'monospace');
    });
    observer.observe(box);
    return () => {
      observer.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Runs before paint: the canvas must cover the old picture in the same frame the new one appears under it
  useBrowserLayoutEffect(() => {
    const from = previous.current;
    previous.current = active;
    activeRef.current = active;
    const engine = engineRef.current;
    const box = boxRef.current;
    if (from === active || !engine || !box?.clientWidth) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const old = imageAt(from);
    if (!old || !imageAt(active)) return engine.settle(1);
    const w = box.clientWidth;
    const h = box.clientHeight;
    engine.cover((ctx) => {
      drawCover(ctx, old, w, h, shotPosition(projects[from]));
    });
    engine.setSample(sampleAt(active));
    const started = performance.now();
    engine.sweep(0, active > from ? h : 0, 1, 1150);
    setTook(null);
    const done = window.setTimeout(() => setTook(Math.round(performance.now() - started)), (Math.hypot(w, h) / 1150) * 1000 + 260);
    return () => window.clearTimeout(done);
  }, [active, projects, sampleAt]);

  // Convert the neighbouring screenshots while the browser is idle, so scrolling stays smooth
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 300));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const queue = [active, active + 1, active - 1].filter((i) => projects[i]);
    let id = 0;
    const next = () => {
      const i = queue.shift();
      if (i === undefined) return;
      sampleAt(i);
      id = idle(next);
    };
    const timer = window.setTimeout(() => (id = idle(next)), 1300);
    return () => {
      window.clearTimeout(timer);
      cancel(id);
    };
  }, [active, projects, sampleAt]);

  const project = projects[active];

  return (
    <div>
      <div
        ref={boxRef}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          const rect = e.currentTarget.getBoundingClientRect();
          const engine = engineRef.current;
          const sample = sampleAt(activeRef.current);
          if (engine && sample) engine.primeSample(sample);
          engine?.point({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        }}
        onPointerLeave={() => engineRef.current?.point(null)}
        className="relative aspect-[48/25] w-full overflow-hidden rounded-lg bg-[#0b1636] shadow-2xl shadow-midnight/30 ring-1 ring-line-strong"
      >
        {projects.map((p, i) => (
          <div key={p._id} data-shot={i} className="absolute inset-0" style={{ visibility: i === active ? 'visible' : 'hidden' }}>
            {p.image ? (
              <Image
                src={p.image}
                alt={`Screenshot of ${p.title}`}
                fill
                sizes="(min-width: 1280px) 700px, (min-width: 1024px) 56vw, 1px"
                className="object-cover"
                style={{ objectPosition: shotPosition(p) }}
              />
            ) : (
              <p className="grid h-full place-items-center text-4xl font-semibold text-white">{p.title}</p>
            )}
          </div>
        ))}
        <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
      <p className="mt-4 flex justify-between font-mono text-sm text-muted" aria-hidden>
        <span>
          {active + 1}/{projects.length} {project.title.toLowerCase().replace(/\s+/g, '-')}
        </span>
        <span>{took === null ? 'hover to view source' : <><span className="text-signal-ink">✓</span> compiled in {took} ms</>}</span>
      </p>
    </div>
  );
}
