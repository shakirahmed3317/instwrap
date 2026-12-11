import { motion } from 'framer-motion';
import { Users } from 'lucide-react';
import { dateLabel, fmt, hourLabel, pct } from '../../../lib/format';
import { Counter } from '../../ui/Counter';
import { Reveal } from '../../ui/Reveal';
import { Label, Note, SlideFrame } from '../SlideFrame';
import { THEMES } from '../themes';
import type { SlideProps } from './IntroSlides';

export function SocialSlide({ w }: SlideProps) {
  const m = w.messaging;
  const top = m?.topConversations ?? [];
  const max = Math.max(1, ...top.map((c) => c.total));
  return (
    <SlideFrame theme={THEMES.social}>
      {m?.closest ? (
        <>
          <Reveal i={0}><Label>Your closest connection</Label></Reveal>
          <Reveal i={1}><h2 className="headline mt-[2cqw] break-words text-[13cqw] text-white">{m.closest.title}</h2></Reveal>
          <Reveal i={2}>
            <p className="mt-[2.4cqw] text-[3.8cqw] leading-snug text-white/80">
              {fmt(m.closest.total)} messages back and forth, {pct(m.closest.sent / m.closest.total)} of them from you. That’s {pct(m.closest.shareOfDirect)} of all your one-on-one messages.
            </p>
          </Reveal>
        </>
      ) : (
        <Reveal i={0}><h2 className="headline text-[10cqw] text-white">Your people</h2></Reveal>
      )}

      {top.length > 0 && (
        <div className="mt-auto pt-[4cqw]">
          <Reveal i={3}><p className="mb-[2.4cqw] text-[3.4cqw] font-medium text-white/70">Your top conversations</p></Reveal>
          <ol className="space-y-[2cqw]">
            {top.map((c, i) => (
              <Reveal as="li" key={c.title + i} i={4 + i} className="relative">
                <div className="flex items-baseline justify-between gap-[2cqw] text-[3.6cqw]">
                  <span className="flex min-w-0 items-center gap-[1.6cqw] truncate font-medium text-white">
                    <span className="numeral w-[4cqw] shrink-0 text-[4cqw] text-white/50">{i + 1}</span>
                    <span className="truncate">{c.title}</span>
                    {c.isGroup && <Users className="h-[3.4cqw] w-[3.4cqw] shrink-0 text-white/50" aria-label="Group chat" />}
                  </span>
                  <span className="shrink-0 tabular-nums text-white/70">{fmt(c.total)}</span>
                </div>
                <div className="mt-[1.2cqw] flex h-[1.6cqw] overflow-hidden rounded-full bg-white/10">
                  <motion.div className="h-full bg-white" initial={{ width: 0 }} animate={{ width: `${(c.sent / max) * 100}%` }} transition={{ delay: 0.6 + i * 0.08, type: 'spring', stiffness: 60, damping: 16 }} />
                  <motion.div className="h-full bg-white/40" initial={{ width: 0 }} animate={{ width: `${(c.received / max) * 100}%` }} transition={{ delay: 0.7 + i * 0.08, type: 'spring', stiffness: 60, damping: 16 }} />
                </div>
              </Reveal>
            ))}
          </ol>
          <Reveal i={10}>
            <p className="mt-[2.4cqw] flex items-center gap-[3cqw] text-[2.9cqw] text-white/60">
              <span className="flex items-center gap-[1cqw]"><i className="h-[2cqw] w-[2cqw] rounded-full bg-white" /> sent by you</span>
              <span className="flex items-center gap-[1cqw]"><i className="h-[2cqw] w-[2cqw] rounded-full bg-white/40" /> received</span>
            </p>
          </Reveal>
        </div>
      )}

      {m?.mostMessaged && m.mostMessaged.title !== m.closest?.title && (
        <Reveal i={11}>
          <p className="glass mt-[3cqw] rounded-[4cqw] px-[4cqw] py-[3cqw] text-[3.4cqw] text-white/90">
            You messaged <b className="font-semibold text-white">{m.mostMessaged.title}</b> the most: {fmt(m.mostMessaged.sent)} messages sent.
          </p>
        </Reveal>
      )}

      {w.topAccounts.length > 0 && (
        <Reveal i={12}>
          <div className={top.length ? 'mt-[3cqw]' : 'mt-auto'}>
            <p className="mb-[1.6cqw] text-[3.4cqw] font-medium text-white/70">Accounts you liked and commented on most</p>
            <div className="flex flex-wrap gap-[1.6cqw]">
              {w.topAccounts.slice(0, top.length ? 3 : 5).map((a) => (
                <span key={a.username} className="rounded-full bg-white/12 px-[3cqw] py-[1.4cqw] text-[3.2cqw] text-white" style={{ background: 'rgba(255,255,255,.12)' }}>
                  @{a.username} <span className="text-white/60">{fmt(a.total)}</span>
                </span>
              ))}
            </div>
          </div>
        </Reveal>
      )}
      <Note>Closest connection is the one-on-one chat with the most messages where you both talked. Group chats are ranked by total messages.</Note>
    </SlideFrame>
  );
}

