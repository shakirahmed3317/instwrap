import type { FollowingStats, HabitStats, MessagingStats, Personality, Totals } from '../../types/wrapped';
import { fmt, hourLabel, pct } from '../format';

export interface PersonalityInput {
  days: number;
  totals: Totals;
  messaging?: MessagingStats;
  habits?: HabitStats;
  following?: FollowingStats;
}

interface Candidate {
  id: string;
  name: string;
  tagline: string;
  hue: number;
  /** 0 = doesn't apply; higher = stronger match. Each is normalized so ~1 means "clearly this". */
  score: number;
  reasons: string[];
}

/**
 * Deterministic, explainable: every archetype is a rule over real numbers, and the reasons
 * shown are the same numbers that triggered it.
 */
export function pickPersonality(i: PersonalityInput): Personality {
  const { totals: t, messaging: m, habits: h, following: f, days } = i;
  const likes = t.postLikes + t.commentLikes;
  const likesPerDay = likes / days;
  const created = t.messagesSent + t.commentsMade + t.storiesPosted;
  const actionsPerDay = t.interactions / days;
  const sentPerDay = t.messagesSent / days;
  const active1to1 = m ? m.topConversations.filter((c) => !c.isGroup).length : 0;

  const c: Candidate[] = [];

  if (h) {
    c.push({
      id: 'night-owl', name: 'The Night Owl', hue: 2,
      tagline: 'Your feed comes alive after dark.',
      score: h.nightShare >= 0.55 ? (h.nightShare - 0.45) * 4 + (h.lateNightShare > 0.15 ? 0.4 : 0) : 0,
      reasons: [
        `${pct(h.nightShare)} of everything you did happened between 6 pm and 6 am`,
        h.lateNightShare > 0.08 ? `${pct(h.lateNightShare)} landed between midnight and 5 am` : `Your busiest hour was ${hourLabel(h.peakHour)}`,
      ],
    });
    const morning = h.hours.slice(5, 10).reduce((a, b) => a + b, 0) / h.totalEvents;
    c.push({
      id: 'early-bird', name: 'The Early Bird', hue: 1,
      tagline: 'Up before the algorithm.',
      score: morning >= 0.28 ? (morning - 0.2) * 5 : 0,
      reasons: [`${pct(morning)} of your activity happened between 5 and 10 am`, `Your busiest hour was ${hourLabel(h.peakHour)}`],
    });
  }

  if (likes > 0) {
    c.push({
      id: 'double-tapper', name: 'The Double-Tapper', hue: 0,
      tagline: 'Generous with the hearts. Extremely generous.',
      score: likesPerDay >= 25 ? Math.min(2.2, likesPerDay / 60) + (created / likes < 0.1 ? 0.3 : 0) : 0,
      reasons: [
        `You liked about ${fmt(Math.round(likesPerDay))} posts and comments a day`,
        `That's ${fmt(likes)} likes in total`,
        created > 0 ? `For every message, comment or story you made, you gave ${fmt(Math.round(likes / created))} likes` : `You rarely posted, commented or messaged`,
      ],
    });
  }

  if (m) {
    c.push({
      id: 'social-butterfly', name: 'The Social Butterfly', hue: 3,
      tagline: 'Your DMs are a busy place.',
      score: sentPerDay >= 4 && active1to1 >= 4 ? Math.min(2, sentPerDay / 10) + m.activeConversations / 40 : 0,
      reasons: [
        `You sent ${fmt(t.messagesSent)} messages, about ${fmt(Math.round(sentPerDay))} a day`,
        `You talked in ${fmt(m.activeConversations)} conversations`,
      ],
    });
  }

  if (f && f.newFollows > 0) {
    c.push({
      id: 'networker', name: 'The Networker', hue: 4,
      tagline: 'Always adding to the circle.',
      score: f.newFollows >= 60 ? Math.min(2, f.newFollows / 120) : 0,
      reasons: [`You followed ${fmt(f.newFollows)} new accounts`, f.followingCount ? `You now follow ${fmt(f.followingCount)} accounts` : ''].filter(Boolean),
    });
  }

  if (t.commentsMade > 0) {
    const perWeek = (t.commentsMade / days) * 7;
    c.push({
      id: 'commentator', name: 'The Commentator', hue: 1,
      tagline: 'You always have something to say.',
      score: perWeek >= 5 ? Math.min(2, perWeek / 10) : 0,
      reasons: [`You left ${fmt(t.commentsMade)} comments, about ${fmt(Math.round(perWeek))} a week`],
    });
  }

  if (t.storiesPosted > 0) {
    const perMonth = (t.storiesPosted / days) * 30;
    c.push({
      id: 'storyteller', name: 'The Storyteller', hue: 2,
      tagline: 'Your life, in 24-hour chapters.',
      score: perMonth >= 8 ? Math.min(2, perMonth / 15) : 0,
      reasons: [`You posted ${fmt(t.storiesPosted)} stories, about ${fmt(Math.round(perMonth))} a month`],
    });
  }

  c.push({
    id: 'ghost', name: 'The Ghost', hue: 4,
    tagline: 'Here, quietly. Barely a trace.',
    score: actionsPerDay < 2 ? 1.2 - actionsPerDay / 2 : 0,
    reasons: [`You averaged ${actionsPerDay < 1 ? 'less than one action' : `${fmt(Math.round(actionsPerDay))} actions`} a day`],
  });

  c.push({
    id: 'lurker', name: 'The Lurker', hue: 3,
    tagline: 'You see everything. You say very little.',
    score: actionsPerDay >= 2 && likesPerDay < 25 && created / Math.max(t.interactions, 1) < 0.15 ? 0.8 : 0,
    reasons: [`Only ${pct(created / Math.max(t.interactions, 1))} of your activity was messages, comments or stories`],
  });

  const best = c.filter((x) => x.score > 0).sort((a, b) => b.score - a.score)[0];
  if (best) return { id: best.id, name: best.name, tagline: best.tagline, reasons: best.reasons.slice(0, 3), hue: best.hue };
  return {
    id: 'regular', name: 'The Regular', hue: 0,
    tagline: 'Steady, balanced, always around.',
    reasons: [`You averaged ${fmt(Math.round(actionsPerDay))} actions a day`, h ? `Your busiest hour was ${hourLabel(h.peakHour)}` : ''].filter(Boolean),
  };
}
