import { simulate } from '../engine/simulate';
import type { RunResult, Settings } from '../engine/types';

export interface Job { id: number; settings: Settings }
export interface Answer { id: number; result?: RunResult; tookMs?: number; error?: string }

self.onmessage = ({ data: { id, settings } }: MessageEvent<Job>) => {
  const answer: Answer = { id };
  try {
    const start = performance.now();
    answer.result = simulate(settings);
    answer.tookMs = performance.now() - start;
  } catch (e) {
    answer.error = e instanceof Error ? e.message : String(e);
  }
  const tables = answer.result?.recording;
  const buffers = tables ? Object.values(tables).flatMap((t) => Object.values(t as Record<string, Float32Array>).map((column) => column.buffer as ArrayBuffer)) : [];
  self.postMessage(answer, { transfer: buffers });
};
