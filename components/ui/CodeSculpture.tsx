'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Sculpture } from '@/lib/sculpture';
import type { ShapeId } from '@/lib/sculpture/shapes';

export interface SculptureHandle {
  wave: (x: number, y: number) => void;
}

interface Props {
  shape: ShapeId;
  playing: boolean;
  onNext: () => void;
  className?: string;
  ref?: Ref<SculptureHandle>;
}

/**
 * The 3D object in the hero, built from code characters. Drag to turn it, click for the
 * next shape. It loads after the page is readable, and big plain brackets take its place
 * in browsers without WebGL 2.
 */
export default function CodeSculpture({ shape, playing, onNext, className = '', ref }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sculpture = useRef<Sculpture | null>(null);
  const [failed, setFailed] = useState(false);

  const latest = useRef({ shape, playing, onNext });
  useEffect(() => {
    latest.current = { shape, playing, onNext };
    sculpture.current?.show(shape);
  }, [shape, playing, onNext]);
  useEffect(() => sculpture.current?.setPlaying(playing), [playing]);

  useImperativeHandle(ref, () => ({ wave: (x, y) => sculpture.current?.wave(x, y) }), []);

  useEffect(() => {
    let stopped = false;
    // The characters are drawn once, so the font has to be there first
    Promise.all([import('@/lib/sculpture'), document.fonts?.ready])
      .then(([{ createSculpture }]) => {
        if (stopped || !canvasRef.current || !stageRef.current) return;
        sculpture.current = createSculpture(canvasRef.current, stageRef.current, {
          shape: latest.current.shape,
          playing: latest.current.playing,
          reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onNext: () => latest.current.onNext(),
        });
        if (!sculpture.current) setFailed(true);
      })
      .catch((error) => {
        console.warn('The 3D sculpture could not start', error);
        if (!stopped) setFailed(true);
      });
    return () => {
      stopped = true;
      sculpture.current?.destroy();
      sculpture.current = null;
    };
  }, []);

  return (
    <div ref={stageRef} data-sculpture aria-hidden className={`relative cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}>
      <div className="absolute inset-[6%] rounded-full bg-primary-500/25 blur-3xl dark:bg-primary-600/30" />
      {failed ? (
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[9rem] font-semibold leading-none tracking-tighter text-primary-500">
          &lt;<span className="text-signal">/</span>&gt;
        </span>
      ) : (
        <canvas ref={canvasRef} className="pointer-events-none absolute -inset-x-4 -bottom-10 -top-24 h-[calc(100%+8.5rem)] w-[calc(100%+2rem)] sm:-inset-x-28 sm:w-[calc(100%+14rem)]" />
      )}
    </div>
  );
}
