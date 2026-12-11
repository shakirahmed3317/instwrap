/**
 * Instagram exports store UTF-8 text as if each byte were a Latin-1 code point
 * ("ð\u009f\u0091\u008d" instead of "👍"). This undoes that, and leaves already-correct
 * strings (anything with a code point above 0xFF) untouched.
 */
const decoder = new TextDecoder('utf-8', { fatal: true });

export function fixMojibake(input: string): string {
  let needsFix = false;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    if (c > 0xff) return input; // real Unicode already
    if (c >= 0x80) needsFix = true;
  }
  if (!needsFix) return input;
  const bytes = new Uint8Array(input.length);
  for (let i = 0; i < input.length; i++) bytes[i] = input.charCodeAt(i);
  try {
    return decoder.decode(bytes);
  } catch {
    return input; // genuinely Latin-1 text (e.g. "café" stored correctly)
  }
}

/** JSON.parse with mojibake repair applied to every string value. */
export function parseInstagramJson(raw: string): unknown {
  // Strip a UTF-8 BOM if present.
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  return JSON.parse(text, (_key, value) => (typeof value === 'string' ? fixMojibake(value) : value));
}

/** Instagram timestamps are seconds in most files and milliseconds in messages. Normalize to ms. */
export function toMs(value: unknown): number | undefined {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) return undefined;
  // Anything below ~year 2286 in seconds is < 1e10.
  const ms = n < 1e11 ? n * 1000 : n;
  // Reject obviously bogus dates (before Instagram existed or in the far future).
  if (ms < Date.UTC(2010, 0, 1) || ms > Date.now() + 1000 * 60 * 60 * 24 * 365) return undefined;
  return ms;
}

/** Pull a username out of an instagram.com URL: https://www.instagram.com/_u/name → name */
export function usernameFromHref(href?: string): string | undefined {
  if (!href) return undefined;
  const m = href.match(/instagram\.com\/(?:_u\/)?([A-Za-z0-9._]{1,30})\/?(?:[?#].*)?$/);
  if (!m) return undefined;
  const reserved = new Set(['p', 'reel', 'reels', 'stories', 'explore', 'accounts', 'tv', 'direct']);
  return reserved.has(m[1].toLowerCase()) ? undefined : m[1];
}

export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v : undefined;