export function MessagingSlide({ w }: SlideProps) {
  const m = w.messaging!;
  const total = m.sent + m.received;
  const tiles = [
    { label: 'Longest conversation', value: m.longestConversation.title, sub: `${fmt(m.longestConversation.total)} messages` },
    { label: 'Busiest day', value: dateLabel(m.busiestDay.date, { month: 'short', day: 'numeric' }), sub: `${fmt(m.busiestDay.count)} messages` },
    { label: 'Busiest month', value: m.busiestMonth.month.split(' ')[0], sub: `${fmt(m.busiestMonth.count)} messages` },
    { label: 'Daily average', value: m.avgPerDay >= 10 ? fmt(m.avgPerDay) : m.avgPerDay.toFixed(1), sub: 'messages a day' },
  ];
  return (
    <SlideFrame theme={THEMES.messaging}>
      <Reveal i={0}><Label>Your messaging Wrapped</Label></Reveal>
      <div className="mt-[3cqw] grid grid-cols-2 gap-[3cqw]">
        <Reveal i={1}>
          <Counter value={m.sent} className="numeral block text-[14.5cqw] text-white" />
          <p className="mt-[1.4cqw] text-[3.6cqw] text-white/75">sent</p>
        </Reveal>
        <Reveal i={2}>
          <Counter value={m.received} delay={0.15} className="numeral block text-[14.5cqw] text-white/55" />
          <p className="mt-[1.4cqw] text-[3.6cqw] text-white/75">received</p>
        </Reveal>
      </div>
      <Reveal i={3}>
        <div className="mt-[3.4cqw] flex h-[2.4cqw] overflow-hidden rounded-full bg-white/15" role="img" aria-label={`${pct(m.sent / total)} sent by you`}>
          <motion.div className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-white" initial={{ width: 0 }} animate={{ width: `${(m.sent / total) * 100}%` }} transition={{ delay: 0.5, type: 'spring', stiffness: 50, damping: 15 }} />
        </div>
        <p className="mt-[1.8cqw] text-[3.2cqw] text-white/70">
          {fmt(m.textSent)} typed, {fmt(m.sharesSent)} shared posts and reels, {fmt(m.mediaSent)} photos and videos.
        </p>
      </Reveal>

      <div className="mt-auto grid grid-cols-2 gap-[2.6cqw]">
        {tiles.map((t, i) => (
          <Reveal key={t.label} i={4 + i} className="glass min-w-0 rounded-[5cqw] p-[3.6cqw]">
            <p className="text-[3cqw] text-white/65">{t.label}</p>
            <p className={`headline mt-[1.4cqw] line-clamp-2 break-words text-white ${t.value.length > 9 ? 'text-[4.6cqw]' : 'text-[6cqw]'}`}>{t.value}</p>
            <p className="mt-[0.8cqw] text-[3cqw] text-white/70">{t.sub}</p>
          </Reveal>
        ))}
      </div>
      {m.longestSession && (
        <Reveal i={8}>
          <p className="mt-[2.6cqw] text-[3.3cqw] leading-snug text-white/80">
            Your longest back-and-forth: {fmt(m.longestSession.messages)} messages with {m.longestSession.title} in {m.longestSession.minutes < 1 ? 'under a minute' : `${fmt(m.longestSession.minutes)} minutes`}, on {dateLabel(m.longestSession.start, { month: 'long', day: 'numeric' })}. You peak around {hourLabel(m.peakHour)}.
          </p>
        </Reveal>
      )}
      <Note>Counts real messages: text, shares, photos and videos. Reactions, unsent messages and group updates are left out.</Note>
    </SlideFrame>
  );
}
