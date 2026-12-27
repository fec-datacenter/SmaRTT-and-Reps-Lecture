interface Entry { time: number; order: number; action: (on: never) => void; on: unknown }

const before = (a: Entry, b: Entry) => a.time < b.time || (a.time === b.time && a.order < b.order);

/** The clock of the simulation. Runs actions by time; equal times run in the order they were scheduled. */
export class Clock {
  now = 0;
  count = 0;
  private heap: Entry[] = [];
  private scheduled = 0;

  /** Runs `action(on)` after `delay` nanoseconds. */
  after<T>(delay: number, action: (on: T) => void, on: T) {
    const { heap } = this;
    const entry: Entry = { time: this.now + delay, order: this.scheduled++, action, on };
    let i = heap.length;
    heap.push(entry);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!before(entry, heap[parent])) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = entry;
  }

  /** Runs the next action. Returns false when there is nothing left, or it lies beyond `until`. */
  step(until: number): boolean {
    const { heap } = this;
    if (heap.length === 0 || heap[0].time > until) return false;
    const first = heap[0];
    const last = heap.pop()!;
    const n = heap.length;
    if (n > 0) {
      let i = 0;
      for (let child = 1; child < n; child = 2 * i + 1) {
        if (child + 1 < n && before(heap[child + 1], heap[child])) child++;
        if (!before(heap[child], last)) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    this.now = first.time;
    this.count++;
    first.action(first.on as never);
    return true;
  }
}
