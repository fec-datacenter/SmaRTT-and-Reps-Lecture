import type { Recording } from './types';

type Column = Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Int8Array<ArrayBuffer>;
type Columns = Record<string, Column>;

/** A table of numbers that grows as needed, one typed array per column. */
class Table<C extends Columns> {
  length = 0;
  constructor(public columns: C) {}

  row(): number {
    const first = Object.values(this.columns)[0];
    if (this.length === first.length) {
      for (const name in this.columns) {
        const old = this.columns[name];
        const bigger = new (old.constructor as new (n: number) => Column)(old.length * 2);
        bigger.set(old);
        (this.columns as Columns)[name] = bigger;
      }
    }
    return this.length++;
  }

  trimmed(): C {
    return Object.fromEntries(Object.entries(this.columns).map(([name, c]) => [name, c.slice(0, this.length)])) as C;
  }
}

const START = 1 << 14;

export class Recorder {
  private hops = new Table({ time: new Float32Array(START), link: new Uint8Array(START), flow: new Uint8Array(START), kind: new Uint8Array(START) });
  private queues = new Table({ time: new Float32Array(START), queue: new Uint8Array(START), bytes: new Float32Array(START) });
  private reports = new Table({
    time: new Float32Array(START), flow: new Uint8Array(START), card: new Uint16Array(START),
    spine: new Int8Array(START), kind: new Uint8Array(START), delay: new Float32Array(START),
  });

  private choices = new Table({ time: new Float32Array(START), flow: new Uint8Array(START), guessed: new Uint8Array(START), waiting: new Uint8Array(START) });

  choice(now: number, flow: number, guessed: boolean, waiting: number) {
    const i = this.choices.row(), c = this.choices.columns;
    c.time[i] = now / 1000; c.flow[i] = flow; c.guessed[i] = Number(guessed); c.waiting[i] = waiting;
  }

  hop(now: number, link: number, flow: number, kind: number) {
    const i = this.hops.row(), c = this.hops.columns;
    c.time[i] = now / 1000; c.link[i] = link; c.flow[i] = flow; c.kind[i] = kind;
  }

  queue(now: number, queue: number, bytes: number) {
    const i = this.queues.row(), c = this.queues.columns;
    c.time[i] = now / 1000; c.queue[i] = queue; c.bytes[i] = bytes;
  }

  report(now: number, flow: number, card: number, spine: number, kind: number, delay: number) {
    const i = this.reports.row(), c = this.reports.columns;
    c.time[i] = now / 1000; c.flow[i] = flow; c.card[i] = card; c.spine[i] = spine; c.kind[i] = kind; c.delay[i] = delay / 1000;
  }

  finish(): Recording {
    return { hops: this.hops.trimmed(), queues: this.queues.trimmed(), reports: this.reports.trimmed(), choices: this.choices.trimmed() };
  }
}
