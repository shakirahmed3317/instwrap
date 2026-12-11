import type { Conversation, Message } from '../../types/instagram';
import type { ConversationStat, MessagingStats, Period } from '../../types/wrapped';
import { dayKey, daysBetween, hourOf, inPeriod, monthKey, MONTHS_LONG } from './time';

/** Messages that count as "a message": typed text, shared posts, photos/videos. Not reactions,
 *  unsent placeholders, calls or group-admin events. */
export const isRealMessage = (m: Message) => m.kind === 'text' || m.kind === 'share' || m.kind === 'media';

const SESSION_GAP = 30 * 60 * 1000;

export function messagingStats(
  conversations: Conversation[],
  period: Period,
  coverage: { start: number; end: number },
): MessagingStats | undefined {
  const within = inPeriod(period);
  const stats: ConversationStat[] = [];
  const perDay = new Map<number, number>();
  const perMonth = new Map<string, number>();
  const hours = new Array(24).fill(0);
  let sent = 0, received = 0, textSent = 0, sharesSent = 0, mediaSent = 0;
  let longestSession: MessagingStats['longestSession'];
  let anyAttributed = false;

  for (const c of conversations) {
    const msgs = c.messages.filter((m) => within(m.ts) && isRealMessage(m));
    if (!msgs.length) continue;
    let cs = 0, cr = 0;
    for (const m of msgs) {
      if (m.fromSelf) {
        anyAttributed = true;
        cs++;
        if (m.kind === 'text') textSent++;
        else if (m.kind === 'share') sharesSent++;
        else mediaSent++;
      } else cr++;
      const d = dayKey(m.ts);
      perDay.set(d, (perDay.get(d) ?? 0) + 1);
      const mk = monthKey(m.ts);
      perMonth.set(mk, (perMonth.get(mk) ?? 0) + 1);
      hours[hourOf(m.ts)]++;
    }
    sent += cs; received += cr;
    stats.push({ title: c.title, isGroup: c.isGroup, total: msgs.length, sent: cs, received: cr });

    // Longest session: run of messages with no gap > 30 min, requiring both sides to talk (1:1 only).
    if (!c.isGroup) {
      let runStart = 0;
      for (let i = 1; i <= msgs.length; i++) {
        if (i === msgs.length || msgs[i].ts - msgs[i - 1].ts > SESSION_GAP) {
          const run = msgs.slice(runStart, i);
          const both = run.some((m) => m.fromSelf) && run.some((m) => !m.fromSelf);
          if (both && run.length > (longestSession?.messages ?? 0)) {
            longestSession = {
              title: c.title,
              messages: run.length,
              start: run[0].ts,
              minutes: Math.round((run[run.length - 1].ts - run[0].ts) / 60000),
            };
          }
          runStart = i;
        }
      }
    }
  }
  if (!stats.length) return undefined;
  // If we couldn't tell which sender is you, sent/received would be meaningless.
  if (!anyAttributed) return undefined;

  stats.sort((a, b) => b.total - a.total);
  const busiestDayEntry = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
  const busiestMonthEntry = [...perMonth.entries()].sort((a, b) => b[1] - a[1])[0];
  const [y, mo] = busiestMonthEntry[0].split('-').map(Number);
  const spanStart = Math.max(period.start, coverage.start);
  const spanEnd = Math.min(period.end, coverage.end);
  const daysCovered = daysBetween(spanStart, spanEnd);

  const direct = stats.filter((s) => !s.isGroup && s.sent > 0 && s.received > 0);
  const directTotal = direct.reduce((n, s) => n + s.total, 0);
  const closest = direct[0] ? { ...direct[0], shareOfDirect: direct[0].total / Math.max(directTotal, 1) } : undefined;

  return {
    sent,
    received,
    textSent,
    sharesSent,
    mediaSent,
    activeConversations: stats.length,
    groupConversations: stats.filter((s) => s.isGroup).length,
    longestConversation: stats[0],
    longestSession,
    busiestDay: { date: busiestDayEntry[0], count: busiestDayEntry[1] },
    busiestMonth: { month: `${MONTHS_LONG[mo - 1]} ${y}`, count: busiestMonthEntry[1] },
    peakHour: hours.indexOf(Math.max(...hours)),
    avgPerDay: (sent + received) / daysCovered,
    daysCovered,
    topConversations: stats.slice(0, 5),
    closest,
    mostMessaged: [...stats].filter((s) => !s.isGroup && s.sent > 0).sort((a, b) => b.sent - a.sent)[0],
  };
}

export function sentTexts(conversations: Conversation[], period: Period): string[] {
  const within = inPeriod(period);
  const out: string[] = [];
  for (const c of conversations) for (const m of c.messages) if (m.fromSelf && m.kind === 'text' && m.text && within(m.ts)) out.push(m.text);
  return out;
}
