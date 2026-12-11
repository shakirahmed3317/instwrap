import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { SlideDef } from './slides';
import { THEMES } from './themes';

export function SectionMenu({ slides, current, onPick, onClose }: { slides: SlideDef[]; current: number; onPick: (i: number) => void; onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Jump to a section"
      className="absolute inset-0 z-40 flex flex-col bg-ink/80 px-[6cqw] pb-[6cqw] pt-[8cqw] backdrop-blur-xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
    >
      <div className="flex items-center justify-between">
        <p className="headline text-[7cqw] text-white">Jump to</p>
        <button onClick={onClose} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10"><X size={21} /></button>
      </div>
      <ol className="mt-[5cqw] grid flex-1 auto-rows-min grid-cols-2 gap-[2.4cqw] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {slides.map((s, i) => {
          const t = THEMES[s.theme];
          return (
            <motion.li key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, type: 'spring', stiffness: 220, damping: 24 }}>
              <button
                ref={i === 0 ? first : undefined}
                onClick={() => onPick(i)}
                aria-current={i === current ? 'true' : undefined}
                className={`relative flex h-[24cqw] w-full flex-col justify-between overflow-hidden rounded-[4.4cqw] p-[3.4cqw] text-left ring-white transition-transform active:scale-[.97] ${i === current ? 'ring-2' : ''}`}
                style={{ background: `linear-gradient(150deg, ${t.glows[0].color}, ${t.glows[1].color})` }}
              >
                <s.icon className="h-[5cqw] w-[5cqw] text-white" />
                <span className="text-[3.5cqw] font-semibold leading-tight text-white">
                  <span className="mr-[1.4cqw] text-white/60 tabular-nums">{i + 1}</span>{s.title}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ol>
    </motion.div>
  );
}
