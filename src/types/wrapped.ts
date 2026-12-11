/** Output of the analytics layer: everything the slides render. Nothing here is estimated. */

export interface Period {
  id: string;
  label: string;
  /** inclusive, ms */
  start: number;
  /** exclusive, ms */
  end: number;
}

export interface Ranked {
  label: string;
  count: number;
}

export interface ConversationStat {
  title: string;
  isGroup: boolean;
  total: number;
  sent: number;
  received: number;
}

export interface AccountStat {
  username: string;
  postLikes: number;
  commentLikes: number;
  comments: number;
  storyLikes: number;
  total: number;
}

export interface Totals {
  messagesSent: number;
  messagesReceived: number;
  postLikes: number;
  commentLikes: number;
  commentsMade: number;
  storyInteractions: number;
  storiesPosted: number;
  /** messagesSent + postLikes + commentLikes + commentsMade + storyInteractions */
  interactions: number;
}

export interface MessagingStats {
  sent: number;
  received: number;
  textSent: number;
  sharesSent: number;
  mediaSent: number;
  activeConversations: number;
  groupConversations: number;
  longestConversation: ConversationStat;
  /** Longest unbroken back-and-forth (no gap over 30 minutes). */
  longestSession?: { title: string; messages: number; start: number; minutes: number };
  busiestDay: { date: number; count: number };
  busiestMonth: { month: string; count: number };
  peakHour: number;
  avgPerDay: number;
  daysCovered: number;
  topConversations: ConversationStat[];
  closest?: ConversationStat & { shareOfDirect: number };
  /** The 1:1 chat where you sent the most messages. */
  mostMessaged?: ConversationStat;
}

export interface HabitStats {
  totalEvents: number;
  hours: number[]; // 24
  weekdays: number[]; // 7, Monday first
  heatmap: number[][]; // [weekday][hour]
  peakHour: number;
  peakWeekday: number;
  dayShare: number; // 06:00–17:59
  nightShare: number; // 18:00–05:59
  lateNightShare: number; // 00:00–04:59
  sources: string[];
}

export interface LanguageStats {
  emojis: Ranked[];
  words: Ranked[];
  messagesAnalyzed: number;
  totalEmojis: number;
}

export interface FollowingStats {
  followingCount?: number;
  followersCount?: number;
  /** Instagram's own follower number from insights, when present. */
  insightsFollowers?: number;
  insightsRange?: string;
  followersListIsPartial: boolean;
  newFollows: number;
  followsByMonth: { label: string; count: number }[];
  recentlyUnfollowed: { username: string; ts: number }[];
  notFollowingBack?: { count: number; sample: string[] };
  ratio?: number;
  closeFriends: number;
  pendingRequests: number;
}

export interface StoryAndSearchStats {
  storiesPosted: number;
  storiesViewed: number;
  viewedWindowDays?: number;
  storyLikes: number;
  pollsAnswered: number;
  quizzesAnswered: number;
  emojiReactions: number;
  questionsAnswered: number;
  topSearchedProfiles: Ranked[];
  recentSearchTerms: string[];
  totalSearches: number;
}

export interface MonthPoint {
  key: string; // 2026-03
  label: string; // Mar
  messages: number;
  likes: number;
  comments: number;
  stories: number;
  total: number;
}

export interface TimelineStats {
  months: MonthPoint[];
  peak: MonthPoint;
  quietest: MonthPoint;
  highlights: string[];
  /** Months only partly covered by the export, e.g. "Dec (to the 8th)". */
  partial: string[];
}

export interface Personality {
  id: string;
  name: string;
  tagline: string;
  reasons: string[];
  /** Index into the gradient palette used for this personality's visuals. */
  hue: number;
}

export interface Availability {
  label: string;
  available: boolean;
  note: string;
}

export interface WrappedData {
  period: Period;
  profile: { username?: string; name?: string };
  coverage: { start: number; end: number };
  totals: Totals;
  personality: Personality;
  messaging?: MessagingStats;
  topAccounts: AccountStat[];
  habits?: HabitStats;
  language?: LanguageStats;
  following?: FollowingStats;
  stories?: StoryAndSearchStats;
  timeline?: TimelineStats;
  availability: Availability[];
}
