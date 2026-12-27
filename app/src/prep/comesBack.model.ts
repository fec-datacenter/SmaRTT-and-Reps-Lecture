import type { Mark } from '../kit/Symbols';

export const ROOM = 8, MARK_ABOVE = 4, TIMEOUT = 6;

export interface Report { mark: Mark; waited: number }
export interface State { tick: number; queue: number[]; reports: Report[]; /** When the sender will notice each lost packet. */ missing: number[] }
export const EMPTY: State = { tick: 0, queue: [], reports: [], missing: [] };

/** One tick: `senders` packets arrive, one leaves. A full queue trims. A cut link loses everything, trimmed headers too. */
export function tick({ tick, queue, reports, missing }: State, senders: number, cut: boolean): State {
  queue = [...queue];
  missing = [...missing];
  const news: Report[] = [];
  for (let i = 0; i < senders; i++) {
    if (queue.length < ROOM) queue.push(queue.length);
    else if (cut) missing.push(tick + TIMEOUT);
    else news.push({ mark: 'trimmed', waited: 0 });
  }
  const waited = queue.shift();
  if (waited !== undefined) {
    if (cut) missing.push(tick + TIMEOUT);
    else news.push({ mark: queue.length > MARK_ABOVE ? 'marked' : 'clean', waited });
  }
  while (missing.length && missing[0] <= tick) {
    missing.shift();
    news.push({ mark: 'lost', waited: 0 });
  }
  return { tick: tick + 1, queue, missing, reports: [...reports, ...news].slice(-24) };
}
