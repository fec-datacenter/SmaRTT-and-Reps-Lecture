import { FREEZE_TIME } from './constants';

const SLOTS = 8;
const CARDS_TRIED_AFTER_THAW = 16;

/**
 * REPS: which card should the next packet carry?
 * A card that came back clean goes into a small ring and is used once more. A marked card is simply not kept.
 * With nothing to reuse, draw at random. After a timeout, stop drawing and go round the cards already known (freezing).
 */
export class Reps {
  private ring = Array.from({ length: SLOTS }, () => ({ card: 0, unused: false }));
  private head = 0;
  private filled = 0;
  private unused = 0;
  private frozen = false;
  private thawAt = 0;
  private turn = 0;
  private toTry = 0;
  /** Was the last card a random guess? */
  guessed = false;

  constructor(private draw: () => number, private freezing: boolean) {}

  /** Good cards waiting to be reused. */
  get waiting() { return this.frozen ? this.filled : this.unused; }

  next(): number {
    const known = this.fromRing();
    this.guessed = known < 0;
    return this.guessed ? this.draw() : known;
  }

  private fromRing(): number {
    if (this.toTry > 0) {
      this.toTry--;
      return -1;
    }
    if (this.frozen) {
      if (this.filled === 0) return -1;
      return this.use(this.turn++ % this.filled);
    }
    if (this.unused === 0) return -1;
    let slot = (this.head - this.unused + SLOTS) % SLOTS;
    for (let k = 0; k < SLOTS && !this.ring[slot].unused; k++) slot = (slot + 1) % SLOTS;
    return this.use(slot);
  }

  cleanReturn(card: number, now: number) {
    this.maybeThaw(now);
    const slot = this.ring[this.head];
    if (!slot.unused) this.unused++;
    slot.card = card;
    slot.unused = true;
    this.head = (this.head + 1) % SLOTS;
    this.filled = Math.min(SLOTS, this.filled + 1);
  }

  /** Marked or trimmed: the card is forgotten. */
  badReturn(now: number) {
    this.maybeThaw(now);
  }

  timeout(now: number) {
    if (this.freezing && !this.frozen && this.toTry === 0) {
      this.frozen = true;
      this.thawAt = now + FREEZE_TIME;
    }
    this.maybeThaw(now);
  }

  private use(slot: number): number {
    const s = this.ring[slot];
    if (s.unused) {
      s.unused = false;
      this.unused--;
    }
    return s.card;
  }

  private maybeThaw(now: number) {
    if (!this.frozen || now <= this.thawAt) return;
    this.frozen = false;
    this.filled = this.unused = 0;
    for (const s of this.ring) s.unused = false;
    this.toTry = CARDS_TRIED_AFTER_THAW;
  }
}
