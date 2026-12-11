import { motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { fmt, hourLabel, pct } from '../../../lib/format';
import { WEEKDAYS } from '../../../lib/analytics/time';
import { Reveal } from '../../ui/Reveal';
import { Label, Note, SlideFrame } from '../SlideFrame';
import { THEMES } from '../themes';
import { inPeriodPhrase, type SlideProps } from './IntroSlides';

export function HabitsSlide({ w }: SlideProps) {
  const h = w.habits!;
  const reduce = useReducedMotion();
  const max = Math.max(...h.heatmap.flat(), 1);
  const nightPeak = h.peakHour >= 21 || h.peakHour < 5;
  return (
    <SlideFrame theme={THEMES.habits} shapes="none">
      <Reveal i={0}><Label>You were most active at</Label></Reveal>
      <Reveal i={1}>
        <p className="numeral mt-[2cqw] text-[27cqw] text-white" style={{ fontVariationSettings: "'wdth' 75" }}>{hourLabel(h.peakHour)}</p>
      </Reveal>
      <Reveal i={2}>
        <p className="headline mt-[2.4cqw] text-[7cqw] text-white">
          and {WEEKDAYS[h.peakWeekday]}s were your day{nightPeak ? '. Night owl hours.' : '.'}
        </p>
      </Reveal>

      <Reveal i={3} className="mt-auto">
        <div role="img" aria-label="Activity by day of week and hour" className="grid gap-[0.8cqw]" style={{ gridTemplateColumns: 'auto 1fr' }}>
          {h.heatmap.map((row, d) => (
            <div key={d} className="contents">
              <span className="pr-[1.6cqw] text-[2.6cqw] leading-[3.1cqw] text-white/55">{WEEKDAYS[d].slice(0, 3)}</span>
              <div className="grid gap-[0.5cqw]" style={{ gridTemplateColumns: 'repeat(24, 1fr)' }}>
                {row.map((v, hr) => (
                  <motion.span
                    key={hr}
                    className="block h-[3.1cqw] rounded-[0.6cqw]"
                    style={{ background: `rgba(167, 139, 250, ${0.08 + (v / max) * 0.92})`, boxShadow: v === max ? '0 0 12px #A78BFA' : undefined }}
                    initial={reduce ? false : { opacity: 0, scale: 0.3 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + (hr + d * 3) * 0.012, duration: 0.3 }}
                  />
                ))}
              </div>
            </div>
          ))}
          <span />
          <div className="mt-[0.6cqw] flex justify-between text-[2.5cqw] text-white/50">
            <span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>11 pm</span>
          </div>
        </div>
      </Reveal>

      <Reveal i={4}>
        <div className="mt-[4.5cqw]">
          <div className="flex justify-between text-[3.3cqw] text-white/85">
            <span className="flex items-center gap-[1.4cqw]"><Sun className="h-[3.8cqw] w-[3.8cqw]" /> Day {pct(h.dayShare)}</span>
            <span className="flex items-center gap-[1.4cqw]">Night {pct(h.nightShare)} <Moon className="h-[3.8cqw] w-[3.8cqw]" /></span>
          </div>
          <div className="mt-[1.6cqw] flex h-[2.6cqw] overflow-hidden rounded-full">
            <motion.div className="h-full bg-[#FFB35C]" initial={{ width: '50%' }} animate={{ width: `${h.dayShare * 100}%` }} transition={{ delay: 0.9, type: 'spring', stiffness: 40, damping: 14 }} />
            <div className="h-full flex-1 bg-[#4338CA]" />
          </div>
        </div>
      </Reveal>
      <Note>{inPeriodPhrase(w)}: {fmt(h.totalEvents)} actions in your local time ({h.sources.join(', ')}). Day is 6 am to 6 pm.</Note>
    </SlideFrame>
  );
}

export function EmojiSlide({ w }: SlideProps) {
  const l = w.language!;
  const [top, ...rest] = l.emojis;
  const reduce = useReducedMotion();
  const maxWord = Math.max(1, ...l.words.map((x) => x.count));
  return (
    <SlideFrame theme={THEMES.emoji} shapes="none">
      <Reveal i={0}><Label>Your emoji personality</Label></Reveal>
      {top ? (
        <div className="mt-[2cqw] flex items-end gap-[4cqw]">
          <motion.span
            className="block text-[30cqw] leading-none"
            initial={reduce ? false : { scale: 0, rotate: -25 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 10, delay: 0.25 }}
            role="img" aria-label={`Top emoji ${top.label}`}
          >
            {top.label}
          </motion.span>
          <Reveal i={2} className="pb-[4cqw]">
            <p className="numeral text-[12cqw] text-white">{fmt(top.count)}×</p>
            <p className="text-[3.3cqw] text-white/75">your most-sent emoji</p>
          </Reveal>
        </div>
      ) : (
        <Reveal i={1}><p className="headline mt-[3cqw] text-[9cqw] text-white">You’re a words person. No emojis found.</p></Reveal>
      )}

      {rest.length > 0 && (
        <Reveal i={3}>
          <div className="mt-[3cqw] h-[34cqw]" role="img" aria-label={`Other emojis: ${rest.map((e) => `${e.label} ${e.count}`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rest.slice(0, 6)} layout="vertical" margin={{ top: 0, right: 30, bottom: 0, left: 0 }} barCategoryGap="22%">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="label" width={34} interval={0} axisLine={false} tickLine={false} tick={{ fontSize: 20 }} />
                <Bar dataKey="count" radius={[999, 999, 999, 999]} isAnimationActive={!reduce} animationBegin={500} animationDuration={900}
                  label={{ position: 'right', fill: 'rgba(255,255,255,.75)', fontSize: 12 }}>
                  {rest.slice(0, 6).map((_, i) => <Cell key={i} fill={`rgba(255,255,255,${0.85 - i * 0.1})`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Reveal>
      )}

      {l.words.length > 0 && (
        <div className="mt-auto">
          <Reveal i={4}><p className="mb-[2cqw] text-[3.4cqw] font-medium text-white/75">Words you used most</p></Reveal>
          <div className="flex flex-wrap items-baseline gap-x-[3cqw] gap-y-[1cqw]">
            {l.words.map((wd, i) => (
              <Reveal as="span" i={5 + i * 0.5} key={wd.label}>
                <span className="headline text-white" style={{ fontSize: `${4 + (wd.count / maxWord) * 6}cqw`, opacity: 0.55 + (wd.count / maxWord) * 0.45 }}>
                  {wd.label}
                </span>
                <sup className="ml-[0.6cqw] text-[2.6cqw] text-white/60">{fmt(wd.count)}</sup>
              </Reveal>
            ))}
          </div>
        </div>
      )}
      <Note>From {fmt(l.messagesAnalyzed)} messages you typed. Common words like “the” and “just” are skipped; skin tones are counted together.</Note>
    </SlideFrame>
  );
}
