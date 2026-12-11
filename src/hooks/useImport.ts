import { useCallback, useEffect, useRef, useState } from 'react';
import type { ParsedExport, ParseProgress } from '../types/instagram';
import type { WorkerOut } from '../lib/parser/importer';
import ParserWorker from '../lib/parser/worker?worker&inline';

export type ImportState =
  | { status: 'idle' }
  | { status: 'working'; progress: ParseProgress; fileName: string; bytes: number }
  | { status: 'done'; data: ParsedExport }
  | { status: 'error'; message: string };

const EMPTY: ParseProgress = { stage: 'reading', progress: 0, categories: {} };

/**
 * Parses the export in a Web Worker so a 150 MB ZIP never blocks the UI.
 * Falls back to the main thread (with periodic yielding) if workers are unavailable.
 * Data lives only in React state: nothing is written to storage or sent anywhere.
 */
export function useImport() {
  const [state, setState] = useState<ImportState>({ status: 'idle' });
  const workerRef = useRef<Worker | null>(null);
  const runId = useRef(0);

  const stop = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    runId.current++;
  }, []);

  const start = useCallback(
    (files: File[]) => {
      stop();
      const id = runId.current;
      const fileName = files.length === 1 ? files[0].name : `${files.length} files`;
      const bytes = files.reduce((n, f) => n + f.size, 0);
      setState({ status: 'working', progress: EMPTY, fileName, bytes });
      const handle = (m: WorkerOut) => {
        if (id !== runId.current) return; // a newer run (or a cancel) superseded this one
        if (m.type === 'progress') setState({ status: 'working', progress: m.progress, fileName, bytes });
        else if (m.type === 'done') {
          workerRef.current?.terminate();
          workerRef.current = null;
          setState({ status: 'done', data: m.data });
        } else setState({ status: 'error', message: m.message });
      };
      let worker: Worker | null = null;
      try {
        worker = new ParserWorker();
      } catch {
        worker = null;
      }
      if (worker) {
        workerRef.current = worker;
        worker.onmessage = (ev: MessageEvent<WorkerOut>) => handle(ev.data);
        worker.onerror = () => {
          // Worker blocked (e.g. by a strict content policy): retry on the main thread.
          worker?.terminate();
          workerRef.current = null;
          void import('../lib/parser/importer').then(({ runImport }) => runImport(files, handle));
        };
        worker.postMessage({ files });
      } else {
        void import('../lib/parser/importer').then(({ runImport }) => runImport(files, handle));
      }
    },
    [stop],
  );

  const reset = useCallback(() => {
    stop();
    setState({ status: 'idle' });
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { state, start, reset };
}
