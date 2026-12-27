/** One queue. One packet leaves per tick. Two arrive per tick for a while, then one every second tick. */
export const QUEUE = { busyTicks: 30, ticks: 100, markAbove: 12, lateFrom: 21 };

export interface Tick { waiting: number; found: number; marked: boolean; late: boolean }

export function runQueue(): Tick[] {
  const queue: number[] = []; // each packet remembers how many it found
  return Array.from({ length: QUEUE.ticks }, (_, t) => {
    const arrivals = t < QUEUE.busyTicks ? 2 : t % 2;
    for (let i = 0; i < arrivals; i++) queue.push(queue.length);
    const found = queue.shift() ?? 0;
    // The mark looks at who is still waiting as the packet leaves. The delay was decided when it arrived.
    return { waiting: queue.length, found, marked: queue.length > QUEUE.markAbove, late: found >= QUEUE.lateFrom };
  });
}

export type Combination = 'clear' | 'starting' | 'full' | 'draining';
export const combination = ({ marked, late }: Pick<Tick, 'marked' | 'late'>): Combination => (marked ? (late ? 'full' : 'starting') : late ? 'draining' : 'clear');
