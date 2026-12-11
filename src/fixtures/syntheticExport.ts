/**
 * ⚠️ SYNTHETIC FIXTURE: invented data for tests only. Never used by the running app.
 *
 * Mirrors the real structures seen in Instagram's 2025–2026 JSON exports: label_values records,
 * string_list_data / string_map_data records, single records serialized as objects, per-thread
 * message folders, group chats, and Instagram's Latin-1 "mojibake" text encoding.
 * All names and content are made up.
 */
import JSZip from 'jszip';

/** Encode text the way Instagram does: UTF-8 bytes written as Latin-1 code points. */
export function mojibake(s: string): string {
  return Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join('');
}

const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000);
const ms = (iso: string) => Date.parse(iso);

const owner = (username: string, name = username) => ({
  dict: [{ dict: [{ label: 'URL', value: '' }, { label: 'Name', value: name }, { label: 'Username', value: username }], title: '' }],
  title: '',
});
const likedPost = (iso: string, user: string) => ({
  timestamp: sec(iso),
  media: [],
  label_values: [
    { label: 'URL', value: 'https://www.instagram.com/reel/SYNTH/', href: 'https://www.instagram.com/reel/SYNTH/' },
    { label: 'Caption', value: mojibake('Synthetic caption — café ✨') },
    { label: 'Title', value: '' },
    { dict: [{ dict: [{ label: 'Name', value: 'synthtag' }], title: '' }], title: '' },
    owner(user),
    { dict: [], title: '' },
  ],
});
const profileRecord = (iso: string, username: string) => ({
  timestamp: sec(iso),
  media: [],
  label_values: [{ label: 'URL', value: '' }, { label: 'Name', value: username.toUpperCase() }, { label: 'Username', value: username }],
});

export interface SyntheticOptions {
  /** If true, followers_1.json lists fewer people than insights claims (date-limited export). */
  partialFollowers?: boolean;
}

