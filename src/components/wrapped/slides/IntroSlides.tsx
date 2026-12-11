import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Clock, Eye, Flame, Heart, MessagesSquare, MoonStar, Sparkles, Sunrise, Users, type LucideIcon } from 'lucide-react';
import type { WrappedData } from '../../../types/wrapped';
import { compact, dateLabel, fmt } from '../../../lib/format';
import { Counter } from '../../ui/Counter';
import { Reveal } from '../../ui/Reveal';
import { Label, Note, SlideFrame } from '../SlideFrame';
import { THEMES } from '../themes';

export interface SlideProps { w: WrappedData; onNext: () => void }

const yearOf = (w: WrappedData) => (w.period.id === 'all' ? null : w.period.label);
/** "In 2026" or "Across your export" — keeps copy honest when the period isn't a calendar year. */
export const inPeriodPhrase = (w: WrappedData) => (w.period.id === 'all' ? 'Across your export' : `In ${w.period.label}`);

export function IntroSlide({ w, onNext }: SlideProps) {
  const reduce = useReducedMotion();
  const year = yearOf(w);
  const big = year ?? 'Your year';
  return (
    <SlideFrame theme={THEMES.intro} shapes="none" footer={w.profile.username && <span>@{w.profile.username}</span>}>
      <Reveal i={0}><Label>{w.profile.name ? `Hey ${w.profile.name}.` : 'Hey there.'} This is</Label></Reveal>
      <Reveal i={1}>
        <h1 className="headline mt-[2cqw] text-[11cqw] text-white">Your Instagram year in&nbsp;review</h1>
      </Reveal>

      <div className="relative mt-auto flex items-end" aria-label={big}>
        <motion.svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-[16cqw] -top-[40cqw] w-[78cqw]" aria-hidden
          initial={{ rotate: -40, opacity: 0 }} animate={{ rotate: reduce ? 0 : 320, opacity: 1 }}
          transition={{ rotate: { duration: 60, repeat: Infinity, ease: 'linear' }, opacity: { duration: 1 } }}>
          <circle cx="100" cy="100" r="84" fill="none" stroke="white" strokeOpacity=".35" strokeWidth="1" strokeDasharray="2 7" />
          <circle cx="100" cy="100" r="64" fill="none" stroke="white" strokeOpacity=".18" strokeWidth="14" strokeDasharray="60 340" strokeLinecap="round" />
        </motion.svg>
        <div className={`numeral relative text-white ${year ? 'text-[37cqw]' : 'text-[20cqw]'}`} style={{ fontVariationSettings: "'wdth' 75, 'opsz' 96" }}>
          {String(big).split('').map((ch, i) => (
            <motion.span key={i} className="inline-block"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: '40%', rotate: 8 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.35 + i * 0.08 }}>
              {ch === ' ' ? ' ' : ch}
            </motion.span>
          ))}
        </div>
      </div>
      <Reveal i={6}>
        <p className="mt-[3cqw] text-[3.6cqw] text-white/75">
          {dateLabel(Math.max(w.period.start, w.coverage.start), { month: 'long', day: 'numeric' })} to {dateLabel(Math.min(w.period.end - 1, w.coverage.end), { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </Reveal>
      <Reveal i={7}>
        <button
          data-export-ignore
          onClick={(e) => { e.stopPropagation(); onNext(); }}
          className="mt-[6cqw] flex h-[13cqw] w-full items-center justify-center gap-2 rounded-full bg-white text-[4.2cqw] font-semibold text-ink transition-transform active:scale-[.98]"
        >
          Start my Wrapped <ArrowRight size={18} />
        </button>
      </Reveal>
    </SlideFrame>
  );
}

const PERSONA_ICON: Record<string, LucideIcon> = {
  'night-owl': MoonStar, 'early-bird': Sunrise, 'double-tapper': Heart, 'social-butterfly': MessagesSquare,
  networker: Users, commentator: MessagesSquare, storyteller: Flame, ghost: Eye, lurker: Eye, regular: Clock,
};

export function PersonalitySlide({ w }: SlideProps) {
  const p = w.personality;
  const Icon = PERSONA_ICON[p.id] ?? Sparkles;
  const reduce = useReducedMotion();
  return (
    <SlideFrame theme={THEMES.personality} shapes="dots">
      <Reveal i={0}><Label>Your Instagram personality</Label></Reveal>
      <div className="relative my-[5cqw] grid h-[38cqw] w-[38cqw] place-items-center">
        <motion.div aria-hidden className="absolute inset-0 rounded-full"
          style={{ background: 'conic-gradient(from 0deg, #FFB35C, #FF3D8B, #8B5CF6, #3D7BFF, #FFB35C)' }}
          initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1, rotate: reduce ? 0 : 360 }}
          transition={{ scale: { type: 'spring', stiffness: 90, damping: 12, delay: 0.2 }, opacity: { delay: 0.2 }, rotate: { duration: 18, repeat: Infinity, ease: 'linear' } }} />
        <div className="absolute inset-[1.6cqw] rounded-full bg-[#0C0A24]" />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.5 }} className="relative">
          <Icon className="h-[15cqw] w-[15cqw] text-white" strokeWidth={1.6} />
        </motion.div>
      </div>
      <Reveal i={3}><h2 className="headline text-[12.5cqw] text-white">{p.name}</h2></Reveal>
      <Reveal i={4}><p className="mt-[2cqw] text-[4.4cqw] text-white/80">{p.tagline}</p></Reveal>
      <ul className="mt-auto space-y-[2cqw]">
        {p.reasons.map((r, i) => (
          <Reveal as="li" i={5 + i} key={r} className="glass flex items-start gap-[2.6cqw] rounded-[4cqw] px-[4cqw] py-[3cqw] text-[3.5cqw] leading-snug text-white/90">
            <Sparkles className="mt-[0.4cqw] h-[3.6cqw] w-[3.6cqw] shrink-0 text-[#FFB35C]" />{r}
          </Reveal>
        ))}
      </ul>
    </SlideFrame>
  );
}

