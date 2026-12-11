/**
 * Normalized shapes produced by the parser. Raw Instagram JSON varies between export
 * versions; everything downstream only ever sees these types.
 * All timestamps are milliseconds since epoch.
 */

export type CategoryId =
  | 'messages'
  | 'connections'
  | 'likes'
  | 'comments'
  | 'stories'
  | 'searches'
  | 'other';

/** A generic timestamped record pointing at an account (a like, a follow, a search…). */
export interface ActivityRecord {
  ts: number;
  /** Username of the account involved, when the export provides one. */
  username?: string;
  /** Free text (comment body, search term, caption…), already decoded. */
  text?: string;
  href?: string;
}

export type MessageKind =
  | 'text' // a real typed message
  | 'share' // a shared post / reel / link
  | 'media' // photo, video, audio, "sent an attachment"
  | 'reaction' // "Liked a message", "Reacted ❤ to your message"
  | 'unsent' // unsent / deleted / unavailable
  | 'call'
  | 'system'; // group renames, joins, empty records

export interface Message {
  ts: number;
  sender: string;
  fromSelf: boolean;
  kind: MessageKind;
  /** Only present for kind === 'text'. */
  text?: string;
  reactionCount: number;
}

export interface Conversation {
  id: string;
  title: string;
  participants: string[];
  isGroup: boolean;
  /** Folder the thread came from: inbox, message_requests, archived_threads… */
  folder: string;
  messages: Message[];
}

export interface ConnectionsData {
  followers: ActivityRecord[];
  following: ActivityRecord[];
  recentlyUnfollowed: ActivityRecord[];
  closeFriends: ActivityRecord[];
  pendingRequests: ActivityRecord[];
  blocked: ActivityRecord[];
  /** Which files were found, so the UI can say what is and isn't known. */
  hasFollowersFile: boolean;
  hasFollowingFile: boolean;
}

export interface StoryData {
  posted: ActivityRecord[];
  viewed: ActivityRecord[];
  liked: ActivityRecord[];
  polls: ActivityRecord[];
  quizzes: ActivityRecord[];
  emojiReactions: ActivityRecord[];
  questions: ActivityRecord[];
  sliders: ActivityRecord[];
}

/** Instagram's own pre-computed professional dashboard numbers, if present. */
export interface InsightsData {
  dateRange?: string;
  followers?: number;
  accountsReached?: number;
  impressions?: number;
  profileVisits?: number;
  contentInteractions?: number;
  follows?: number;
  unfollows?: number;
}

export interface ProfileData {
  username?: string;
  name?: string;
}

export interface ParsedExport {
  profile: ProfileData;
  /** Display name used as sender_name for your own messages, if it could be determined. */
  selfName?: string;
  conversations: Conversation[];
  connections: ConnectionsData;
  likedPosts: ActivityRecord[];
  likedComments: ActivityRecord[];
  comments: ActivityRecord[];
  posts: ActivityRecord[];
  saved: ActivityRecord[];
  reposts: ActivityRecord[];
  stories: StoryData;
  profileSearches: ActivityRecord[];
  keywordSearches: ActivityRecord[];
  insights: InsightsData;
  /** Bookkeeping for the data-summary screen. */
  meta: ParseMeta;
}

export interface ParseMeta {
  totalFiles: number;
  jsonFiles: number;
  recognizedFiles: string[];
  unreadableFiles: string[];
  /** True if the archive looks like an HTML-format export instead of JSON. */
  looksLikeHtmlExport: boolean;
  source: 'zip' | 'files';
}

export interface ParseProgress {
  stage: 'reading' | 'parsing' | 'done';
  /** 0..1 overall */
  progress: number;
  /** Per-category 0..1 + record count found so far. */
  categories: Partial<Record<CategoryId, { progress: number; count: number }>>;
  message?: string;
}
