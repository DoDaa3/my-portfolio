'use client';

import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

interface Props {
  value: number;
  suffix?: string;
  duration?: number;
}

/**
 * Counts up to `value` the first time it scrolls into view. The final number is
 * server-rendered, so it reads correctly without JavaScript, and the text keeps
 * the same width while counting (tabular numbers) so nothing shifts.
 */
export default function CountUp({ value, suffix = '', duration = 1.6 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const final = `${value}${suffix}`;

  // Start from zero once hydrated, unless the visitor prefers reduced motion
  useEffect(() => {
    if (!reduced && ref.current && !inView) ref.current.textContent = `0${suffix}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!inView || !el) return;
    if (reduced) {
      el.textContent = final;
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = `${Math.round(v)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, reduced, value, suffix, duration, final]);

  return (
    <span ref={ref} className="tabular-nums">
      {final}
    </span>
  );
}
