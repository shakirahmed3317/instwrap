import { useReducedMotion } from 'framer-motion';
import { Download, RotateCcw, Share2 } from 'lucide-react';
import { Area, AreaChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { compact, fmt } from '../../../lib/format';
import { Reveal } from '../../ui/Reveal';
import { Label, Note, SlideFrame } from '../SlideFrame';
import { THEMES } from '../themes';
import type { SlideProps } from './IntroSlides';

export function TimelineSlide({ w }: SlideProps) {
  const t = w.timeline!;
  const reduce = useReducedMotion();
  return (
    <SlideFrame theme={THEMES.timeline} shapes="none">
      <Reveal i={0}><Label>Your Instagram timeline</Label></Reveal>
      <Reveal i={1}>
        <h2 className="headline mt-[2cqw] text-[11cqw] text-white">
          {new Date(Number(t.peak.key.slice(0, 4)), Number(t.peak.key.slice(5)) - 1).toLocaleString('en-US', { month: 'long' })} was your peak.
        </h2>
      </Reveal>
      <Reveal i={2}>
        <p className="mt-[2cqw] text-[3.8cqw] text-white/75">{fmt(t.peak.total)} actions that month.</p>
      </Reveal>

      <Reveal i={3} className="mt-[5cqw] h-[62cqw] -mx-[3cqw]">
        <div className="h-full" role="img" aria-label={`Monthly activity: ${t.months.map((m) => `${m.label} ${m.total}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={t.months} margin={{ top: 18, right: 14, bottom: 0, left: 14 }}>
              <defs>
                <linearGradient id="tl-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#22D3EE" stopOpacity={0.75} />
                  <stop offset="1" stopColor="#3D7BFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="tl-stroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#22D3EE" />
                  <stop offset="1" stopColor="#FF3D8B" />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" axisLine={false} tickLine={false} interval={0} tick={{ fill: 'rgba(255,255,255,.6)', fontSize: 10 }} />
              <YAxis hide domain={[0, 'dataMax']} />
              <Tooltip
                cursor={{ stroke: 'rgba(255,255,255,.3)' }}
                contentStyle={{ background: 'rgba(8,6,15,.85)', border: 'none', borderRadius: 12, color: 'white', fontSize: 12 }}
                formatter={(v) => [fmt(Number(v)), 'actions']}
              />
              <Area type="monotone" dataKey="total" stroke="url(#tl-stroke)" strokeWidth={3} fill="url(#tl-fill)" isAnimationActive={!reduce} animationBegin={400} animationDuration={1200} />
              <ReferenceDot x={t.peak.label} y={t.peak.total} r={6} fill="#FF3D8B" stroke="white" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Reveal>

      <ul className="mt-auto space-y-[2cqw]">
        {t.highlights.map((h, i) => (
          <Reveal as="li" i={4 + i} key={h} className="flex gap-[2.4cqw] text-[3.6cqw] leading-snug text-white/90">
            <span className="mt-[1.4cqw] h-[1.8cqw] w-[1.8cqw] shrink-0 rounded-full bg-[#22D3EE]" />{h}
          </Reveal>
        ))}
      </ul>
      <Note>Actions are messages you sent, likes, comments, stories and searches, by month in your local time.{t.partial.length ? ` Your export only partly covers ${t.partial.join(' and ')}.` : ''}</Note>
    </SlideFrame>
  );
}

export function RecapSlide({ w, onReplay, onShare, onSave, sharing }: SlideProps & { onReplay: () => void; onShare: () => void; onSave: () => void; sharing: boolean }) {
  const m = w.messaging;
  const cells = [
    { label: 'Top connection', value: m?.closest?.title },
    { label: 'Busiest month', value: w.timeline ? new Date(Number(w.timeline.peak.key.slice(0, 4)), Number(w.timeline.peak.key.slice(5)) - 1).toLocaleString('en-US', { month: 'long' }) : m?.busiestMonth.month.split(' ')[0] },
    { label: 'Messages sent', value: m ? fmt(m.sent) : undefined },
    { label: 'Top emoji', value: w.language?.emojis[0]?.label },
    { label: 'Interactions', value: w.totals.interactions ? compact(w.totals.interactions) : undefined },
    { label: 'Peak hour', value: w.habits ? new Date(2000, 0, 1, w.habits.peakHour).toLocaleTimeString('en-US', { hour: 'numeric' }).toLowerCase() : undefined },
  ].filter((c): c is { label: string; value: string } => !!c.value);
  return (
    <SlideFrame theme={THEMES.recap} shapes="rings" footer={w.profile.username && <span>@{w.profile.username}</span>}>
      <Reveal i={0}><Label>{w.period.id === 'all' ? 'My Instagram, wrapped' : `My ${w.period.label} on Instagram`}</Label></Reveal>
      <Reveal i={1}>
        <p className="mt-[3cqw] text-[3.4cqw] text-white/70">I’m</p>
        <h2 className="headline text-[12cqw] text-white">{w.personality.name}</h2>
      </Reveal>
      <div className="mt-[5cqw] grid grid-cols-2 gap-x-[4cqw] gap-y-[4.4cqw]">
        {cells.map((c, i) => (
          <Reveal key={c.label} i={2 + i} className="min-w-0 border-t border-white/25 pt-[2.4cqw]">
            <p className="text-[3cqw] text-white/65">{c.label}</p>
            <p className="headline mt-[1cqw] truncate text-[7.4cqw] text-white">{c.value}</p>
          </Reveal>
        ))}
      </div>
      <div data-export-ignore className="mt-auto pt-[4cqw]">
        <Reveal i={9} className="flex gap-[2cqw]">
          <button onClick={(e) => { e.stopPropagation(); onShare(); }} disabled={sharing}
            className="flex h-[12cqw] flex-1 items-center justify-center gap-2 rounded-full bg-white text-[3.8cqw] font-semibold text-ink transition-transform active:scale-[.98] disabled:opacity-60">
            <Share2 size={17} /> {sharing ? 'Preparing…' : 'Share'}
          </button>
          <button onClick={(e) => { e.stopPropagation(); onSave(); }} aria-label="Save as image"
            className="glass grid h-[12cqw] w-[12cqw] place-items-center rounded-full text-white"><Download size={18} /></button>
          <button onClick={(e) => { e.stopPropagation(); onReplay(); }} aria-label="Replay"
            className="glass grid h-[12cqw] w-[12cqw] place-items-center rounded-full text-white"><RotateCcw size={18} /></button>
        </Reveal>
      </div>
      <Note>Made from my own Instagram data export, processed privately on my device. Make yours at instwrap.com</Note>
    </SlideFrame>
  );
}
