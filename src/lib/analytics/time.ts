import type { ParsedExport } from '../../types/instagram';
import type { Period } from '../../types/wrapped';

export const DAY = 86_400_000;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Monday = 0 … Sunday = 6, in the viewer's local time zone. */
export const weekdayOf = (ts: number) => (new Date(ts).getDay() + 6) % 7;
export const hourOf = (ts: number) => new Date(ts).getHours();
export const monthKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export const dayKey = (ts: number) => {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const inPeriod = (p: Period) => (ts: number) => ts >= p.start && ts < p.end;

/** Every timestamp in the export that represents something you did (used for coverage + periods). */
export function allActivityTimestamps(d: ParsedExport): number[] {
  const out: number[] = [];
  const add = (list: { ts: number }[]) => { for (const r of list) out.push(r.ts); };
  for (const c of d.conversations) add(c.messages);
  add(d.likedPosts); add(d.likedComments); add(d.comments); add(d.posts);
  add(d.stories.posted); add(d.stories.liked); add(d.stories.polls); add(d.stories.quizzes); add(d.stories.emojiReactions);
  add(d.profileSearches); add(d.keywordSearches);
  return out;
}

export function exportCoverage(d: ParsedExport): { start: number; end: number } | undefined {
  const ts = allActivityTimestamps(d);
  if (!ts.length) return undefined;
  let min = Infinity, max = -Infinity;
  for (const t of ts) { if (t < min) min = t; if (t > max) max = t; }
  return { start: min, end: max };
}

/**
 * Periods the user can choose from: each calendar year with a meaningful amount of activity,
 * plus "everything in this export". The first entry is the suggested default.
 */
export function availablePeriods(d: ParsedExport): Period[] {
  const ts = allActivityTimestamps(d);
  const cov = exportCoverage(d);
  if (!cov) return [];
  const byYear = new Map<number, { n: number; months: Set<number> }>();
  for (const t of ts) {
    const dt = new Date(t);
    const y = byYear.get(dt.getFullYear()) ?? { n: 0, months: new Set() };
    y.n++; y.months.add(dt.getMonth());
    byYear.set(dt.getFullYear(), y);
  }
  const years = [...byYear.entries()]
    .filter(([, v]) => v.months.size >= 3 && v.n >= 50)
    .map(([y]) => y)
    .sort((a, b) => b - a);
  const all: Period = { id: 'all', label: 'Everything in this export', start: cov.start, end: cov.end + 1 };
  const yearPeriods = years.map<Period>((y) => ({
    id: String(y),
    label: String(y),
    start: new Date(y, 0, 1).getTime(),
    end: new Date(y + 1, 0, 1).getTime(),
  }));
  return yearPeriods.length ? [...yearPeriods, all] : [all];
}

export function daysBetween(start: number, end: number) {
  return Math.max(1, Math.round((end - start) / DAY));
}
