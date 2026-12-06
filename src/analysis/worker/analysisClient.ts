import * as Comlink from 'comlink';
import type {
  AnalysisInputPayload,
  AnalysisProgressEvent,
  AnalysisResultPayload,
} from '../../types/analysis';
import type { CodeFlowAnalysisWorker } from './analysis.worker';

export async function runProjectAnalysisInWorker(
  payload: AnalysisInputPayload,
  onProgress?: (event: AnalysisProgressEvent) => void
): Promise<AnalysisResultPayload> {
  const worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), {
    type: 'module',
  });

  try {
    const remote = Comlink.wrap<CodeFlowAnalysisWorker>(worker);
    const progressCb = onProgress ? Comlink.proxy(onProgress) : undefined;
    return await remote.analyzeProject(payload, progressCb);
  } finally {
    worker.terminate();
  }
}