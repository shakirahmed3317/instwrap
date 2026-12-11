import { animate, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

/** Animated integer counter. Jumps straight to the value when reduced motion is preferred. */
export function useCountUp(target: number, { active = true, duration = 1.4, delay = 0 } = {}) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce || !active ? target : 0);
  useEffect(() => {
    if (reduce) { setValue(target); return; }
    if (!active) { setValue(0); return; }
    const controls = animate(0, target, {
      duration, delay, ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(v),
    });
    return () => controls.stop();
  }, [target, active, duration, delay, reduce]);
  return value;
}
