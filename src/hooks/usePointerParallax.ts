import { useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useEffect } from 'react';

/** Normalized pointer position (-1..1) with spring smoothing, for subtle background parallax. */
export function usePointerParallax() {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 40, damping: 18 });
  const sy = useSpring(y, { stiffness: 40, damping: 18 });
  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      x.set((e.clientX / window.innerWidth) * 2 - 1);
      y.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduce, x, y]);
  return { x: sx, y: sy };
}
