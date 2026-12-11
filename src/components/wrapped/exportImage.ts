import { toBlob } from 'html-to-image';

/** Render a slide node to a PNG blob at 1080 px wide (story resolution), skipping controls. */
export async function slideToBlob(node: HTMLElement): Promise<Blob> {
  const width = node.offsetWidth;
  const blob = await toBlob(node, {
    pixelRatio: 1080 / width,
    cacheBust: false,
    filter: (el) => !(el instanceof HTMLElement && el.dataset.exportIgnore !== undefined),
    style: { borderRadius: '0' },
  });
  if (!blob) throw new Error('Could not render the image.');
  return blob;
}

type SaveNs = { save: (r: { filename: string; data: Blob }) => Promise<unknown> } | null;
type HostWindow = Window & { claude?: { use: (name: string) => Promise<unknown> } };

/** When hosted as a Claude artifact, downloads go through the host's save capability. */
let hostSaver: Promise<SaveNs> | undefined;
function getHostSaver(): Promise<SaveNs> {
  const host = (window as HostWindow).claude;
  if (!host?.use) return Promise.resolve(null);
  hostSaver ??= Promise.race([
    host.use('downloads').then((ns) => (ns as SaveNs) ?? null).catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), 2500)),
  ]);
  return hostSaver;
}

export async function downloadBlob(blob: Blob, name: string): Promise<'saved' | 'declined'> {
  const saver = await getHostSaver();
  if (saver) {
    try {
      await saver.save({ filename: name, data: blob });
      return 'saved';
    } catch (e) {
      if ((e as { code?: string })?.code === 'declined') return 'declined';
      // fall through to a plain browser download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'saved';
}

/** Native share sheet with the image when supported; otherwise download it. */
export async function shareBlob(blob: Blob, name: string, text: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'shared';
    }
  }
  await downloadBlob(blob, name);
  return 'downloaded';
}
