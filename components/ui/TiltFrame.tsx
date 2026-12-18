'use client';

import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useFinePointer } from '@/hooks/useFinePointer';

interface Props {
  children: ReactNode;
  className?: string;
  /** Maximum tilt in degrees */
  max?: number;
}

/** A preview frame that tilts in 3D toward the cursor, with a soft moving glare. */
export default function TiltFrame({ children, className = '', max = 6 }: Props) {
  const fine = useFinePointer();
  const ref = useRef<HTMLDivElement>(null);
  const spring = { stiffness: 180, damping: 20, mass: 0.5 };
  // Cursor position across the frame, from -0.5 to 0.5
  const px = useSpring(0, spring);
  const py = useSpring(0, spring);
  const rotateY = useTransform(px, [-0.5, 0.5], [-max, max]);
  const rotateX = useTransform(py, [-0.5, 0.5], [max, -max]);
  // The glare is a soft circle moved with transforms, never a repainted gradient
  const glareX = useMotionValue(0);
  const glareY = useMotionValue(0);
  const [hover, setHover] = useState(false);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
    glareX.set(e.clientX - rect.left);
    glareY.set(e.clientY - rect.top);
  };

  const reset = () => {
    px.set(0);
    py.set(0);
    setHover(false);
  };

  return (
    <div ref={ref} onPointerMove={fine ? onMove : undefined} onPointerEnter={() => setHover(true)} onPointerLeave={reset} className={`[perspective:1200px] ${className}`}>
      <motion.div style={fine ? { rotateX, rotateY } : undefined} className="relative h-full w-full [transform-style:preserve-3d]">
        {children}
        {fine && (
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
            <motion.div
              className="absolute left-0 top-0 -ml-[200px] -mt-[200px] h-[400px] w-[400px] rounded-full"
              style={{ x: glareX, y: glareY, background: 'radial-gradient(closest-side, rgba(255,255,255,0.16), transparent)' }}
              initial={false}
              animate={{ opacity: hover ? 1 : 0 }}
              transition={{ duration: 0.3 }}
            />
          </div>
        )}
      </motion.div>
    </div>
  );
}
