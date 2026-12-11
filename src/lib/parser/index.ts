import type {
  ActivityRecord,
  CategoryId,
  ParsedExport,
  ParseProgress,
  InsightsData,
} from '../../types/instagram';
import { parseInstagramJson, isObject, str, toMs } from './text';
import { dedupe, flatten, toActivities, unwrapRecords } from './records';
import { buildConversation, detectSelfName, readThreadFile, threadKeyFromPath } from './messages';

export interface SourceEntry {
  /** Path inside the export, forward slashes. */
  path: string;
  read(): Promise<string>;
}

type Acc = ParsedExport & { rawThreads: Map<string, { folder: string; files: NonNullable<ReturnType<typeof readThreadFile>>[] }> };

interface Rule {
  category: CategoryId;
  test: (p: string, base: string) => boolean;
  handle: (json: unknown, acc: Acc, path: string) => void;
}

const push = (target: ActivityRecord[], items: ActivityRecord[]) => {
  for (const i of items) target.push(i);
};

const num = (v?: string) => {
  if (!v) return undefined;
  const m = v.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : undefined;
};

/** The ordered list of files we know how to read. Matching is on the path tail, so a wrapping
 *  top-level folder (e.g. "instagram-name-2026-12-08/") or older layouts still work. */
const RULES: Rule[] = [
  // ---------- connections ----------
  {
    category: 'connections',
    test: (p, b) => /^followers(_\d+)?\.json$/.test(b) && !p.includes('/threads/'),
    handle: (j, a) => {
      a.connections.hasFollowersFile = true;
      push(a.connections.followers, toActivities(j, ['relationships_followers']));
    },
  },
  {
    category: 'connections',
    test: (p, b) => /^following(_\d+)?\.json$/.test(b) && !p.includes('/threads/') && !p.includes('hashtag'),
    handle: (j, a) => {
      a.connections.hasFollowingFile = true;
      push(a.connections.following, toActivities(j, ['relationships_following']));
    },
  },
  {
    category: 'connections',
    test: (_p, b) => /^recently_unfollowed_(profiles|accounts)\.json$/.test(b),
    handle: (j, a) => push(a.connections.recentlyUnfollowed, toActivities(j, ['relationships_unfollowed_users'])),
  },
  {
    category: 'connections',
    test: (_p, b) => b === 'close_friends.json',
    handle: (j, a) => push(a.connections.closeFriends, toActivities(j, ['relationships_close_friends'])),
  },
  {
    category: 'connections',
    test: (_p, b) => b === 'pending_follow_requests.json',
    handle: (j, a) => push(a.connections.pendingRequests, toActivities(j, ['relationships_follow_requests_sent'])),
  },
  {
    category: 'connections',
    test: (_p, b) => /^blocked_(profiles|accounts)\.json$/.test(b),
    handle: (j, a) => push(a.connections.blocked, toActivities(j, ['relationships_blocked_users'])),
  },
  // ---------- likes ----------
  {
    category: 'likes',
    test: (_p, b) => b === 'liked_posts.json',
    handle: (j, a) => push(a.likedPosts, toActivities(j, ['likes_media_likes'], ['caption'])),
  },
  {
    category: 'likes',
    test: (_p, b) => b === 'liked_comments.json',
    handle: (j, a) => push(a.likedComments, toActivities(j, ['likes_comment_likes'])),
  },
  // ---------- comments ----------
  {
    category: 'comments',
    test: (_p, b) => /^(post_comments(_\d+)?|reels_comments|comments)\.json$/.test(b),
    handle: (j, a) => push(a.comments, toActivities(j, ['comments_media_comments', 'comments_reels_comments'], ['comment'])),
  },
  // ---------- stories ----------
  {
    category: 'stories',
    test: (p, b) => b === 'stories.json' && !p.includes('insights'),
    handle: (j, a) => {
      for (const r of unwrapRecords(j, ['ig_stories'])) {
        if (!isObject(r)) continue;
        const ts = toMs(r.creation_timestamp) ?? toMs(r.timestamp);
        if (ts) a.stories.posted.push({ ts, text: str(r.title) });
      }
    },
  },
  { category: 'stories', test: (_p, b) => b === 'stories_viewed.json', handle: (j, a) => push(a.stories.viewed, toActivities(j)) },
  { category: 'stories', test: (_p, b) => b === 'story_likes.json', handle: (j, a) => push(a.stories.liked, toActivities(j, ['story_activities_story_likes'])) },
  { category: 'stories', test: (_p, b) => b === 'polls.json', handle: (j, a) => push(a.stories.polls, toActivities(j, ['story_activities_polls'])) },
  { category: 'stories', test: (_p, b) => b === 'quizzes.json', handle: (j, a) => push(a.stories.quizzes, toActivities(j, ['story_activities_quizzes'])) },
  {
    category: 'stories',
    test: (_p, b) => /^(story_reaction_sticker_reactions|emoji_story_reactions)\.json$/.test(b),
    handle: (j, a) => push(a.stories.emojiReactions, toActivities(j, ['story_activities_emoji_sticker_reactions', 'story_activities_emoji_quick_reactions'], ['emoji'])),
  },
  { category: 'stories', test: (_p, b) => /^questions\.json$/.test(b), handle: (j, a) => push(a.stories.questions, toActivities(j)) },
  { category: 'stories', test: (_p, b) => /^emoji_sliders\.json$/.test(b), handle: (j, a) => push(a.stories.sliders, toActivities(j)) },
  // ---------- searches ----------
  {
    category: 'searches',
    test: (_p, b) => /^(profile_searches|account_searches)\.json$/.test(b),
    handle: (j, a) => push(a.profileSearches, toActivities(j, ['searches_user'])),
  },
  {
    category: 'searches',
    test: (_p, b) => b === 'word_or_phrase_searches.json',
    handle: (j, a) =>
      push(
        a.keywordSearches,
        toActivities(j, ['searches_keyword'], ['search', 'search query']).map((r) => ({ ...r, username: undefined })),
      ),
  },
  {
    category: 'searches',
    test: (_p, b) => b === 'recent_searches.json',
    handle: (j, a) =>
      push(
        a.keywordSearches,
        toActivities(j, [], ['search query', 'search']).filter((r) => r.text).map((r) => ({ ...r, username: undefined })),
      ),
  },
  // ---------- other activity ----------
  {
    category: 'other',
    test: (p, b) => /^posts_\d+\.json$/.test(b) && !p.includes('insights'),
    handle: (j, a) => {
      for (const r of unwrapRecords(j)) {
        if (!isObject(r)) continue;
        const media = Array.isArray(r.media) ? r.media.filter(isObject) : [];
        const ts = toMs(r.creation_timestamp) ?? toMs(media[0]?.creation_timestamp);
        if (ts) a.posts.push({ ts, text: str(r.title) ?? str(media[0]?.title) });
      }
    },
  },
  { category: 'other', test: (_p, b) => b === 'saved_posts.json', handle: (j, a) => push(a.saved, toActivities(j, ['saved_saved_media'])) },
  { category: 'other', test: (_p, b) => b === 'reposts.json', handle: (j, a) => push(a.reposts, toActivities(j)) },
  {
    category: 'other',
    test: (p, b) => b === 'personal_information.json' && !p.includes('/threads/'),
    handle: (j, a) => {
      const recs = unwrapRecords(j, ['profile_user']);
      const f = recs.length ? flatten(recs[0]) : undefined;
      if (f) {
        a.profile.username = f.fields.username ?? a.profile.username;
        a.profile.name = f.fields.name ?? a.profile.name;
      }
    },
  },
  {
    category: 'other',
    test: (p) => p.includes('past_instagram_insights/') && /(audience_insights|profiles_reached|content_interactions)\.json$/.test(p),
    handle: (j, a) => {
      const recs = unwrapRecords(j);
      if (!recs.length) return;
      const f = flatten(recs[0]).fields;
      const ins: InsightsData = a.insights;
      ins.dateRange ??= f['date range'];
      ins.followers ??= num(f.followers);
      ins.follows ??= num(f.follows);
      ins.unfollows ??= num(f.unfollows);
      ins.accountsReached ??= num(f['accounts reached']);
      ins.impressions ??= num(f.impressions);
      ins.profileVisits ??= num(f['profile visits']);
      ins.contentInteractions ??= num(f['content interactions']);
    },
  },
];

