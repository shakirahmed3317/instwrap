import type { ActivityRecord } from '../../types/instagram';
import { isObject, str, toMs, usernameFromHref } from './text';

/**
 * Instagram uses (at least) three record encodings across export versions:
 *
 *  A. string_list_data  { title, string_list_data: [{ href, value, timestamp }] }
 *  B. string_map_data   { string_map_data: { "Comment": { value }, "Time": { timestamp } } }
 *  C. label_values      { timestamp, label_values: [{ label, value, href? }, { title, dict: [...] }] }
 *
 * `unwrapRecords` finds the record array whatever the top-level wrapper looks like, and
 * `flatten` turns any single record into a uniform bag of fields.
 */

export function unwrapRecords(json: unknown, preferredKeys: string[] = []): unknown[] {
  if (Array.isArray(json)) return json;
  if (!isObject(json)) return [];
  for (const key of preferredKeys) {
    const v = json[key];
    if (Array.isArray(v)) return v;
  }
  // A single record serialized as an object (Instagram does this when there is exactly one).
  if (Array.isArray(json.label_values) || isObject(json.string_map_data) || Array.isArray(json.string_list_data)) {
    return [json];
  }
  // Otherwise: the first array-valued property (e.g. { "relationships_following": [...] }).
  for (const v of Object.values(json)) if (Array.isArray(v)) return v;
  return [];
}

export interface FlatRecord {
  ts?: number;
  title?: string;
  /** Lower-cased label → value. Top-level labels only. */
  fields: Record<string, string>;
  hrefs: string[];
  /** Account blocks found in nested label_values dicts (owner, author…). */
  accounts: { username?: string; name?: string; url?: string }[];
  /** Hashtag-like nested names. */
  tags: string[];
}

export function flatten(rec: unknown): FlatRecord {
  const out: FlatRecord = { fields: {}, hrefs: [], accounts: [], tags: [] };
  if (!isObject(rec)) return out;
  out.title = str(rec.title);
  out.ts = toMs(rec.timestamp) ?? toMs(rec.creation_timestamp);

  // A. string_list_data
  if (Array.isArray(rec.string_list_data)) {
    for (const item of rec.string_list_data) {
      if (!isObject(item)) continue;
      out.ts ??= toMs(item.timestamp);
      const v = str(item.value);
      if (v && out.fields.value === undefined) out.fields.value = v;
      const h = str(item.href);
      if (h) out.hrefs.push(h);
    }
  }

  // B. string_map_data
  if (isObject(rec.string_map_data)) {
    for (const [label, item] of Object.entries(rec.string_map_data)) {
      if (!isObject(item)) continue;
      const key = label.toLowerCase();
      const v = str(item.value);
      if (v) out.fields[key] = v;
      const t = toMs(item.timestamp);
      if (t && (key === 'time' || key.includes('timestamp') || out.ts === undefined)) out.ts = t;
      const h = str(item.href);
      if (h) out.hrefs.push(h);
    }
  }

  // C. label_values
  if (Array.isArray(rec.label_values)) {
    for (const lv of rec.label_values) {
      if (!isObject(lv)) continue;
      if (typeof lv.label === 'string') {
        const key = lv.label.toLowerCase();
        const v = str(lv.value);
        if (v) out.fields[key] = v;
        const h = str(lv.href);
        if (h) out.hrefs.push(h);
        if (out.ts === undefined && lv.timestamp_value !== undefined) out.ts = toMs(lv.timestamp_value);
      } else if (Array.isArray(lv.dict)) {
        collectDictGroups(lv.dict, out);
      }
    }
  }
  return out;
}

function collectDictGroups(groups: unknown[], out: FlatRecord) {
  for (const g of groups) {
    if (!isObject(g) || !Array.isArray(g.dict)) continue;
    const fields: Record<string, string> = {};
    let hasNested = false;
    for (const entry of g.dict) {
      if (!isObject(entry)) continue;
      if (typeof entry.label === 'string') {
        const v = str(entry.value);
        if (v) fields[entry.label.toLowerCase()] = v;
      } else if (Array.isArray(entry.dict)) {
        hasNested = true;
      }
    }
    if (hasNested) collectDictGroups(g.dict, out);
    if (fields.username) out.accounts.push({ username: fields.username, name: fields.name, url: fields.url });
    else if (fields.name && Object.keys(fields).length === 1) out.tags.push(fields.name);
  }
}

/**
 * Best-effort "which account is this record about".
 * Order: explicit username label → owner/author fields → nested account block → title → value → URL.
 */
export function accountOf(f: FlatRecord): string | undefined {
  const fromFields =
    f.fields.username ??
    f.fields['media owner'] ??
    f.fields.owner ??
    f.fields.author ??
    f.fields['profile username'];
  const cand =
    fromFields ??
    f.accounts[0]?.username ??
    f.title ??
    (f.fields.value && /^[A-Za-z0-9._]{1,30}$/.test(f.fields.value) ? f.fields.value : undefined) ??
    f.hrefs.map(usernameFromHref).find(Boolean);
  return cand ? cand.replace(/^@/, '') : undefined;
}

export function toActivity(rec: unknown, textField?: string[]): ActivityRecord | undefined {
  const f = flatten(rec);
  if (f.ts === undefined) return undefined;
  let text: string | undefined;
  for (const k of textField ?? []) if (f.fields[k]) { text = f.fields[k]; break; }
  return { ts: f.ts, username: accountOf(f), text, href: f.hrefs[0] };
}

export function toActivities(json: unknown, preferredKeys: string[] = [], textField?: string[]): ActivityRecord[] {
  const out: ActivityRecord[] = [];
  for (const r of unwrapRecords(json, preferredKeys)) {
    const a = toActivity(r, textField);
    if (a) out.push(a);
  }
  return dedupe(out);
}

/** Remove exact duplicates (same time, account, text) which appear when files overlap. */
export function dedupe(list: ActivityRecord[]): ActivityRecord[] {
  const seen = new Set<string>();
  const out: ActivityRecord[] = [];
  for (const r of list) {
    const k = `${r.ts}|${r.username ?? ''}|${r.text ?? ''}|${r.href ?? ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}
