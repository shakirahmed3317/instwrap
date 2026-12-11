import { describe, expect, it } from 'vitest';
import { runImport } from '../lib/parser/importer';
import { classifyMessage } from '../lib/parser/messages';
import { fixMojibake, toMs, usernameFromHref } from '../lib/parser/text';
import { buildWrapped, availablePeriods } from '../lib/analytics';
import { extractEmojis, extractWords } from '../lib/analytics/language';
import type { ParsedExport } from '../types/instagram';
import { mojibake, syntheticZip } from './syntheticExport';

async function parse(opts?: Parameters<typeof syntheticZip>[0]): Promise<ParsedExport> {
  let out: ParsedExport | undefined;
  await runImport([await syntheticZip(opts)], (m) => {
    if (m.type === 'done') out = m.data;
    if (m.type === 'error') throw new Error(m.message);
  });
  return out!;
}

describe('text helpers', () => {
  it('repairs Instagram mojibake and leaves real Unicode alone', () => {
    expect(fixMojibake(mojibake('café 😭 ❤️'))).toBe('café 😭 ❤️');
    expect(fixMojibake('already 😭')).toBe('already 😭');
    expect(fixMojibake('plain ascii')).toBe('plain ascii');
  });
  it('normalizes seconds and milliseconds', () => {
    expect(toMs(1767225600)).toBe(1767225600000);
    expect(toMs(1767225600000)).toBe(1767225600000);
    expect(toMs(0)).toBeUndefined();
  });
  it('extracts usernames from profile URLs only', () => {
    expect(usernameFromHref('https://www.instagram.com/_u/some.one')).toBe('some.one');
    expect(usernameFromHref('https://www.instagram.com/reel/ABC/')).toBeUndefined();
  });
});

describe('message classification', () => {
  it.each([
    [{ content: 'hello there' }, 'text'],
    [{ content: 'Liked a message' }, 'reaction'],
    [{ content: 'someone liked a message' }, 'reaction'],
    [{ content: 'Reacted 👍 to your message ' }, 'reaction'],
    [{ content: 'Ava sent an attachment.', share: {} }, 'share'],
    [{ content: 'You sent an attachment.' }, 'media'],
    [{ photos: [{}] }, 'media'],
    [{ content: 'You unsent a message.' }, 'unsent'],
    [{ content: 'Ben named the group Crew.' }, 'system'],
    [{}, 'system'],
  ])('%j → %s', (raw, kind) => {
    expect(classifyMessage(raw as Record<string, unknown>).kind).toBe(kind);
  });
});

describe('language', () => {
  it('counts emoji graphemes and folds skin tones', () => {
    expect(extractEmojis('hi 👍🏽👍 😭😭 🇧🇩')).toEqual(['👍', '👍', '😭', '😭', '🇧🇩']);
  });
  it('drops stop words, links and mentions', () => {
    expect(extractWords('The pizza is just great https://x.com @friend pizza')).toEqual(['pizza', 'great', 'pizza']);
  });
});

describe('parsing a synthetic export ZIP', () => {
  it('finds every category through a wrapper folder', async () => {
    const d = await parse();
    expect(d.profile).toEqual({ username: 'synth.user', name: 'Sam Synth' });
    expect(d.selfName).toBe('Sam Synth');
    expect(d.connections.followers.map((f) => f.username)).toEqual(['ava_synth', 'ben_synth', 'cleo_synth', 'dev_synth']);
    expect(d.connections.following).toHaveLength(4);
    expect(d.connections.closeFriends[0].username).toBe('ava_synth');
    expect(d.connections.recentlyUnfollowed[0].username).toBe('gus_synth');
    expect(d.likedPosts).toHaveLength(3); // duplicate removed
    expect(d.likedPosts[0].username).toBe('creator_synth');
    expect(d.likedComments[0].username).toBe('creator_synth');
    expect(d.comments[0]).toMatchObject({ username: 'creator_synth', text: 'so good 🔥' });
    expect(d.stories.posted).toHaveLength(1);
    expect(d.stories.viewed).toHaveLength(1);
    expect(d.stories.polls[0].username).toBe('poller_synth');
    expect(d.profileSearches[0].username).toBe('searched_synth');
    expect(d.keywordSearches[0].text).toBe('synthetic search');
    expect(d.insights.followers).toBe(4);
    expect(d.meta.unreadableFiles).toEqual([]);
  });

  it('merges multi-file threads, dedupes, and separates real messages from noise', async () => {
    const d = await parse();
    const ava = d.conversations.find((c) => c.title === 'Ava')!;
    const crew = d.conversations.find((c) => c.title === 'The Crew')!;
    expect(ava.isGroup).toBe(false);
    expect(crew.isGroup).toBe(true);
    expect(ava.messages).toHaveLength(7); // 6 + 2 − 1 duplicate
    expect(ava.messages.map((m) => m.kind)).toEqual(['text', 'text', 'share', 'reaction', 'media', 'unsent', 'text']);
    expect(ava.messages[0].text).toBe('heyy 😭😭 see you at the café');
    expect(crew.messages[0].kind).toBe('system');
  });

  it('builds honest analytics', async () => {
    const d = await parse();
    const [period] = availablePeriods(d).filter((p) => p.id === 'all');
    const w = buildWrapped(d, period);
    // Sent: Ava → 1 typed (Jan) + 1 photo + 1 typed (Feb); Crew → 1 typed. Reactions/unsent excluded.
    expect(w.messaging?.sent).toBe(4);
    expect(w.messaging?.received).toBe(3);
    expect(w.messaging?.textSent).toBe(3);
    expect(w.totals.postLikes).toBe(3);
    expect(w.language?.emojis[0]).toEqual({ label: '😭', count: 2 });
    expect(w.language?.words[0]).toEqual({ label: 'pizza', count: 4 });
    expect(w.topAccounts[0].username).toBe('creator_synth');
    // Complete followers list: following minus followers = eli, fay.
    expect(w.following?.followersListIsPartial).toBe(false);
    expect(w.following?.notFollowingBack).toEqual({ count: 2, sample: ['eli_synth', 'fay_synth'] });
    // Viewing a story isn't counted as an interaction.
    expect(w.totals.interactions).toBe(w.totals.messagesSent + w.totals.postLikes + w.totals.commentLikes + w.totals.commentsMade + w.totals.storyInteractions);
  });

  it('refuses to compute "not following back" from a partial followers list', async () => {
    const d = await parse({ partialFollowers: true });
    const w = buildWrapped(d, availablePeriods(d).at(-1)!);
    expect(w.following?.followersListIsPartial).toBe(true);
    expect(w.following?.notFollowingBack).toBeUndefined();
  });
});
