import JSZip from 'jszip';
import { normalizePath, type SourceEntry } from './index';

export interface CollectedSource {
  entries: SourceEntry[];
  allFileNames: string[];
  source: 'zip' | 'files';
}

/** Read a Blob into an ArrayBuffer while reporting progress (0..1). */
async function readWithProgress(file: Blob, onProgress: (p: number) => void): Promise<ArrayBuffer> {
  if (!('stream' in file) || typeof file.stream !== 'function') return file.arrayBuffer();
  const reader = file.stream().getReader();
  const out = new Uint8Array(file.size);
  let offset = 0;
  let lastReport = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out.set(value, offset);
    offset += value.length;
    if (offset - lastReport > 2_000_000 || offset === file.size) {
      lastReport = offset;
      onProgress(offset / Math.max(file.size, 1));
    }
  }
  return out.buffer;
}

export function isZip(file: { name: string; type?: string }) {
  return /\.zip$/i.test(file.name) || file.type === 'application/zip' || file.type === 'application/x-zip-compressed';
}

/**
 * Accepts one or more ZIP files (Instagram sometimes splits large exports into parts) and/or
 * loose JSON files. Only JSON entries are ever decompressed; photos and videos are skipped.
 */
export async function collectSources(
  files: File[],
  onReadProgress: (p: number) => void,
): Promise<CollectedSource> {
  const zips = files.filter(isZip);
  const loose = files.filter((f) => !isZip(f));
  const entries: SourceEntry[] = [];
  const allFileNames: string[] = [];

  const totalBytes = zips.reduce((n, z) => n + z.size, 0) || 1;
  let doneBytes = 0;
  for (const z of zips) {
    const buf = await readWithProgress(z, (p) => onReadProgress((doneBytes + p * z.size) / totalBytes));
    doneBytes += z.size;
    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(buf);
    } catch {
      throw new Error(`“${z.name}” isn’t a readable ZIP file. Make sure the download finished and upload the original file Instagram sent you.`);
    }
    zip.forEach((relPath, obj) => {
      if (obj.dir) return;
      const path = normalizePath(relPath);
      if (path.startsWith('__MACOSX/')) return;
      allFileNames.push(path);
      if (path.toLowerCase().endsWith('.json')) entries.push({ path, read: () => obj.async('string') });
    });
  }

  let looseMsgIndex = 0;
  for (const f of loose) {
    let path = normalizePath((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name);
    // A lone message_1.json has no thread folder; give it one so it is still counted.
    if (!path.includes('/') && /^message_\d+\.json$/i.test(path)) path = `messages/inbox/uploaded_${++looseMsgIndex}/${path}`;
    allFileNames.push(path);
    if (path.toLowerCase().endsWith('.json')) entries.push({ path, read: () => f.text() });
  }
  if (!zips.length) onReadProgress(1);

  return { entries, allFileNames, source: zips.length ? 'zip' : 'files' };
}