export function syntheticFiles({ partialFollowers = false }: SyntheticOptions = {}): Record<string, unknown> {
  const root = 'your_instagram_activity';
  const followersAll = ['ava_synth', 'ben_synth', 'cleo_synth', 'dev_synth'];
  const followers = partialFollowers ? followersAll.slice(0, 1) : followersAll;
  return {
    'personal_information/personal_information/personal_information.json': {
      profile_user: [{ title: 'User Information', media_map_data: {}, string_map_data: { Username: { href: '', value: 'synth.user', timestamp: 0 }, Name: { href: '', value: 'Sam Synth', timestamp: 0 } } }],
    },
    'connections/followers_and_following/followers_1.json': followers.map((u) => ({
      title: '', media_list_data: [],
      string_list_data: [{ href: `https://www.instagram.com/${u}`, value: u, timestamp: sec('2026-02-01T12:00:00Z') }],
    })),
    'connections/followers_and_following/following.json': {
      relationships_following: ['ava_synth', 'ben_synth', 'eli_synth', 'fay_synth'].map((u, i) => ({
        title: u, string_list_data: [{ href: `https://www.instagram.com/_u/${u}`, timestamp: sec(`2026-0${i + 1}-10T12:00:00Z`) }],
      })),
    },
    // A single record serialized as an object rather than an array:
    'connections/followers_and_following/close_friends.json': profileRecord('2026-03-01T10:00:00Z', 'ava_synth'),
    'connections/followers_and_following/recently_unfollowed_profiles.json': [profileRecord('2026-05-05T10:00:00Z', 'gus_synth')],
    'logged_information/past_instagram_insights/audience_insights.json': {
      organic_insights_audience: [{ title: '', media_map_data: {}, string_map_data: {
        'Date Range': { href: '', value: 'Sep 9 - Dec 7', timestamp: 0 }, Followers: { href: '', value: '4', timestamp: 0 },
      } }],
    },
    [`${root}/likes/liked_posts.json`]: [
      likedPost('2026-01-15T22:30:00Z', 'creator_synth'),
      likedPost('2026-01-16T23:30:00Z', 'creator_synth'),
      likedPost('2026-06-01T14:00:00Z', 'other_synth'),
      likedPost('2026-06-01T14:00:00Z', 'other_synth'), // exact duplicate → deduped
    ],
    [`${root}/likes/liked_comments.json`]: {
      likes_comment_likes: [{ title: 'creator_synth', string_list_data: [{ href: 'https://www.instagram.com/reel/SYNTH/', value: mojibake('👍'), timestamp: sec('2026-02-02T20:00:00Z') }] }],
    },
    [`${root}/comments/post_comments_1.json`]: [
      { media_list_data: [{ uri: '' }], string_map_data: { Comment: { value: mojibake('so good 🔥') }, 'Media Owner': { value: 'creator_synth' }, Time: { timestamp: sec('2026-03-03T18:00:00Z') } } },
    ],
    [`${root}/media/stories.json`]: { ig_stories: [{ uri: 'media/stories/x.mp4', creation_timestamp: sec('2026-04-04T21:00:00Z'), title: 'synthetic story' }] },
    [`${root}/story_interactions/stories_viewed.json`]: [likedPost('2026-11-20T12:00:00Z', 'viewed_synth')],
    [`${root}/story_interactions/polls.json`]: [{ timestamp: sec('2026-07-07T12:00:00Z'), media: [], label_values: [{ label: 'Option 1', value: 'Yes' }, owner('poller_synth')] }],
    'logged_information/recent_searches/profile_searches.json': {
      searches_user: [{ title: 'searched_synth', string_list_data: [{ href: '', timestamp: sec('2026-08-08T12:00:00Z') }] }],
    },
    'logged_information/recent_searches/word_or_phrase_searches.json': {
      searches_keyword: [{ string_map_data: { Search: { value: 'synthetic search' }, Time: { timestamp: sec('2026-08-09T12:00:00Z') } } }],
    },
    // One-on-one thread, split across two files with an overlapping (duplicate) message.
    [`${root}/messages/inbox/ava_123/message_1.json`]: {
      participants: [{ name: 'Ava' }, { name: 'Sam Synth' }],
      title: 'Ava', is_still_participant: true, thread_path: 'inbox/ava_123', magic_words: [],
      messages: [
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-01-10T22:05:00Z'), content: mojibake('heyy 😭😭 see you at the café'), is_geoblocked_for_viewer: false },
        { sender_name: 'Ava', timestamp_ms: ms('2026-01-10T22:06:00Z'), content: mojibake('lol 😭'), reactions: [{ reaction: mojibake('❤'), actor: 'Sam Synth' }], is_geoblocked_for_viewer: false },
        { sender_name: 'Ava', timestamp_ms: ms('2026-01-10T22:07:00Z'), content: 'Ava sent an attachment.', share: { link: 'https://www.instagram.com/reel/SYNTH/' }, is_geoblocked_for_viewer: false },
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-01-10T22:08:00Z'), content: 'Liked a message', is_geoblocked_for_viewer: false },
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-01-10T22:09:00Z'), photos: [{ uri: 'x.jpg' }], is_geoblocked_for_viewer: false },
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-01-10T22:10:00Z'), content: 'You unsent a message.', is_geoblocked_for_viewer: false },
      ],
    },
    [`${root}/messages/inbox/ava_123/message_2.json`]: {
      participants: [{ name: 'Ava' }, { name: 'Sam Synth' }], title: 'Ava',
      messages: [
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-01-10T22:05:00Z'), content: mojibake('heyy 😭😭 see you at the café') }, // dup of file 1
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-02-14T12:00:00Z'), content: 'pizza pizza pizza tonight?' },
      ],
    },
    [`${root}/messages/inbox/crew_456/message_1.json`]: {
      participants: [{ name: 'Sam Synth' }, { name: 'Ben' }, { name: 'Cleo' }],
      title: 'The Crew', is_still_participant: true, thread_path: 'inbox/crew_456',
      messages: [
        { sender_name: 'Ben', timestamp_ms: ms('2026-03-01T15:00:00Z'), content: 'Ben named the group The Crew.' },
        { sender_name: 'Cleo', timestamp_ms: ms('2026-03-01T15:01:00Z'), content: 'pizza later?' },
        { sender_name: 'Sam Synth', timestamp_ms: ms('2026-03-01T15:02:00Z'), content: 'pizza yes 🍕' },
      ],
    },
    // Noise that must be ignored:
    [`${root}/threads/followers.json`]: [{ title: 'should_not_count', string_list_data: [] }],
    'media/posts/123.jpg': 'binary',
  };
}

export async function syntheticZip(opts?: SyntheticOptions): Promise<File> {
  const zip = new JSZip();
  // Wrap in a top-level folder like some unzip/re-zip tools do.
  for (const [path, content] of Object.entries(syntheticFiles(opts))) {
    zip.file(`instagram-synthetic/${path}`, typeof content === 'string' ? content : JSON.stringify(content));
  }
  const buf = await zip.generateAsync({ type: 'arraybuffer' });
  return new File([buf], 'synthetic-export.zip', { type: 'application/zip' });
}
