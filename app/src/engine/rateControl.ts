import { BASE_RTT, MAX_WINDOW, PACKET, PAYLOAD, TARGET_DELAY } from './constants';

const DELAY_WEIGHT = 0.0125;
const MAX_CUT = 0.5;
const CUT_STRENGTH = 0.8;

// Growth, scaled to this network's speed and round-trip time as in the UE simulator.
const SCALE = 116_856 / 150_000;
const PROPORTIONAL = (4 * 4086 * SCALE * (TARGET_DELAY / 12_000)) / TARGET_DELAY;
const FAIR = 5 * 4086 * SCALE;
const FAST = 0.25 * SCALE;
const STEADY = 0.15 * 4086 * SCALE;
const QUEUE_IS_EMPTY = 1000;

/**
 * SMaRTT, in the form UE standardised as NSCC: how much may be in flight? One window for all paths.
 *
 *              delay low                     delay high
 *   clean      grow                          grow gently
 *   marked     leave the window alone        cut, if the average delay is high too
 *
 * Trims skip that vote: each takes one packet off the window (trim cut), and heavy loss sets the window
 * to what actually got through (QuickAdapt).
 */
export class RateControl {
  window = MAX_WINDOW;
  private averageDelay = 0;
  private lastCut = 0;

  private growth = 0;
  private sinceGrowth = 0;
  private lastSteady = 0;
  private emptyRun = 0;
  private fast = false;

  private delivered = 0;
  private intervalEnds = 0;
  private lostInInterval = false;
  private ignored = 0;
  private toIgnore = 0;

  constructor(private trimCut: boolean, private quickAdapt: boolean) {}

  report(bytes: number, marked: boolean, delay: number, inFlight: number, now: number) {
    this.observe(delay, marked);
    this.delivered += bytes;
    this.sinceGrowth += bytes;
    this.ignored += bytes;
    if (this.adapted(false, marked, delay, inFlight, now)) return;

    const high = delay >= TARGET_DELAY;
    if (!marked && high) this.growth += FAIR * bytes;
    else if (!marked) this.grow(bytes, delay);
    else if (high) this.cut(now);

    this.clamp();
    if (this.sinceGrowth > 8 * PACKET || now - this.lastSteady > BASE_RTT) {
      this.window += this.growth / this.window;
      if (now - this.lastSteady >= BASE_RTT) {
        this.window += STEADY;
        this.lastSteady = now;
      }
      this.growth = 0;
      this.sinceGrowth = 0;
    }
    this.clamp();
  }

  trimmed(inFlight: number, now: number) {
    this.ignored += PACKET;
    this.observe(BASE_RTT, true);
    this.lostInInterval = true;
    if (!this.adapted(true, true, 0, inFlight, now) && this.trimCut) this.window -= PACKET;
    this.clamp();
  }

  timeout() {
    this.window -= PACKET;
    this.clamp();
  }

  private grow(bytes: number, delay: number) {
    if (delay < QUEUE_IS_EMPTY) {
      this.emptyRun += bytes;
      if (this.emptyRun > this.window || this.fast) {
        this.window += bytes * FAST;
        this.fast = true;
        return;
      }
    } else {
      this.emptyRun = 0;
    }
    this.fast = false;
    this.growth += PROPORTIONAL * bytes * (TARGET_DELAY - delay);
  }

  /** The vote: only a high average over all paths cuts the window, at most once per round trip. */
  private cut(now: number) {
    this.fast = false;
    this.emptyRun = 0;
    if (this.averageDelay <= TARGET_DELAY || now - this.lastCut <= BASE_RTT) return;
    const excess = (this.averageDelay - TARGET_DELAY) / this.averageDelay;
    this.window *= Math.max(MAX_CUT, 1 - CUT_STRENGTH * excess);
    this.lastCut = now;
  }

  private observe(delay: number, marked: boolean) {
    // Late but unmarked means the queue has already drained, so it counts as a short delay.
    const sample = !marked && delay > TARGET_DELAY ? BASE_RTT * 0.25 : delay;
    this.averageDelay += DELAY_WEIGHT * (sample - this.averageDelay);
  }

  private adapted(loss: boolean, bad: boolean, delay: number, inFlight: number, now: number): boolean {
    if (!this.quickAdapt) return false;
    let handled = false;
    if (this.ignored < this.toIgnore && bad) {
      handled = true; // still hearing about packets sent before the last jump
    } else if (now > this.intervalEnds) {
      const severe = this.lostInInterval || loss || delay > 4 * TARGET_DELAY;
      if (this.intervalEnds !== 0 && severe && this.delivered < MAX_WINDOW / 8) {
        this.window = Math.max(this.delivered, PACKET);
        this.toIgnore = inFlight;
        this.ignored = 0;
        this.lostInInterval = false;
        handled = true;
      }
      this.delivered = 0;
      this.intervalEnds = now + BASE_RTT + TARGET_DELAY;
    }
    if (handled) {
      this.growth = 0;
      this.sinceGrowth = 0;
    }
    return handled;
  }

  private clamp() {
    this.window = Math.min(MAX_WINDOW, Math.max(PACKET, this.window));
  }
}

export const packetsIn = (bytes: number) => Math.ceil(bytes / PAYLOAD);
