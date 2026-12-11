import { motion } from 'framer-motion';
import { Check, Loader2, Minus } from 'lucide-react';
import type { ParseProgress } from '../../types/instagram';
import { fmt } from '../../lib/format';
import { Button } from '../ui/Button';
import { CATEGORIES } from './categories';

export function Analyzing({ progress, fileName, bytes, onCancel }: { progress: ParseProgress; fileName: string; bytes: number; onCancel: () => void }) {
  const reading = progress.stage === 'reading';
  const overall = reading ? progress.progress * 0.35 : 0.35 + progress.progress * 0.65;
  const pctDone = Math.round(overall * 100);
  return (
    <section className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1fr_1fr]">
      <div>
        <p className="text-[15px] text-haze">
          {fileName} <span className="text-haze/60">({(bytes / 1_048_576).toFixed(bytes > 10_485_760 ? 0 : 1)} MB)</span>
        </p>
        <div className="numeral mt-3 text-[clamp(120px,22vw,260px)] text-gradient-ig" aria-live="polite" aria-label={`${pctDone} percent`}>
          {pctDone}
          <span className="text-[0.4em] align-top">%</span>
        </div>
        <p className="headline mt-4 text-[28px]">{reading ? 'Opening your archive…' : progress.stage === 'done' ? 'Done.' : 'Reading your year…'}</p>
        <p className="mt-2 max-w-sm text-[15px] text-haze">
          {reading
            ? 'Only the data files are unpacked. Your photos and videos stay compressed and untouched.'
            : 'Counting messages, likes and follows. Large exports take a few seconds.'}
        </p>
        <Button variant="ghost" size="sm" className="mt-6 -ml-4" onClick={onCancel}>Cancel</Button>
      </div>

      <ul className="glass rounded-[28px] p-3" aria-label="Analysis progress">
        {CATEGORIES.map(({ id, label, icon: Icon }, i) => {
          const c = progress.categories[id];
          const finished = progress.stage === 'done' || (c && c.progress >= 1);
          const missing = !reading && (progress.stage === 'done' ? !c || c.count === 0 : false);
          return (
            <motion.li
              key={id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06, type: 'spring', stiffness: 160, damping: 22 }}
              className="relative flex items-center gap-4 overflow-hidden rounded-2xl px-4 py-3.5"
            >
              <motion.span
                aria-hidden
                className="absolute inset-y-0 left-0 bg-white/[0.06]"
                animate={{ width: `${(c?.progress ?? (progress.stage === 'done' ? 1 : 0)) * 100}%` }}
                transition={{ type: 'spring', stiffness: 60, damping: 20 }}
              />
              <Icon size={19} className={`relative ${missing ? 'text-haze/40' : 'text-mist'}`} />
              <span className={`relative flex-1 text-[15px] ${missing ? 'text-haze/50' : 'text-mist'}`}>{label}</span>
              <span className="relative text-[14px] tabular-nums text-haze">
                {missing ? 'Not in export' : c ? fmt(c.count) : ''}
              </span>
              <span className="relative grid h-6 w-6 place-items-center">
                {missing ? <Minus size={15} className="text-haze/50" /> : finished ? <Check size={17} className="text-emerald-300" /> : <Loader2 size={16} className="animate-spin text-haze" />}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
