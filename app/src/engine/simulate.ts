import {
  BASE_RTT, DEFAULT_CARDS, HEADER, HOSTS, HOSTS_PER_LEAF, LEAVES, LINK_LATENCY, LINK_RATE, MARK_ALWAYS, MARK_FROM,
  MAX_WINDOW, PACKET, PAYLOAD, QUEUE_CAPACITY, REPORT_GROUP, SPINES, TIMEOUT,
} from './constants';
import { Clock } from './events';
import { hostToLeaf, leafToHost, leafToSpine, PLACES, QUEUES, spineToLeaf } from './links';
import { hash, randomFrom } from './random';
import { packetsIn, RateControl } from './rateControl';
import { Recorder } from './recorder';
import { Reps } from './reps';
import type { FlowSpec, RunResult, Settings } from './types';

interface Packet {
  flow: Flow;
  number: number;
  card: number;
  size: number;
  sentAt: number;
  /** Asks the receiver to answer at once, even when reports are grouped. */
  answerNow: boolean;
  marked: boolean;
  trimmed: boolean;
  hop: number;
  spine: number;
  /** Set on a grouped report: every packet it speaks for. */
  speaksFor: Packet[] | null;
}

interface Flow extends FlowSpec {
  id: number;
  packets: number;
  sameLeaf: boolean;
  card: number;
  reps: Reps | null;
  control: RateControl | null;
  nextNew: number;
  toResend: number[];
  inFlight: number;
  outstanding: Map<number, Packet>;
  acked: Uint8Array;
  ackedCount: number;
  sending: boolean;
  finishedAt: number;
  // Receiver's side, used when reports are grouped.
  arrived: Set<number>;
  unreported: Packet[];
  unreportedBytes: number;
}

interface Queue {
  id: number;
  spine: number;
  rate: number;
  capacity: number;
  markFrom: number;
  markAlways: number;
  data: Fifo;
  /** Trimmed headers overtake data. */
  headers: Fifo;
  bytes: number;
  busy: boolean;
  leaving: Packet | null;
  leavingIsData: boolean;
}

/** First in, first out, plus taking back the newest. */
class Fifo {
  private items: Packet[] = [];
  private head = 0;
  get length() { return this.items.length - this.head; }
  add(p: Packet) { this.items.push(p); }
  takeNewest(): Packet { return this.items.pop()!; }
  take(): Packet {
    const p = this.items[this.head++];
    if (this.head > 1024) {
      this.items.splice(0, this.head);
      this.head = 0;
    }
    return p;
  }
}

