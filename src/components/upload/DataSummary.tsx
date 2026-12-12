import { motion } from 'framer-motion';
import { AlertTriangle, Check, Info, Minus, Play, Trash2 } from 'lucide-react';
import type { ParsedExport } from '../../types/instagram';
import type { Period, WrappedData } from '../../types/wrapped';
import { countFor } from '../../lib/parser';
import { dateLabel, fmt, plural } from '../../lib/format';
import { Button } from '../ui/Button';
import { CATEGORIES } from './categories';

function detail(d: ParsedExport, id: string): string {
  switch (id) {
    case 'messages': {
      const groups = d.conversations.filter((c) => c.isGroup).length;
      return `${plural(d.conversations.length, 'conversation')}${groups ? `, ${groups} of them group chats` : ''}`;
    }
    case 'connections': {
      const c = d.connections;
      const parts = [];
      if (c.hasFollowingFile) parts.push('accounts you follow');
      if (c.hasFollowersFile) parts.push(`${fmt(c.followers.length)} followers listed`);
      if (c.recentlyUnfollowed.length) parts.push(`${fmt(c.recentlyUnfollowed.length)} recently unfollowed`);
      return parts.join(', ');
    }
    case 'likes': return `${fmt(d.likedPosts.length)} posts, ${fmt(d.likedComments.length)} comments`;
    case 'comments': return 'Comments you wrote';
    case 'stories': return `${fmt(d.stories.posted.length)} posted, ${fmt(d.stories.viewed.length)} viewed`;
    case 'searches': return `${fmt(d.profileSearches.length)} profiles, ${fmt(d.keywordSearches.length)} terms`;
    default: return [d.posts.length && `${fmt(d.posts.length)} posts`, d.saved.length && `${fmt(d.saved.length)} saved`, d.reposts.length && `${fmt(d.reposts.length)} reposts`].filter(Boolean).join(', ');
  }
}

export function DataSummary({
  data, wrapped, periods, period, onPeriod, onPlay, onClear,
}: {
  data: ParsedExport; wrapped: WrappedData; periods: Period[]; period: Period;
  onPeriod: (p: Period) => void; onPlay: () => void; onClear: () => void;
}) {
  const hello = data.profile.name || data.profile.username;
  const warnings: string[] = [];
  if (wrapped.following?.followersListIsPartial && data.connections.hasFollowersFile)
    warnings.push(
      `Your export lists ${fmt(data.connections.followers.length)} followers${wrapped.following.insightsFollowers ? `, but Instagram’s own insights show ${fmt(wrapped.following.insightsFollowers)}` : ''}. This usually means the export used a limited date range. We’ll skip “who doesn’t follow you back” rather than guess.`,
    );
  if (data.conversations.length && !wrapped.messaging)
    warnings.push('We found your messages but couldn’t work out which ones you sent, so message stats are hidden.');
  if (data.meta.unreadableFiles.length) warnings.push(`${plural(data.meta.unreadableFiles.length, 'file')} couldn’t be read and were skipped.`);

  return (
    <section className="py-10 lg:py-14">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
        <h1 className="headline text-[clamp(38px,5.6vw,64px)]">{hello ? `Here’s what we found, ${hello}.` : 'Here’s what we found.'}</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-haze">
          {fmt(data.meta.jsonFiles)} data files read from {fmt(data.meta.totalFiles)} in your export, covering {dateLabel(wrapped.coverage.start)} to {dateLabel(wrapped.coverage.end)}.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, type: 'spring', stiffness: 120, damping: 20 }}
        className="glass mt-8 flex flex-col gap-5 rounded-[28px] p-5 sm:p-6 md:flex-row md:items-center md:justify-between"
      >
        <div>
          <p className="headline text-[22px]">Which year?</p>
          <p className="mt-1 text-[14px] text-haze">Your Wrapped only counts activity inside this range.</p>
          <div role="radiogroup" aria-label="Time range" className="mt-4 flex flex-wrap gap-2">
            {periods.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={p.id === period.id}
                onClick={() => onPeriod(p)}
                className={`rounded-full px-4 py-2 text-[14px] font-medium transition-colors ${p.id === period.id ? 'bg-mist text-ink' : 'bg-white/5 text-haze hover:bg-white/10 hover:text-mist'}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <Button size="lg" className="w-full shrink-0 md:w-auto md:px-10" onClick={onPlay} icon={<Play size={17} fill="currentColor" />}>
          Play my Wrapped
        </Button>
      </motion.div>

      <div className="mt-6">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(({ id, label, icon: Icon }, i) => {
            const n = countFor(data, id);
            const shown = id === 'connections' && data.connections.hasFollowingFile ? data.connections.following.length : n;
            return (
              <motion.li
                key={id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                className={`flex min-w-0 items-start gap-3.5 rounded-2xl p-4 ${n ? 'glass' : 'bg-white/[0.02]'}`}
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${n ? 'bg-gradient-to-br from-pink/30 to-violet/30' : 'bg-white/5'}`}>
                  <Icon size={18} className={n ? 'text-mist' : 'text-haze/40'} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`flex items-center justify-between gap-2 text-[15px] ${n ? 'text-mist' : 'text-haze/60'}`}>
                    {label}
                    {n ? <Check size={16} className="text-emerald-300" aria-label="Found" /> : <Minus size={16} className="text-haze/40" aria-label="Not found" />}
                  </p>
                  <p className="numeral mt-1.5 text-[34px]">{n ? fmt(shown) : '—'}</p>
                  <p className="mt-1 text-[13px] leading-snug text-haze sm:truncate">{n ? detail(data, id) : 'Not in this export'}</p>
                </div>
              </motion.li>
            );
          })}
        </ul>

        {warnings.length > 0 && (
          <div className="mt-6 space-y-2">
            {warnings.map((w) => (
              <p key={w} className="flex gap-3 rounded-2xl bg-ember/10 p-4 text-[14px] leading-relaxed text-orange-100 ring-1 ring-ember/25">
                <AlertTriangle size={17} className="mt-0.5 shrink-0 text-ember" />{w}
              </p>
            ))}
          </div>
        )}

        <details className="mt-6 rounded-2xl bg-white/[0.03] p-4 text-[14px] text-haze">
          <summary className="flex cursor-pointer items-center gap-2 text-mist"><Info size={16} /> What can and can’t be measured</summary>
          <ul className="mt-3 space-y-2">
            {wrapped.availability.map((a) => (
              <li key={a.label} className="flex gap-2.5">
                {a.available ? <Check size={15} className="mt-0.5 shrink-0 text-emerald-300" /> : <Minus size={15} className="mt-0.5 shrink-0 text-haze/50" />}
                <span><span className="text-mist">{a.label}.</span> {a.note}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      <div className="mt-8 flex flex-col items-center gap-1">
        <Button variant="ghost" size="sm" onClick={onClear} icon={<Trash2 size={15} />}>
          Clear my data and start over
        </Button>
        <p className="max-w-md px-4 text-center text-[12px] leading-relaxed text-haze/70">
          Your data is only held in this tab’s memory. Clearing it, or closing the tab, erases it completely.
        </p>
      </div>
    </section>
  );
}
