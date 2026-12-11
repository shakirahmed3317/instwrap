import { motion, useTransform } from 'framer-motion';
import { usePointerParallax } from '../../hooks/usePointerParallax';

export interface Glow { color: string; x: string; y: string; size: string; depth?: number }

/** Ambient, slowly drifting colour fields. Depth controls how much each layer follows the pointer. */
export function Backdrop({ glows, className = '' }: { glows: Glow[]; className?: string }) {
  const { x, y } = usePointerParallax();
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden grain ${className}`}>
      {glows.map((g, i) => (
        <GlowLayer key={i} g={g} i={i} px={x} py={y} />
      ))}
    </div>
  );
}

function GlowLayer({ g, i, px, py }: { g: Glow; i: number; px: ReturnType<typeof usePointerParallax>['x']; py: ReturnType<typeof usePointerParallax>['y'] }) {
  const d = g.depth ?? 20 + i * 12;
  const tx = useTransform(px, (v) => v * d);
  const ty = useTransform(py, (v) => v * d);
  return (
    <motion.div style={{ x: tx, y: ty, left: g.x, top: g.y, width: g.size, height: g.size }} className="absolute -translate-x-1/2 -translate-y-1/2">
      <div
        className="h-full w-full rounded-full opacity-70 blur-[90px]"
        style={{ background: g.color, animation: `drift ${16 + i * 5}s ease-in-out ${i * -3}s infinite` }}
      />
    </motion.div>
  );
}
