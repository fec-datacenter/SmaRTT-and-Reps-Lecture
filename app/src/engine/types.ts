export interface FlowSpec {
  src: number;
  dst: number;
  size: number;
  /** Pins every packet of this flow to one spine, whatever its card says. */
  spine?: number;
}

/** ecmp: one card per flow. spray: a random card per packet. reps: reuse cards that came back clean. */
export type LoadBalancer = 'ecmp' | 'spray' | 'reps';

export interface Settings {
  flows: FlowSpec[];
  seed: number;
  loadBalancer: LoadBalancer;
  /** SMaRTT/NSCC. Off means a fixed window. */
  rateControl: boolean;
  /** Speed of a spine as a share of full speed, e.g. { 0: 0.5 }. */
  slowSpines?: Record<number, number>;
  /** All packets through this spine are lost between these times, in microseconds. */
  deadSpine?: { spine: number; from: number; to: number };
  /** One report for about four clean packets, instead of one each. */
  groupedReports?: boolean;
  /** REPS: after a timeout, stop trying new cards. On unless switched off. */
  freezing?: boolean;
  /** Rate control: shrink the window by one packet per trimmed packet. On unless switched off. */
  trimCut?: boolean;
  /** Rate control: after heavy loss, set the window to what got through. On unless switched off. */
  quickAdapt?: boolean;
  /** How many different cards a sender uses. */
  cards?: number;
  /** Deals each sender's cards evenly over the spines. Only for the 16-card wall. */
  evenCards?: boolean;
  /** Stop at this time, in microseconds, even if flows are unfinished. */
  stopAt?: number;
  /** Keep what is needed to draw the run. */
  record?: boolean;
}

export const Kind = { clean: 0, marked: 1, trimmed: 2 } as const;
export type Kind = (typeof Kind)[keyof typeof Kind];

/** Everything needed to draw a run. Columns of equal length, sorted by time; times in microseconds. */
export interface Recording {
  /** A packet starts crossing a link. It arrives one link latency later. */
  hops: { time: Float32Array; link: Uint8Array; flow: Uint8Array; kind: Uint8Array };
  /** Bytes waiting in a queue, each time that changes. */
  queues: { time: Float32Array; queue: Uint8Array; bytes: Float32Array };
  /** Reports back at a sender. Delay is time spent in queues, in microseconds. */
  reports: { time: Float32Array; flow: Uint8Array; card: Uint16Array; spine: Int8Array; kind: Uint8Array; delay: Float32Array };
  /** Cards REPS picked: a random guess or a known good card, and how many good cards still wait in its box. */
  choices: { time: Float32Array; flow: Uint8Array; guessed: Uint8Array; waiting: Uint8Array };
}

export interface RunResult {
  /** When the slowest flow finished, in microseconds. Infinity if one never did. */
  slowestFlow: number;
  finished: number[];
  resendsPerPacket: number;
  counts: { sent: number; resent: number; trimmed: number; lost: number; events: number };
  recording: Recording | null;
}
