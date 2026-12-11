/// <reference lib="webworker" />
import { runImport, type WorkerIn, type WorkerOut } from './importer';

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = (ev: MessageEvent<WorkerIn>) => {
  void runImport(ev.data.files, (m: WorkerOut) => scope.postMessage(m));
};
