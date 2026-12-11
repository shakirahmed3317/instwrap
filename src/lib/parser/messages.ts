import type { Conversation, Message, MessageKind } from '../../types/instagram';
import { isObject, str, toMs } from './text';

/**
 * Messages live in one folder per thread:
 *   your_instagram_activity/messages/inbox/<thread>/message_1.json, message_2.json, …
 * (older exports: messages/inbox/…; also message_requests/ and archived_threads/).
 * Files of the same thread are merged and de-duplicated.
 */

export const MESSAGE_FILE_RE = /(?:^|\/)messages\/([^/]+)\/([^/]+)\/message_\d+\.json$/i;

export function threadKeyFromPath(path: string): { folder: string; thread: string } | undefined {
  const m = path.match(MESSAGE_FILE_RE);
  return m ? { folder: m[1].toLowerCase(), thread: m[2] } : undefined;
}

// --- classification -------------------------------------------------------

const REACTION_PATTERNS = [
  /^liked a message$/i,
  /\bliked a message$/i,
  /^reacted .{1,16} to (?:your|a) message\s*$/i,
  /\breacted .{1,16} to (?:your|a) message\s*$/i,
];
const ATTACHMENT_PATTERNS = [/sent an attachment\.?$/i, /\bsent a (?:photo|video|voice message|gif|sticker)\.?$/i, /^shared a (?:story|post|reel)\.?$/i];
const UNSENT_PATTERNS = [/unsent a message\.?$/i, /^this message was (?:deleted|unsent)/i, /^message unavailable/i, /^this content is no longer available/i];
const CALL_PATTERNS = [/started (?:a )?(?:video|audio) (?:call|chat)/i, /^(?:missed|ended) (?:a )?(?:video|audio)? ?call/i, /\bjoined the (?:video|audio) call/i];
const SYSTEM_PATTERNS = [
  /\bnamed the group\b/i,
  /\bchanged the group (?:name|photo|theme)/i,
  /\badded .+ to the group\b/i,
  /\bremoved .+ from the group\b/i,
  /\bleft the group\b/i,
  /\bset the (?:quick )?reaction/i,
  /\bchanged the theme\b/i,
  /\bset (?:the )?nickname/i,
  /\bset your nickname/i,
  /\bpinned a message\b/i,
  /^you are now connected on messenger/i,
  /\bsent a .*payment/i,
];

export function classifyMessage(raw: Record<string, unknown>): { kind: MessageKind; text?: string } {
  if (raw.is_unsent === true) return { kind: 'unsent' };
  const content = str(raw.content)?.trim();
  if (typeof raw.call_duration === 'number') return { kind: 'call' };
  if (content) {
    if (REACTION_PATTERNS.some((r) => r.test(content))) return { kind: 'reaction' };
    if (UNSENT_PATTERNS.some((r) => r.test(content))) return { kind: 'unsent' };
    if (CALL_PATTERNS.some((r) => r.test(content))) return { kind: 'call' };
  }
  if (raw.share !== undefined) return { kind: 'share' };
  for (const k of ['photos', 'videos', 'audio_files', 'gifs', 'files', 'sticker']) {
    if (raw[k] !== undefined) return { kind: 'media' };
  }
  if (!content) return { kind: 'system' };
  if (ATTACHMENT_PATTERNS.some((r) => r.test(content))) return { kind: 'media' };
  if (SYSTEM_PATTERNS.some((r) => r.test(content))) return { kind: 'system' };
  return { kind: 'text', text: content };
}

// --- parsing --------------------------------------------------------------

interface RawThreadFile {
  participants: string[];
  title?: string;
  messages: Record<string, unknown>[];
}

export function readThreadFile(json: unknown): RawThreadFile | undefined {
  if (!isObject(json) || !Array.isArray(json.messages)) return undefined;
  const participants = Array.isArray(json.participants)
    ? json.participants.map((p) => (isObject(p) ? str(p.name) : str(p))).filter((x): x is string => !!x)
    : [];
  return {
    participants,
    title: str(json.title),
    messages: json.messages.filter(isObject),
  };
}

export function buildConversation(
  id: string,
  folder: string,
  files: RawThreadFile[],
  selfName: string | undefined,
): Conversation {
  const participants = [...new Set(files.flatMap((f) => f.participants))];
  const seen = new Set<string>();
  const messages: Message[] = [];
  for (const file of files) {
    for (const raw of file.messages) {
      const ts = toMs(raw.timestamp_ms ?? raw.timestamp);
      const sender = str(raw.sender_name) ?? 'Unknown';
      if (ts === undefined) continue;
      const key = `${ts}|${sender}|${String(raw.content ?? '')}|${raw.share ? 's' : ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const { kind, text } = classifyMessage(raw);
      messages.push({
        ts,
        sender,
        fromSelf: selfName !== undefined && sender === selfName,
        kind,
        text,
        reactionCount: Array.isArray(raw.reactions) ? raw.reactions.length : 0,
      });
    }
  }
  messages.sort((a, b) => a.ts - b.ts);
  const others = participants.filter((p) => p !== selfName);
  const title = files.find((f) => f.title)?.title ?? (others.join(', ') || id);
  return {
    id,
    title,
    participants,
    isGroup: participants.length > 2,
    folder,
    messages,
  };
}

/**
 * Work out which participant is "you". The profile name wins if it shows up as a participant;
 * otherwise, the name that appears in the most threads (you are in every one of them).
 */
export function detectSelfName(threads: RawThreadFile[][], profileName?: string): string | undefined {
  const counts = new Map<string, number>();
  for (const files of threads) {
    for (const p of new Set(files.flatMap((f) => f.participants))) counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  if (profileName && counts.has(profileName)) return profileName;
  let best: string | undefined;
  let bestN = 0;
  for (const [name, n] of counts) if (n > bestN) { best = name; bestN = n; }
  // Only trust the heuristic if the name is in (nearly) every thread and there is more than one thread.
  if (best && threads.length >= 2 && bestN >= threads.length * 0.9) return best;
  if (threads.length === 1 && profileName) return profileName;
  return best && threads.length >= 2 ? best : undefined;
}