/** Runs the whole network once. The same settings always give the same result, on every machine. */
export function simulate(settings: Settings): RunResult {
  const {
    flows: specs, seed, loadBalancer, rateControl, slowSpines = {}, deadSpine, groupedReports = false, freezing = true,
    trimCut = true, quickAdapt = true, cards = DEFAULT_CARDS, evenCards = false, stopAt = 40_000, record = false,
  } = settings;

  const random = randomFrom(seed * 7919);
  const drawCard = () => (random() * cards) | 0;
  const clock = new Clock();
  const recorder = record ? new Recorder() : null;
  const counts = { sent: 0, resent: 0, trimmed: 0, lost: 0, events: 0 };

  // --- Switches ---------------------------------------------------------------------------------------------------

  const queues: Queue[] = PLACES.slice(0, QUEUES).map((place, id) => {
    const spine = 'spine' in place ? place.spine : -1;
    const speed = slowSpines[spine] ?? 1;
    return {
      id, spine, rate: LINK_RATE * speed, capacity: QUEUE_CAPACITY * speed, markFrom: MARK_FROM * speed,
      markAlways: MARK_ALWAYS * speed, data: new Fifo(), headers: new Fifo(), bytes: 0, busy: false, leaving: null, leavingIsData: false,
    };
  });

  const deadFrom = deadSpine ? deadSpine.from * 1000 : Infinity;
  const deadTo = deadSpine ? deadSpine.to * 1000 : Infinity;
  const isDead = (q: Queue) => deadSpine !== undefined && q.spine === deadSpine.spine && clock.now >= deadFrom && clock.now < deadTo;

  function trim(p: Packet) {
    p.trimmed = true;
    p.size = HEADER;
    counts.trimmed++;
  }

  function enter(q: Queue, p: Packet) {
    if (isDead(q)) {
      counts.lost++;
      return;
    }
    if (p.trimmed) {
      q.headers.add(p);
    } else {
      const fits = q.bytes + p.size <= q.capacity;
      if (fits || random() < 0.5) {
        if (!fits) {
          const newest = q.data.takeNewest();
          q.bytes -= newest.size;
          trim(newest);
          q.headers.add(newest);
        }
        q.data.add(p);
        q.bytes += p.size;
      } else {
        trim(p);
        q.headers.add(p);
      }
    }
    recorder?.queue(clock.now, q.id, q.bytes);
    if (!q.busy) serve(q);
  }

  function serve(q: Queue) {
    q.leavingIsData = q.headers.length === 0;
    if (q.leavingIsData && q.data.length === 0) {
      q.busy = false;
      return;
    }
    q.busy = true;
    q.leaving = q.leavingIsData ? q.data.take() : q.headers.take();
    clock.after(q.leaving.size / q.rate, leave, q);
  }

  function leave(q: Queue) {
    const p = q.leaving!;
    if (q.leavingIsData) {
      q.bytes -= p.size;
      // Marked by what is still waiting as it leaves, which is why the mark is fresh news.
      if (q.bytes > q.markAlways || (q.bytes > q.markFrom && random() < (q.bytes - q.markFrom) / (q.markAlways - q.markFrom))) p.marked = true;
    }
    if (isDead(q)) {
      counts.lost++;
    } else {
      recorder?.hop(clock.now, q.id, p.flow.id, p.trimmed ? 2 : p.marked ? 1 : 0);
      recorder?.queue(clock.now, q.id, q.bytes);
      clock.after(LINK_LATENCY, arrive, p);
    }
    serve(q);
  }

  const deals = new Map<number, number[]>();
  function dealtSpine(sender: number, card: number): number {
    let deal = deals.get(sender);
    if (!deal) {
      deal = Array.from({ length: SPINES }, (_, i) => i);
      for (let i = SPINES - 1; i > 0; i--) {
        const j = hash(sender, i, 99) % (i + 1);
        [deal[i], deal[j]] = [deal[j], deal[i]];
      }
      deals.set(sender, deal);
    }
    return deal[card % SPINES];
  }

  /** The leaf switch hashes the card, and the sender, to a spine. So one card means different roads for different senders. */
  function chooseSpine(p: Packet): number {
    if (p.flow.spine !== undefined) return p.flow.spine;
    const sender = p.flow.id * 131 + seed;
    return evenCards ? dealtSpine(sender, p.card) : hash(sender, p.card, 7) % SPINES;
  }

  function arrive(p: Packet) {
    const { flow } = p;
    p.hop++;
    if (flow.sameLeaf) {
      if (p.hop === 1) enter(queues[leafToHost(flow.dst)], p);
      else receive(p);
    } else if (p.hop === 1) {
      p.spine = chooseSpine(p);
      enter(queues[leafToSpine((flow.src / HOSTS_PER_LEAF) | 0, p.spine)], p);
    } else if (p.hop === 2) {
      enter(queues[spineToLeaf((flow.dst / HOSTS_PER_LEAF) | 0, p.spine)], p);
    } else if (p.hop === 3) {
      enter(queues[leafToHost(flow.dst)], p);
    } else {
      receive(p);
    }
  }

  // --- Receiver ---------------------------------------------------------------------------------------------------

  function receive(p: Packet) {
    const { flow } = p;
    if (groupedReports && !p.trimmed) {
      const seenBefore = flow.arrived.has(p.number);
      if (!seenBefore) {
        flow.arrived.add(p.number);
        flow.unreportedBytes += PAYLOAD;
      }
      flow.unreported.push(p);
      const canWait = !p.marked && !p.answerNow && !seenBefore && flow.unreportedBytes < REPORT_GROUP && flow.arrived.size < flow.packets;
      if (canWait) return;
      p.speaksFor = flow.unreported;
      flow.unreported = [];
      flow.unreportedBytes = 0;
    }
    const linksBack = flow.sameLeaf ? 2 : 4;
    clock.after(linksBack * (LINK_LATENCY + HEADER / LINK_RATE), p.trimmed ? trimReport : report, p);
  }

  // --- Sender -----------------------------------------------------------------------------------------------------

  let unfinished = specs.length;
  const flows: Flow[] = specs.map((spec, id) => {
    const packets = packetsIn(spec.size);
    return {
      ...spec, id, packets, sameLeaf: ((spec.src / HOSTS_PER_LEAF) | 0) === ((spec.dst / HOSTS_PER_LEAF) | 0),
      card: (random() * 65536) | 0,
      reps: loadBalancer === 'reps' ? new Reps(drawCard, freezing) : null,
      control: rateControl ? new RateControl(trimCut, quickAdapt) : null,
      nextNew: 0, toResend: [], inFlight: 0, outstanding: new Map(), acked: new Uint8Array(packets), ackedCount: 0, sending: false, finishedAt: 0,
      arrived: new Set(), unreported: [], unreportedBytes: 0,
    };
  });

  const windowOf = (flow: Flow) => flow.control?.window ?? MAX_WINDOW;
  const queueingDelay = (p: Packet) => Math.max(0, clock.now - p.sentAt - (p.flow.sameLeaf ? BASE_RTT * 0.5 : BASE_RTT));

  function forget(flow: Flow, p: Packet): boolean {
    if (flow.outstanding.get(p.number) !== p) return false;
    flow.outstanding.delete(p.number);
    flow.inFlight -= PACKET;
    return true;
  }

  function nextToResend(flow: Flow): number {
    while (flow.toResend.length > 0) {
      const number = flow.toResend.shift()!;
      if (!flow.acked[number]) return number;
    }
    return -1;
  }

  function send(flow: Flow) {
    if (flow.sending || flow.finishedAt || flow.inFlight + PACKET > windowOf(flow)) return;
    let number = nextToResend(flow);
    const resend = number >= 0;
    if (!resend) {
      if (flow.nextNew >= flow.packets) return;
      number = flow.nextNew++;
    }
    const card = flow.reps ? flow.reps.next() : loadBalancer === 'spray' ? drawCard() : flow.card;
    if (flow.reps) recorder?.choice(clock.now, flow.id, flow.reps.guessed, flow.reps.waiting);
    const answerNow = resend || flow.nextNew >= flow.packets || flow.inFlight + 2 * PACKET > windowOf(flow);
    const p: Packet = { flow, number, card, size: PACKET, sentAt: clock.now, answerNow, marked: false, trimmed: false, hop: 0, spine: -1, speaksFor: null };
    flow.inFlight += PACKET;
    flow.outstanding.set(number, p);
    if (resend) counts.resent++;
    else counts.sent++;
    flow.sending = true;
    clock.after(PACKET / LINK_RATE, sent, p);
  }

  function sent(p: Packet) {
    p.flow.sending = false;
    recorder?.hop(clock.now, hostToLeaf(p.flow.src), p.flow.id, 0);
    clock.after(LINK_LATENCY, arrive, p);
    send(p.flow);
  }

  function report(p: Packet) {
    const { flow } = p;
    if (flow.finishedAt) return;
    let news = 0;
    for (const x of p.speaksFor ?? [p]) {
      forget(flow, x);
      if (!flow.acked[x.number]) {
        flow.acked[x.number] = 1;
        flow.ackedCount++;
        news++;
      }
    }
    // Two separate loops read the same mark. They never talk to each other.
    if (p.marked) flow.reps?.badReturn(clock.now);
    else flow.reps?.cleanReturn(p.card, clock.now);
    const delay = queueingDelay(p);
    flow.control?.report(PACKET * Math.max(1, news), p.marked, delay, flow.inFlight, clock.now);

    recorder?.report(clock.now, flow.id, p.card, p.spine, p.marked ? 1 : 0, delay);
    if (flow.ackedCount === flow.packets) {
      flow.finishedAt = clock.now;
      unfinished--;
    } else {
      send(flow);
    }
  }

  function trimReport(p: Packet) {
    const { flow } = p;
    if (flow.finishedAt) return;
    if (forget(flow, p)) flow.toResend.push(p.number);
    flow.reps?.badReturn(clock.now);
    flow.control?.trimmed(flow.inFlight, clock.now);
    recorder?.report(clock.now, flow.id, p.card, p.spine, 2, 0);
    send(flow);
  }

  function checkTimeouts(flow: Flow) {
    if (flow.finishedAt) return;
    for (const p of flow.outstanding.values()) {
      if (clock.now - p.sentAt < TIMEOUT) break;
      forget(flow, p);
      flow.toResend.push(p.number);
      flow.reps?.timeout(clock.now);
      flow.control?.timeout();
    }
    clock.after(TIMEOUT / 8, checkTimeouts, flow);
    send(flow);
  }

  // --- Run --------------------------------------------------------------------------------------------------------

  for (const { src, dst } of specs) {
    if (src === dst || Math.min(src, dst) < 0 || Math.max(src, dst) >= LEAVES * HOSTS_PER_LEAF || specs.length > HOSTS) throw new Error('These flows do not fit the network.');
  }
  for (const flow of flows) {
    clock.after(0, send, flow);
    clock.after(TIMEOUT, checkTimeouts, flow);
  }
  while (unfinished > 0 && clock.step(stopAt * 1000));
  counts.events = clock.count;

  const finished = flows.map((f) => (f.finishedAt ? f.finishedAt / 1000 : Infinity));
  return {
    slowestFlow: Math.max(...finished), finished, resendsPerPacket: counts.sent ? counts.resent / counts.sent : 0, counts,
    recording: recorder?.finish() ?? null,
  };
}
