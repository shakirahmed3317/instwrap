/**
 * Developer tool, not part of the app: parses a real export from disk and prints a summary.
 *   IG_EXPORT=/path/to/export.zip npx vitest run scripts/inspect-export.test.ts
 * Skipped when IG_EXPORT is not set. Prints aggregate counts only.
 */
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { runImport } from '../src/lib/parser/importer';
import { buildWrapped, availablePeriods } from '../src/lib/analytics';

const path = process.env.IG_EXPORT;
test.skipIf(!path)('inspect real export', async () => {
  const file = new File([readFileSync(path!)], 'export.zip', { type: 'application/zip' });
  const t0 = Date.now();
  let data: any;
  await runImport([file], (m) => { if (m.type === 'done') data = m.data; if (m.type === 'error') throw new Error(m.message); });
  console.log('parse ms', Date.now() - t0);
  const kinds: Record<string, number> = {};
  for (const c of data.conversations) for (const m of c.messages) kinds[m.kind + (m.fromSelf ? ':me' : ':them')] = (kinds[m.kind + (m.fromSelf ? ':me' : ':them')] ?? 0) + 1;
  console.log(JSON.stringify({
    self: data.selfName, profile: !!data.profile.username, convos: data.conversations.length,
    groups: data.conversations.filter((c: any) => c.isGroup).length, kinds,
    followers: data.connections.followers.length, following: data.connections.following.length,
    unfollowed: data.connections.recentlyUnfollowed.length, likedPosts: data.likedPosts.length,
    likedPostsWithOwner: data.likedPosts.filter((r: any) => r.username).length,
    likedComments: data.likedComments.length, comments: data.comments.length,
    stories: Object.fromEntries(Object.entries(data.stories).map(([k, v]: any) => [k, v.length])),
    profileSearches: data.profileSearches.length, keyword: data.keywordSearches.length,
    insights: data.insights, saved: data.saved.length, reposts: data.reposts.length, meta: { ...data.meta, recognizedFiles: data.meta.recognizedFiles.length },
  }, null, 1));
  if (process.env.WRAPPED) {
    const periods = availablePeriods(data);
    console.log('periods', periods.map((p) => p.label));
    const w = buildWrapped(data, periods[0]);
    console.log(JSON.stringify(w, (k, v) => (k === 'heatmap' ? '[…]' : v), 1).slice(0, 12000));
  }
}, 120000);
