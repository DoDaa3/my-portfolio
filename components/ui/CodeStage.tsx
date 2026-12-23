'use client';

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Sculpture } from '@/lib/sculpture';
import { SHAPES, type ShapeId } from '@/lib/sculpture/shapes';

export interface StageHandle {
  wave: (x: number, y: number) => void;
}

const LABELS: Record<ShapeId, string> = {
  page: 'profile.ts',
  brackets: '</>',
  react: 'React',
  next: 'Next.js',
  typescript: 'TypeScript',
};

interface Props {
  /** The editor window. The element inside it marked `data-code` holds the code */
  children: ReactNode;
  shape: ShapeId;
  onPick: (shape: ShapeId) => void;
  /** This browser can't draw the shapes */
  onUnsupported?: () => void;
  className?: string;
  ref?: Ref<StageHandle>;
}

/**
 * An editor window whose code comes to life: the letters lift off, build a 3D shape above
 * the window, and land again as the same code. It loads after the page is readable.
 * Without WebGL 2 it's simply the window with its code.
 */
export default function CodeStage({ children, shape, onPick, onUnsupported, className = '', ref }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const gripRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sculpture = useRef<Sculpture | null>(null);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);

  const latest = useRef({ shape, playing, onPick, onUnsupported });
  useEffect(() => {
    latest.current = { shape, playing, onPick, onUnsupported };
    sculpture.current?.show(shape);
  }, [shape, playing, onPick, onUnsupported]);
  useEffect(() => sculpture.current?.setPlaying(playing), [playing]);

  useImperativeHandle(ref, () => ({ wave: (x, y) => sculpture.current?.wave(x, y) }), []);

  useEffect(() => {
    let stopped = false;
    const giveUp = () => {
      setFailed(true);
      latest.current.onUnsupported?.();
    };
    // The characters are drawn once, so the font has to be there first
    Promise.all([import('@/lib/sculpture'), document.fonts?.ready])
      .then(([{ createSculpture }]) => {
        const [canvas, stage, grip, page] = [canvasRef.current, stageRef.current, gripRef.current, pageRef.current];
        const code = page?.querySelector<HTMLElement>('[data-code]');
        if (stopped || !canvas || !stage || !grip || !page || !code) return;
        sculpture.current = createSculpture(
          { canvas, stage, grip, page, code },
          {
            shape: latest.current.shape,
            playing: latest.current.playing,
            reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            onNext: () => latest.current.onPick(SHAPES[(SHAPES.indexOf(latest.current.shape) + 1) % SHAPES.length]),
          }
        );
        if (!sculpture.current) giveUp();
      })
      .catch((error) => {
        console.warn('The 3D code could not start', error);
        if (!stopped) giveUp();
      });
    return () => {
      stopped = true;
      sculpture.current?.destroy();
      sculpture.current = null;
    };
  }, []);

  return (
    <div className="min-w-0">
      <div ref={stageRef} data-sculpture className={`relative grid items-center ${className}`}>
        <div aria-hidden className="pointer-events-none absolute inset-x-[8%] bottom-[16%] top-0 rounded-full bg-primary-500/30 opacity-[var(--lay,0)] blur-3xl dark:bg-primary-600/40" />
        <div ref={pageRef} className="relative min-w-0" onFocusCapture={() => onPick('page')}>
          {children}
          {/* Lights up when the window lies down */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-2xl border border-primary-400/80 bg-[radial-gradient(ellipse_at_center,rgba(108,156,255,0.6),rgba(61,116,255,0.16)_55%,transparent_80%)] opacity-[var(--lay,0)] shadow-[0_0_70px_rgba(61,116,255,0.55)]"
          />
        </div>
        <div ref={gripRef} aria-hidden className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing" style={{ pointerEvents: 'none' }} />
        <canvas
          ref={canvasRef}
          aria-hidden
          className="pointer-events-none absolute -inset-x-4 -bottom-16 -top-24 h-[calc(100%+10rem)] w-[calc(100%+2rem)] sm:-inset-x-28 sm:w-[calc(100%+14rem)]"
        />
      </div>

      {!failed && (
        <div role="group" aria-label="What the code turns into" className="relative mt-3 flex flex-wrap items-center justify-center gap-x-0.5 gap-y-1 sm:gap-x-1">
          {SHAPES.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={shape === id}
              aria-label={id === 'page' ? 'Show the code' : `Turn the code into ${id === 'brackets' ? 'a code symbol' : LABELS[id]} in 3D`}
              onClick={() => onPick(id)}
              className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors duration-300 min-[400px]:text-sm sm:px-3 ${
                shape === id ? 'bg-signal text-midnight' : 'text-fg hover:bg-surface-2'
              }`}
            >
              {LABELS[id]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause the 3D animation' : 'Play the 3D animation'}
            className="rounded-md p-2 text-muted transition-colors hover:bg-surface-2 hover:text-fg motion-reduce:hidden"
          >
            {playing ? <Pause className="h-3.5 w-3.5 fill-current" aria-hidden /> : <Play className="h-3.5 w-3.5 fill-current" aria-hidden />}
          </button>
        </div>
      )}
    </div>
  );
}
