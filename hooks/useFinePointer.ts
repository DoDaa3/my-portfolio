'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

/**
 * True when cursor effects (tilt, magnetic pull, spotlights) should run:
 * a mouse or trackpad is present and the visitor hasn't asked for reduced motion.
 */
export function useFinePointer() {
  const reduced = useReducedMotion();
  const [fine, setFine] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setFine(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return fine && !reduced;
}
