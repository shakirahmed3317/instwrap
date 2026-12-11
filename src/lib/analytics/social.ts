import type { ParsedExport } from '../../types/instagram';
import type { FollowingStats, Period, StoryAndSearchStats } from '../../types/wrapped';
import { topN } from './language';
import { inPeriod, monthKey, MONTHS, DAY } from './time';

export function followingStats(d: ParsedExport, period: Period): FollowingStats | undefined {
  const c = d.connections;
  if (!c.hasFollowersFile && !c.hasFollowingFile && !c.recentlyUnfollowed.length) return undefined;
  const within = inPeriod(period);
  const newFollowsList = c.following.filter((r) => within(r.ts));

  // Follows per month in the period.
  const byMonth = new Map<string, number>();
  for (const r of newFollowsList) byMonth.set(monthKey(r.ts), (byMonth.get(monthKey(r.ts)) ?? 0) + 1);
  const followsByMonth = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, count]) => ({ label: MONTHS[Number(k.slice(5)) - 1], count }));

  const followersCount = c.hasFollowersFile ? c.followers.length : undefined;
  const followingCount = c.hasFollowingFile ? c.following.length : undefined;
  const insightsFollowers = d.insights.followers;
  // The followers list is only trustworthy if it roughly matches Instagram's own follower count.
  // Exports made with a limited date range only include followers gained in that range.
  const followersListIsPartial =
    !c.hasFollowersFile || (insightsFollowers !== undefined && c.followers.length < insightsFollowers * 0.9);

  let notFollowingBack: FollowingStats['notFollowingBack'];
  if (c.hasFollowersFile && c.hasFollowingFile && !followersListIsPartial) {
    const followers = new Set(c.followers.map((f) => f.username?.toLowerCase()).filter(Boolean));
    const list = c.following.filter((f) => f.username && !followers.has(f.username.toLowerCase()));
    notFollowingBack = { count: list.length, sample: list.slice(0, 6).map((f) => f.username!) };
  }

  const bestFollowers = followersListIsPartial ? insightsFollowers : followersCount;
  return {
    followingCount,
    followersCount,
    insightsFollowers,
    insightsRange: d.insights.dateRange,
    followersListIsPartial,
    newFollows: newFollowsList.length,
    followsByMonth,
    recentlyUnfollowed: c.recentlyUnfollowed
      .filter((r) => r.username)
      .sort((a, b) => b.ts - a.ts)
      .map((r) => ({ username: r.username!, ts: r.ts })),
    notFollowingBack,
    ratio: followingCount !== undefined && bestFollowers ? followingCount / bestFollowers : undefined,
    closeFriends: c.closeFriends.length,
    pendingRequests: c.pendingRequests.length,
  };
}

export function storyAndSearchStats(d: ParsedExport, period: Period): StoryAndSearchStats | undefined {
  const within = inPeriod(period);
  const s = d.stories;
  const n = (l: { ts: number }[]) => l.filter((r) => within(r.ts)).length;
  const viewed = s.viewed.filter((r) => within(r.ts));
  let viewedWindowDays: number | undefined;
  if (viewed.length) {
    let min = Infinity, max = -Infinity;
    for (const r of viewed) { min = Math.min(min, r.ts); max = Math.max(max, r.ts); }
    viewedWindowDays = Math.max(1, Math.round((max - min) / DAY));
  }
  const profileSearches = d.profileSearches.filter((r) => within(r.ts));
  const keyword = d.keywordSearches.filter((r) => within(r.ts) && r.text).sort((a, b) => b.ts - a.ts);
  const searchCounts = new Map<string, number>();
  for (const r of profileSearches) if (r.username) searchCounts.set(r.username, (searchCounts.get(r.username) ?? 0) + 1);

  const out: StoryAndSearchStats = {
    storiesPosted: n(s.posted),
    storiesViewed: viewed.length,
    viewedWindowDays,
    storyLikes: n(s.liked),
    pollsAnswered: n(s.polls),
    quizzesAnswered: n(s.quizzes),
    emojiReactions: n(s.emojiReactions),
    questionsAnswered: n(s.questions) + n(s.sliders),
    topSearchedProfiles: topN(searchCounts, 5),
    recentSearchTerms: [...new Set(keyword.map((r) => r.text!))].slice(0, 5),
    totalSearches: profileSearches.length + keyword.length,
  };
  const any = out.storiesPosted + out.storiesViewed + out.storyLikes + out.pollsAnswered + out.quizzesAnswered + out.emojiReactions + out.totalSearches;
  return any > 0 ? out : undefined;
}
