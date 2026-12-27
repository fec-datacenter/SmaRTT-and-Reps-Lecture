import { useEffect, useState } from 'react';
import type { RunResult, Settings } from '../engine/types';
import type { Answer, Job } from './worker';
import ModelWorker from './worker?worker&inline'; // Inside the page's own code: a network that drops early can't take it away.

export interface Run { settings: Settings; result: RunResult; tookMs: number }

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, { resolve: (a: Answer) => void; reject: (e: Error) => void }>();

/** Starts the background thread. */
export function startModel(): Worker {
  if (worker) return worker;
  worker = new ModelWorker();
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    waiting.get(data.id)?.resolve(data);
    waiting.delete(data.id);
  };
  worker.onerror = (e) => {
    for (const w of waiting.values()) w.reject(new Error(e.message || 'The network model could not start.'));
    waiting.clear();
    worker = null;
  };
  return worker;
}

export async function runModel(settings: Settings): Promise<Run> {
  const id = nextId++;
  const answer = await new Promise<Answer>((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    startModel().postMessage({ id, settings: { ...settings, record: true } } satisfies Job);
  });
  if (!answer.result) throw new Error(answer.error);
  return { settings, result: answer.result, tookMs: answer.tookMs! };
}

const remembered = new Map<string, Promise<Run>>();
const KEEP = 6;

/** Same settings, same result: so a run is calculated once and remembered. */
export function recall(settings: Settings): Promise<Run> {
  const key = JSON.stringify(settings);
  let run = remembered.get(key);
  if (!run) {
    run = runModel(settings);
    run.catch(() => remembered.delete(key));
  }
  remembered.delete(key);
  remembered.set(key, run);
  if (remembered.size > KEEP) remembered.delete(remembered.keys().next().value!);
  return run;
}

/** Calculates runs before they are needed, in this order. */
export function prepare(...all: Settings[]) {
  for (const settings of all) recall(settings).catch(() => {}); // If it fails, the screen that needs it will say so.
}

export interface RunState { run: Run | null; busy: boolean; error: string | null; retry: () => void }

/** Runs the model for these settings. Pass null to wait. */
export function useRun(settings: Settings | null): RunState {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ settings: Settings | null; run: Run | null; error: string | null }>({ settings: null, run: null, error: null });
  useEffect(() => {
    if (!settings) return;
    let current = true;
    recall(settings).then(
      (run) => current && setState({ settings, run, error: null }),
      (e: Error) => current && setState({ settings, run: null, error: e.message }),
    );
    return () => { current = false; };
  }, [settings, attempt]);
  const ready = state.settings === settings;
  return { run: ready ? state.run : null, busy: settings !== null && !ready, error: ready ? state.error : null, retry: () => { setState({ settings: null, run: null, error: null }); setAttempt((n) => n + 1); } };
}
