import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Staggered entrance used inside slides. `i` is the position in the sequence. */
export function Reveal({ i = 0, children, className = '', y = 22, as = 'div' }: { i?: number; children: ReactNode; className?: string; y?: number; as?: 'div' | 'span' | 'li' }) {
  const reduce = useReducedMotion();
  const C = motion[as];
  return (
    <C
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.12 + i * 0.09 }}
    >
      {children}
    </C>
  );
}