function emptyExport(source: 'zip' | 'files'): Acc {
  return {
    profile: {},
    conversations: [],
    connections: {
      followers: [], following: [], recentlyUnfollowed: [], closeFriends: [], pendingRequests: [], blocked: [],
      hasFollowersFile: false, hasFollowingFile: false,
    },
    likedPosts: [], likedComments: [], comments: [], posts: [], saved: [], reposts: [],
    stories: { posted: [], viewed: [], liked: [], polls: [], quizzes: [], emojiReactions: [], questions: [], sliders: [] },
    profileSearches: [], keywordSearches: [],
    insights: {},
    meta: { totalFiles: 0, jsonFiles: 0, recognizedFiles: [], unreadableFiles: [], looksLikeHtmlExport: false, source },
    rawThreads: new Map(),
  };
}

export function normalizePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\/+/, '');
}

/** Strip a leading wrapper folder so rules see "your_instagram_activity/…" consistently. */
function relevantTail(p: string): string {
  const lower = normalizePath(p).toLowerCase();
  const anchors = ['your_instagram_activity/', 'connections/', 'logged_information/', 'personal_information/', 'messages/', 'followers_and_following/', 'likes/', 'comments/', 'content/', 'media/'];
  let best = lower.length;
  for (const a of anchors) {
    const i = lower.indexOf(a);
    if (i >= 0 && (i === 0 || lower[i - 1] === '/') && i < best) best = i;
  }
  return best < lower.length ? lower.slice(best) : lower;
}

