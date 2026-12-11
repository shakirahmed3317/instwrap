import { parseExport } from './index';
import { collectSources } from './sources';
import type { ParsedExport, ParseProgress } from '../../types/instagram';

export type WorkerIn = { files: File[] };
export type WorkerOut =
  | { type: 'progress'; progress: ParseProgress }
  | { type: 'done'; data: ParsedExport }
  | { type: 'error'; message: string };

export async function runImport(files: File[], emit: (m: WorkerOut) => void) {
  try {
    const src = await collectSources(files, (p) =>
      emit({ type: 'progress', progress: { stage: 'reading', progress: p, categories: {} } }),
    );
    const data = await parseExport(src.entries, {
      source: src.source,
      allFileNames: src.allFileNames,
      onProgress: (progress) => emit({ type: 'progress', progress }),
    });
    emit({ type: 'done', data });
  } catch (e) {
    emit({ type: 'error', message: e instanceof Error ? e.message : 'Something went wrong while reading your export.' });
  }
}

