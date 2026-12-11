import type { LanguageStats, Ranked } from '../../types/wrapped';

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const SKIN_TONE_RE = /[\u{1F3FB}-\u{1F3FF}]/gu;

const segmenter: Intl.Segmenter | undefined =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined;

function graphemes(text: string): string[] {
  if (segmenter) return Array.from(segmenter.segment(text), (s) => s.segment);
  return Array.from(text);
}

/** Emoji graphemes in a string. Skin tones are folded so 👍🏽 and 👍 count together. */
export function extractEmojis(text: string): string[] {
  const out: string[] = [];
  for (const g of graphemes(text)) {
    if (!EMOJI_RE.test(g)) continue;
    if (/^[\d#*]️?⃣?$/.test(g)) continue; // bare digits/#/* are "emoji" code points too
    out.push(g.replace(SKIN_TONE_RE, '').replace(/️/g, ''));
  }
  return out;
}

// English stop words plus chat filler that says nothing about you.
const STOP = new Set(
  `a about above after again against all am an and any are aren't as at be because been before being below between both but by
  can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't
  have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't
  it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own
  same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's
  these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were
  weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're
  you've your yours yourself yourselves im dont thats ive youre didnt doesnt cant wont isnt also just like get got one will yeah yes
  ok okay oh u ur r gonna wanna gotta really even still much well back go going know think see now thing things way make made said say
  says want need sent attachment message https http www com instagram reel`.split(/\s+/),
);

export function extractWords(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/@[\w.]+/g, ' ')
    .replace(/[’‘]/g, "'");
  const out: string[] = [];
  for (const m of cleaned.matchAll(/[\p{L}\p{N}][\p{L}\p{N}']*/gu)) {
    const w = m[0].replace(/'+$/, '');
    if (w.length < 3 && !/[^\x00-\x7F]/.test(w)) continue;
    if (/^\d+$/.test(w)) continue;
    if (STOP.has(w)) continue;
    out.push(w);
  }
  return out;
}

export function topN(counts: Map<string, number>, n: number): Ranked[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([label, count]) => ({ label, count }));
}

export function languageStats(texts: string[]): LanguageStats | undefined {
  if (!texts.length) return undefined;
  const emojis = new Map<string, number>();
  const words = new Map<string, number>();
  let totalEmojis = 0;
  for (const t of texts) {
    for (const e of extractEmojis(t)) { emojis.set(e, (emojis.get(e) ?? 0) + 1); totalEmojis++; }
    for (const w of extractWords(t)) words.set(w, (words.get(w) ?? 0) + 1);
  }
  return {
    emojis: topN(emojis, 8),
    words: topN(words, 10).filter((w) => w.count >= 2),
    messagesAnalyzed: texts.length,
    totalEmojis,
  };
}