export function categorize(path: string): { rule?: Rule; isMessage: boolean } {
  const p = relevantTail(path);
  if (threadKeyFromPath(p)) return { isMessage: true };
  const base = p.split('/').pop() ?? p;
  return { rule: RULES.find((r) => r.test(p, base)), isMessage: false };
}

const yieldToLoop = () => new Promise<void>((r) => setTimeout(r, 0));

export async function parseExport(
  entries: SourceEntry[],
  options: { source: 'zip' | 'files'; allFileNames?: string[]; onProgress?: (p: ParseProgress) => void },
): Promise<ParsedExport> {
  const acc = emptyExport(options.source);
  const allNames = options.allFileNames ?? entries.map((e) => e.path);
  acc.meta.totalFiles = allNames.length;
  const jsonEntries = entries.filter((e) => e.path.toLowerCase().endsWith('.json'));
  acc.meta.jsonFiles = jsonEntries.length;
  const htmlCount = allNames.filter((n) => n.toLowerCase().endsWith('.html')).length;
  acc.meta.looksLikeHtmlExport = htmlCount > 5 && jsonEntries.length < 3;

  // Plan work per category so progress can be reported per category.
  type Job = { entry: SourceEntry; rule?: Rule; isMessage: boolean; category: CategoryId };
  const jobs: Job[] = [];
  for (const entry of jsonEntries) {
    const { rule, isMessage } = categorize(entry.path);
    if (!rule && !isMessage) continue;
    jobs.push({ entry, rule, isMessage, category: isMessage ? 'messages' : rule!.category });
  }
  const totals: Partial<Record<CategoryId, number>> = {};
  for (const j of jobs) totals[j.category] = (totals[j.category] ?? 0) + 1;
  const done: Partial<Record<CategoryId, number>> = {};
  const counts = (): ParseProgress['categories'] => {
    const c: ParseProgress['categories'] = {};
    for (const id of Object.keys(totals) as CategoryId[]) {
      c[id] = { progress: (done[id] ?? 0) / (totals[id] || 1), count: countFor(acc, id) };
    }
    return c;
  };

  // Profile first, so we know your display name before building conversations.
  const rank = (j: Job) => (j.rule?.category === 'other' ? 0 : 1);
  jobs.sort((a, b) => rank(a) - rank(b));

  let i = 0;
  for (const job of jobs) {
    try {
      const json = parseInstagramJson(await job.entry.read());
      if (job.isMessage) {
        const key = threadKeyFromPath(relevantTail(job.entry.path))!;
        const file = readThreadFile(json);
        if (file) {
          const id = `${key.folder}/${key.thread}`;
          const t = acc.rawThreads.get(id) ?? { folder: key.folder, files: [] };
          t.files.push(file);
          acc.rawThreads.set(id, t);
        }
      } else {
        job.rule!.handle(json, acc, job.entry.path);
      }
      acc.meta.recognizedFiles.push(job.entry.path);
    } catch {
      acc.meta.unreadableFiles.push(job.entry.path);
    }
    done[job.category] = (done[job.category] ?? 0) + 1;
    i++;
    if (i % 4 === 0 || i === jobs.length) {
      options.onProgress?.({ stage: 'parsing', progress: i / Math.max(jobs.length, 1), categories: counts() });
      await yieldToLoop();
    }
  }

  // Assemble conversations once all thread files are in.
  const threadFiles = [...acc.rawThreads.values()].map((t) => t.files);
  acc.selfName = detectSelfName(threadFiles, acc.profile.name);
  for (const [id, t] of acc.rawThreads) {
    const convo = buildConversation(id, t.folder, t.files, acc.selfName);
    if (convo.messages.length) acc.conversations.push(convo);
  }

  // Final tidy-up: dedupe lists that may have been fed by more than one file.
  acc.connections.followers = dedupeBy(acc.connections.followers, (r) => r.username);
  acc.connections.following = dedupeBy(acc.connections.following, (r) => r.username);
  acc.keywordSearches = dedupe(acc.keywordSearches);
  acc.comments = dedupe(acc.comments);

  options.onProgress?.({ stage: 'done', progress: 1, categories: counts() });
  const { rawThreads: _drop, ...result } = acc;
  void _drop;
  return result;
}

