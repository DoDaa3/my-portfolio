'use client';

import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue } from 'motion/react';
import { useFinePointer } from '@/hooks/useFinePointer';

interface Props {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * A bento card whose 1px border and surface light up under the cursor.
 * The glow is a blurred circle moved with transforms (GPU-composited), shown
 * through a 1px gap that acts as the border.
 */
export default function SpotlightCard({ children, className = '', innerClassName = '' }: Props) {
  const fine = useFinePointer();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [hover, setHover] = useState(false);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  };

  const glow = (size: number, color: string, opacity: number) =>
    fine && (
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 rounded-full"
        style={{
          x,
          y,
          width: size,
          height: size,
          marginLeft: -size / 2,
          marginTop: -size / 2,
          background: `radial-gradient(closest-side, ${color}, transparent)`,
        }}
        initial={false}
        animate={{ opacity: hover ? opacity : 0 }}
        transition={{ duration: 0.3 }}
      />
    );

  return (
    <div
      ref={ref}
      onPointerMove={fine ? onMove : undefined}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      className={`group relative overflow-hidden rounded-2xl bg-line p-px ${className}`}
    >
      {glow(320, 'var(--accent)', 0.9)}
      <div className={`relative h-full overflow-hidden rounded-[15px] bg-surface ${innerClassName}`}>
        {glow(480, 'var(--glow)', 1)}
        <div className="relative h-full">{children}</div>
      </div>
    </div>
  );
}
