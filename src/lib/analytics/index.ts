import type { ParsedExport } from '../../types/instagram';
import type { Availability, Period, Totals, WrappedData } from '../../types/wrapped';
import { habitStats, timelineStats, topAccounts, yourActions } from './activity';
import { languageStats } from './language';
import { isRealMessage, messagingStats, sentTexts } from './messaging';
import { pickPersonality } from './personality';
import { followingStats, storyAndSearchStats } from './social';
import { daysBetween, exportCoverage, inPeriod } from './time';

export { availablePeriods } from './time';

export function buildWrapped(d: ParsedExport, period: Period): WrappedData {
  const within = inPeriod(period);
  const coverage = exportCoverage(d) ?? { start: period.start, end: period.end };
  const days = daysBetween(Math.max(period.start, coverage.start), Math.min(period.end, coverage.end));

  const n = (l: { ts: number }[]) => l.reduce((c, r) => c + (within(r.ts) ? 1 : 0), 0);
  let messagesSent = 0, messagesReceived = 0;
  for (const c of d.conversations)
    for (const m of c.messages)
      if (within(m.ts) && isRealMessage(m)) m.fromSelf ? messagesSent++ : messagesReceived++;
  const s = d.stories;
  const storyInteractions = n(s.liked) + n(s.polls) + n(s.quizzes) + n(s.emojiReactions) + n(s.questions) + n(s.sliders);
  const totals: Totals = {
    messagesSent,
    messagesReceived,
    postLikes: n(d.likedPosts),
    commentLikes: n(d.likedComments),
    commentsMade: n(d.comments),
    storyInteractions,
    storiesPosted: n(s.posted),
    interactions: 0,
  };
  totals.interactions = totals.messagesSent + totals.postLikes + totals.commentLikes + totals.commentsMade + storyInteractions;

  const messaging = messagingStats(d.conversations, period, coverage);
  const { events, sources } = yourActions(d, period);
  const habits = habitStats(events, sources);
  const language = languageStats(sentTexts(d.conversations, period));
  const following = followingStats(d, period);
  const stories = storyAndSearchStats(d, period);
  const timeline = timelineStats(events, period, coverage);
  const personality = pickPersonality({ days, totals, messaging, habits, following });

  const availability: Availability[] = [
    { label: 'Messages', available: !!messaging, note: messaging ? `${d.conversations.length} conversations` : d.conversations.length ? 'Couldn’t tell which messages are yours' : 'No message folders in this export' },
    { label: 'Followers list', available: !!following && !following.followersListIsPartial, note: following?.followersListIsPartial ? 'Incomplete in this export, so “not following back” is skipped' : following ? 'Complete' : 'Not in this export' },
    { label: 'Likes', available: totals.postLikes + totals.commentLikes > 0, note: totals.postLikes + totals.commentLikes > 0 ? 'Posts and comments you liked' : 'Not in this export' },
    { label: 'Comments', available: totals.commentsMade > 0, note: totals.commentsMade > 0 ? 'Comments you wrote' : 'None found' },
    { label: 'Stories viewed', available: (stories?.storiesViewed ?? 0) > 0, note: stories?.viewedWindowDays ? `Instagram only includes about the last ${stories.viewedWindowDays} days` : 'Not in this export' },
    { label: 'Time spent in the app', available: false, note: 'Instagram doesn’t include screen time in exports' },
    { label: 'Who viewed your profile or stories', available: false, note: 'Not included in Instagram exports' },
  ];

  return {
    period,
    profile: { username: d.profile.username, name: d.profile.name },
    coverage,
    totals,
    personality,
    messaging,
    topAccounts: topAccounts(d, period, d.profile.username),
    habits,
    language: language && (language.emojis.length || language.words.length) ? language : undefined,
    following,
    stories,
    timeline,
    availability,
  };
}