function dedupeBy(list: ActivityRecord[], key: (r: ActivityRecord) => string | undefined): ActivityRecord[] {
  const seen = new Set<string>();
  return list.filter((r) => {
    const k = key(r)?.toLowerCase();
    if (!k) return true;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function countFor(p: ParsedExport | Acc, id: CategoryId): number {
  switch (id) {
    case 'messages':
      return 'rawThreads' in p && p.conversations.length === 0
        ? [...(p as Acc).rawThreads.values()].reduce((n, t) => n + t.files.reduce((m, f) => m + f.messages.length, 0), 0)
        : p.conversations.reduce((n, c) => n + c.messages.length, 0);
    case 'connections':
      return p.connections.followers.length + p.connections.following.length + p.connections.recentlyUnfollowed.length;
    case 'likes':
      return p.likedPosts.length + p.likedComments.length;
    case 'comments':
      return p.comments.length;
    case 'stories': {
      const s = p.stories;
      return s.posted.length + s.viewed.length + s.liked.length + s.polls.length + s.quizzes.length + s.emojiReactions.length + s.questions.length + s.sliders.length;
    }
    case 'searches':
      return p.profileSearches.length + p.keywordSearches.length;
    case 'other':
      return p.posts.length + p.saved.length + p.reposts.length;
  }
}
