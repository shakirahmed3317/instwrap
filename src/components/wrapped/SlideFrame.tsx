import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Mark } from '../ui/Logo';
import type { SlideTheme } from './themes';

/**
 * The visual shell of every slide: base colour, slow glows, a few floating shapes,
 * and a small footer watermark (kept in exported images).
 */
export function SlideFrame({
  theme, children, footer, shapes = 'rings', className = '',
}: { theme: SlideTheme; children: ReactNode; footer?: ReactNode; shapes?: 'rings' | 'dots' | 'none'; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="absolute inset-0 overflow-hidden grain" style={{ background: theme.base }}>
      {theme.glows.map((g, i) => (
        <div
          key={i}
          aria-hidden
          className="absolute rounded-full opacity-80"
          style={{
            left: g.x, top: g.y, width: g.size, height: g.size, background: g.color,
            transform: 'translate(-50%, -50%)', filter: 'blur(60px)',
            animation: reduce ? undefined : `drift ${14 + i * 4}s ease-in-out ${-i * 2}s infinite`,
          }}
        />
      ))}
      {shapes !== 'none' && !reduce && <Floaters kind={shapes} accent={theme.accent} />}
      <div className={`relative z-10 flex h-full flex-col px-[7cqw] pb-[6cqw] pt-[19cqw] ${className}`}>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <div className="mt-[4cqw] flex items-center justify-between text-[2.9cqw] text-white/60">
          <span className="flex items-center gap-[1.6cqw]"><Mark size={14} /> instwrap.com</span>
          {footer}
        </div>
      </div>
    </div>
  );
}

function Floaters({ kind, accent }: { kind: 'rings' | 'dots'; accent: string }) {
  const items = kind === 'rings'
    ? [{ x: '78%', y: '22%', s: '26cqw', d: 0 }, { x: '8%', y: '64%', s: '14cqw', d: 1.5 }]
    : [{ x: '84%', y: '30%', s: '3cqw', d: 0 }, { x: '12%', y: '48%', s: '2cqw', d: 1 }, { x: '70%', y: '76%', s: '2.4cqw', d: 2 }];
  return (
    <>
      {items.map((it, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="absolute rounded-full"
          style={{
            left: it.x, top: it.y, width: it.s, height: it.s,
            border: kind === 'rings' ? `1.5px solid ${accent}55` : undefined,
            background: kind === 'dots' ? `${accent}aa` : undefined,
          }}
          animate={{ y: [0, -14, 0], rotate: kind === 'rings' ? [0, 20, 0] : 0 }}
          transition={{ duration: 7 + i * 2, repeat: Infinity, ease: 'easeInOut', delay: it.d }}
        />
      ))}
    </>
  );
}

/** Small supporting label above a big number. Sentence case, not an all-caps eyebrow. */
export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-[3.6cqw] font-medium text-white/75 ${className}`}>{children}</p>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-auto pt-[3cqw] text-[2.9cqw] leading-snug text-white/55">{children}</p>;
}
