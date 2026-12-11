import type { ParsedExport } from '../../types/instagram';
import type { AccountStat, HabitStats, MonthPoint, Period, TimelineStats } from '../../types/wrapped';
import { isRealMessage } from './messaging';
import { hourOf, inPeriod, monthKey, MONTHS, weekdayOf } from './time';

type Source = 'messages' | 'likes' | 'comments' | 'stories' | 'other';
interface Event { ts: number; source: Source }

/**
 * Things you actively did. Viewing stories is deliberately excluded: it's passive, and
 * Instagram only exports a short recent window of it, which would distort the year.
 */
export function yourActions(d: ParsedExport, period: Period): { events: Event[]; sources: string[] } {
  const within = inPeriod(period);
  const events: Event[] = [];
  const sources = new Set<string>();
  const add = (list: { ts: number }[], source: Source, name: string) => {
    let n = 0;
    for (const r of list) if (within(r.ts)) { events.push({ ts: r.ts, source }); n++; }
    if (n) sources.add(name);
  };
  add(d.conversations.flatMap((c) => c.messages.filter((m) => m.fromSelf && isRealMessage(m))), 'messages', 'messages you sent');
  add(d.likedPosts, 'likes', 'post likes');
  add(d.likedComments, 'likes', 'comment likes');
  add(d.comments, 'comments', 'comments');
  add(d.stories.posted, 'stories', 'stories you posted');
  add([...d.stories.liked, ...d.stories.polls, ...d.stories.quizzes, ...d.stories.emojiReactions, ...d.stories.questions, ...d.stories.sliders], 'stories', 'story replies & likes');
  add([...d.profileSearches, ...d.keywordSearches], 'other', 'searches');
  add(d.posts, 'other', 'posts');
  return { events, sources: [...sources] };
}

export function habitStats(events: Event[], sources: string[]): HabitStats | undefined {
  if (events.length < 20) return undefined;
  const hours = new Array(24).fill(0);
  const weekdays = new Array(7).fill(0);
  const heatmap = Array.from({ length: 7 }, () => new Array(24).fill(0));
  for (const e of events) {
    const h = hourOf(e.ts), w = weekdayOf(e.ts);
    hours[h]++; weekdays[w]++; heatmap[w][h]++;
  }
  const total = events.length;
  const sumHours = (from: number, to: number) => hours.slice(from, to).reduce((a, b) => a + b, 0);
  const day = sumHours(6, 18);
  return {
    totalEvents: total,
    hours,
    weekdays,
    heatmap,
    peakHour: hours.indexOf(Math.max(...hours)),
    peakWeekday: weekdays.indexOf(Math.max(...weekdays)),
    dayShare: day / total,
    nightShare: 1 - day / total,
    lateNightShare: sumHours(0, 5) / total,
    sources,
  };
}

