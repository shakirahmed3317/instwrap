import { motion, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import { Mark } from '../ui/Logo';

/** Brief hand-off moment between the summary and the story. */
export function Generating({ name, onDone }: { name?: string; onDone: () => void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 300 : 1700);
    return () => clearTimeout(t);
  }, [onDone, reduce]);
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="relative grid place-items-center">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{ width: 120, height: 120, border: '2px solid', borderColor: ['#FF8A3D', '#FF3D8B', '#8B5CF6'][i] }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={reduce ? { opacity: 0.6 } : { scale: [0.6, 2.6], opacity: [0.9, 0] }}
            transition={{ duration: 1.5, delay: i * 0.25, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}
        <motion.div initial={{ scale: 0.5, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 12 }}>
          <Mark size={72} />
        </motion.div>
        <p className="headline absolute top-[110px] w-[80vw] text-center text-[26px] text-mist">
          Wrapping {name ? `${name}’s` : 'your'} year…
        </p>
      </div>
    </motion.div>
  );
}
