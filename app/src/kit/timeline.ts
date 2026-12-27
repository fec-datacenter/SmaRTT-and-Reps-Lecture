import { LINKS, QUEUES } from '../engine/links';
import type { Recording } from '../engine/types';

/** First index whose value is greater than `value`. */
function after(sorted: ArrayLike<number>, value: number, from = 0, to = sorted.length): number {
  while (from < to) {
    const mid = (from + to) >> 1;
    if (sorted[mid] <= value) from = mid + 1;
    else to = mid;
  }
  return from;
}

/** Answers "what did the network look like at time t?" quickly, for any t, so the student can drag time freely. */
export class Timeline {
  private starts = new Uint32Array(QUEUES + 1);
  private times: Float32Array;
  private bytes: Float32Array;

  constructor(readonly recording: Recording) {
    // Regroup the queue changes by queue, keeping their order in time.
    const { time, queue, bytes } = recording.queues;
    for (let i = 0; i < queue.length; i++) this.starts[queue[i] + 1]++;
    for (let q = 0; q < QUEUES; q++) this.starts[q + 1] += this.starts[q];
    const next = this.starts.slice();
    this.times = new Float32Array(time.length);
    this.bytes = new Float32Array(time.length);
    for (let i = 0; i < queue.length; i++) {
      const at = next[queue[i]]++;
      this.times[at] = time[i];
      this.bytes[at] = bytes[i];
    }
  }

  waiting(queue: number, time: number): number {
    const from = this.starts[queue];
    const i = after(this.times, time, from, this.starts[queue + 1]);
    return i > from ? this.bytes[i - 1] : 0;
  }

  /** Index range of the packets that started crossing a link in (from, to]. */
  hops(from: number, to: number): [number, number] {
    const { time } = this.recording.hops;
    return [after(time, from), after(time, to)];
  }

  /** Per link: packets that started crossing it in (from, to], and how many of them were marked or trimmed. */
  traffic(from: number, to: number) {
    const all = new Uint16Array(LINKS), notClean = new Uint16Array(LINKS);
    const { link, kind } = this.recording.hops;
    const [start, end] = this.hops(from, to);
    for (let i = start; i < end; i++) {
      all[link[i]]++;
      if (kind[i]) notClean[link[i]]++;
    }
    return { all, notClean };
  }
}