export function timelineStats(events: Event[], period: Period, coverage: { start: number; end: number }): TimelineStats | undefined {
  const start = Math.max(period.start, coverage.start);
  const end = Math.min(period.end, coverage.end + 1);
  const months: MonthPoint[] = [];
  const index = new Map<string, MonthPoint>();
  const cursor = new Date(new Date(start).getFullYear(), new Date(start).getMonth(), 1);
  while (cursor.getTime() < end) {
    const key = monthKey(cursor.getTime());
    const p: MonthPoint = { key, label: MONTHS[cursor.getMonth()], messages: 0, likes: 0, comments: 0, stories: 0, total: 0 };
    months.push(p); index.set(key, p);
    cursor.setMonth(cursor.getMonth() + 1);
  }
  if (months.length < 3) return undefined;
  for (const e of events) {
    const p = index.get(monthKey(e.ts));
    if (!p) continue;
    if (e.source === 'messages') p.messages++;
    else if (e.source === 'likes') p.likes++;
    else if (e.source === 'comments') p.comments++;
    else if (e.source === 'stories') p.stories++;
    p.total++;
  }
  if (months.every((m) => m.total === 0)) return undefined;

  // Partial first/last months (export starts or ends mid-month) shouldn't be called "quiet".
  const full = months.filter((m, i) => {
    const mStart = new Date(Number(m.key.slice(0, 4)), Number(m.key.slice(5)) - 1, 1).getTime();
    const mEnd = new Date(Number(m.key.slice(0, 4)), Number(m.key.slice(5)), 1).getTime();
    return !((i === 0 && start > mStart + 3 * 86400000) || (i === months.length - 1 && end < mEnd - 3 * 86400000));
  });
  const pool = full.length >= 3 ? full : months;
  const peak = pool.reduce((a, b) => (b.total > a.total ? b : a));
  const quietest = pool.reduce((a, b) => (b.total < a.total ? b : a));
  const mean = pool.reduce((n, m) => n + m.total, 0) / pool.length;

  const highlights: string[] = [];
  if (mean > 0) {
    highlights.push(`${fullMonth(peak)} was your biggest month, ${Math.round((peak.total / mean - 1) * 100)}% above your monthly average.`);
    // Which activity drove the peak?
    const drivers: [string, number, number][] = [
      ['messages', peak.messages, avg(pool, 'messages')],
      ['likes', peak.likes, avg(pool, 'likes')],
      ['comments', peak.comments, avg(pool, 'comments')],
      ['story activity', peak.stories, avg(pool, 'stories')],
    ];
    const driver = drivers.filter(([, , a]) => a > 0).sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
    if (driver && driver[1] / driver[2] > 1.4) highlights.push(`Most of that came from ${driver[0]}: ${Math.round(driver[1] / driver[2] * 10) / 10}× your usual.`);
    if (quietest !== peak && quietest.total < mean * 0.6) highlights.push(`${fullMonth(quietest)} was your quietest, with ${Math.round((1 - quietest.total / mean) * 100)}% less activity than average.`);
    // Biggest month-over-month jump.
    let jump: { from: MonthPoint; to: MonthPoint; r: number } | undefined;
    for (let i = 1; i < pool.length; i++) {
      const r = pool[i - 1].total > 20 ? pool[i].total / pool[i - 1].total : 0;
      if (r > 1.6 && (!jump || r > jump.r)) jump = { from: pool[i - 1], to: pool[i], r };
    }
    if (jump && jump.to !== peak) highlights.push(`Activity jumped ${Math.round((jump.r - 1) * 100)}% from ${jump.from.label} to ${jump.to.label}.`);
  }
  const partial = months
    .filter((m) => !full.includes(m))
    .map((m) => {
      const isLast = m === months[months.length - 1];
      const edge = isLast ? end - 1 : start;
      return `${m.label} (${isLast ? 'up to' : 'from'} the ${ordinal(new Date(edge).getDate())})`;
    });
  return { months, peak, quietest, highlights: highlights.slice(0, 3), partial };
}

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const avg = (ms: MonthPoint[], k: 'messages' | 'likes' | 'comments' | 'stories') => ms.reduce((n, m) => n + m[k], 0) / ms.length;
const fullMonth = (m: MonthPoint) => new Date(Number(m.key.slice(0, 4)), Number(m.key.slice(5)) - 1, 1).toLocaleString('en-US', { month: 'long' });

/** Accounts you engaged with most through likes and comments (not DMs, which use display names). */
export function topAccounts(d: ParsedExport, period: Period, selfUsername?: string): AccountStat[] {
  const within = inPeriod(period);
  const map = new Map<string, AccountStat>();
  const bump = (u: string | undefined, key: 'postLikes' | 'commentLikes' | 'comments' | 'storyLikes') => {
    if (!u) return;
    const k = u.toLowerCase();
    if (selfUsername && k === selfUsername.toLowerCase()) return;
    const s = map.get(k) ?? { username: u, postLikes: 0, commentLikes: 0, comments: 0, storyLikes: 0, total: 0 };
    s[key]++; s.total++;
    map.set(k, s);
  };
  for (const r of d.likedPosts) if (within(r.ts)) bump(r.username, 'postLikes');
  for (const r of d.likedComments) if (within(r.ts)) bump(r.username, 'commentLikes');
  for (const r of d.comments) if (within(r.ts)) bump(r.username, 'comments');
  for (const r of d.stories.liked) if (within(r.ts)) bump(r.username, 'storyLikes');
  return [...map.values()].filter((s) => s.total >= 2).sort((a, b) => b.total - a.total).slice(0, 5);
}