export function TotalsSlide({ w }: SlideProps) {
  const t = w.totals;
  const tiles = [
    { label: 'Messages sent', value: t.messagesSent },
    { label: 'Posts liked', value: t.postLikes },
    { label: 'Comments liked', value: t.commentLikes },
    { label: 'Comments written', value: t.commentsMade },
  ].filter((x) => x.value > 0);
  return (
    <SlideFrame theme={THEMES.totals}>
      <Reveal i={0}><Label>{inPeriodPhrase(w)} you made</Label></Reveal>
      <Reveal i={1}>
        <Counter value={t.interactions} className="numeral mt-[2cqw] block text-[25cqw] text-white" format={(n) => (t.interactions >= 100_000 ? compact(n) : fmt(n))} />
      </Reveal>
      <Reveal i={2}><p className="headline mt-[2cqw] text-[7.5cqw] text-white">interactions on Instagram.</p></Reveal>
      <div className="mt-auto grid grid-cols-2 gap-[2.6cqw]">
        {tiles.map((tile, i) => (
          <Reveal key={tile.label} i={3 + i} className="glass rounded-[5cqw] p-[4cqw]">
            <Counter value={tile.value} delay={0.4 + i * 0.12} className="numeral block text-[9.5cqw] text-white" />
            <p className="mt-[1.6cqw] text-[3.3cqw] text-white/75">{tile.label}</p>
          </Reveal>
        ))}
      </div>
      <Note>
        Interactions are messages you sent, likes on posts and comments, comments you wrote{t.storyInteractions ? `, and ${fmt(t.storyInteractions)} story likes, polls and reactions` : ''}. Received messages and story views aren’t counted.
      </Note>
    </SlideFrame>
  );
}
