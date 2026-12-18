'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useSpring } from 'motion/react';
import { useFinePointer } from '@/hooks/useFinePointer';

interface Props {
  children: ReactNode;
  /** How far the content follows the cursor, as a share of the cursor's offset */
  strength?: number;
  className?: string;
}

/** Pulls its content gently toward the cursor and springs back when it leaves. */
export default function Magnetic({ children, strength = 0.25, className = '' }: Props) {
  const fine = useFinePointer();
  const ref = useRef<HTMLSpanElement>(null);
  const spring = { stiffness: 260, damping: 18, mass: 0.4 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span
      ref={ref}
      onPointerMove={fine ? onMove : undefined}
      onPointerLeave={reset}
      style={{ x, y }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.span>
  );
}
