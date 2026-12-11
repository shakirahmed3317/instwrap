import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, KeyRound, Lock, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';

const cards = [
  { title: 'Your personality', glyph: '✦', from: '#8B5CF6', to: '#3D7BFF', rot: -12, x: -120, y: 26 },
  { title: 'Your people', glyph: '◐', from: '#FF8A3D', to: '#FF3D8B', rot: 9, x: 118, y: 40 },
  { title: 'Your year', glyph: '2026', from: '#FF3D8B', to: '#8B5CF6', rot: 0, x: 0, y: 0 },
];

export function Welcome({ onStart, onHaveFile }: { onStart: () => void; onHaveFile: () => void }) {
  const reduce = useReducedMotion();
  return (
    <section className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
      <div className="max-w-xl">
        <motion.h1
          className="headline text-[clamp(44px,7.4vw,92px)] text-mist"
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 90, damping: 18 }}
        >
          Your year on Instagram, played back as a&nbsp;story.
        </motion.h1>
        <motion.p
          className="mt-6 max-w-md text-[17px] leading-relaxed text-haze"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.6 }}
        >
          Bring the data export Instagram already gives you. We turn your messages, likes, follows and late-night scrolling into a Wrapped worth sharing, and your data never leaves this browser.
        </motion.p>
        <motion.div
          className="mt-9 flex flex-wrap items-center gap-3"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, type: 'spring', stiffness: 120, damping: 20 }}
        >
          <Button size="lg" onClick={onStart} icon={<ArrowRight size={18} />}>Get started</Button>
          <Button size="lg" variant="glass" onClick={onHaveFile}>I already have my export</Button>
        </motion.div>
        <ul className="mt-12 grid max-w-lg gap-4 text-[14px] text-haze sm:grid-cols-3">
          <li className="flex gap-2.5"><Lock size={17} className="mt-0.5 shrink-0 text-mist" aria-hidden />Nothing is uploaded. It all runs in this tab.</li>
          <li className="flex gap-2.5"><KeyRound size={17} className="mt-0.5 shrink-0 text-mist" aria-hidden />No login, and we never ask for your password.</li>
          <li className="flex gap-2.5"><Sparkles size={17} className="mt-0.5 shrink-0 text-mist" aria-hidden />Only real numbers from your own export.</li>
        </ul>
      </div>

      <div className="relative mx-auto hidden h-[520px] w-full max-w-[460px] sm:block" aria-hidden>
        {cards.map((c, i) => (
          <motion.div
            key={c.title}
            className="absolute left-1/2 top-1/2 h-[440px] w-[248px] overflow-hidden rounded-[30px] p-6 shadow-2xl"
            style={{ background: `linear-gradient(155deg, ${c.from}, ${c.to})`, marginLeft: -124, marginTop: -220 }}
            initial={reduce ? false : { opacity: 0, y: 80, rotate: 0, x: 0 }}
            animate={{ opacity: 1, y: c.y, rotate: c.rot, x: c.x }}
            transition={{ type: 'spring', stiffness: 70, damping: 16, delay: 0.15 + i * 0.12 }}
          >
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((s) => (
                <span key={s} className={`h-[3px] flex-1 rounded-full ${s <= i + 1 ? 'bg-white' : 'bg-white/35'}`} />
              ))}
            </div>
            <p className="mt-6 text-[15px] font-medium text-white/85">{c.title}</p>
            <p className="numeral mt-auto pt-24 text-[96px] text-white" style={{ fontVariationSettings: "'wdth' 75" }}>{c.glyph}</p>
            <div className="mt-6 space-y-2">
              <span className="block h-2.5 w-3/4 rounded-full bg-white/30" />
              <span className="block h-2.5 w-1/2 rounded-full bg-white/20" />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
