import { expect, it } from 'vitest';
import { EMPTY, ROOM, tick, type State } from '../../src/prep/comesBack.model';

const run = (state: State, ticks: number, senders: number, cut = false) => {
  for (let i = 0; i < ticks; i++) state = tick(state, senders, cut);
  return state;
};
const marks = (s: State) => new Set(s.reports.map((r) => r.mark));

it('one sender hears only clean reports, however long it runs', () => {
  expect(marks(run(EMPTY, 200, 1))).toEqual(new Set(['clean']));
});

it('more senders bring marks first, then empty returns', () => {
  const order = run(EMPTY, 12, 2).reports.map((r) => r.mark);
  expect(order[0]).toBe('clean');
  expect(order.indexOf('marked')).toBeGreaterThan(0);
  expect(order.indexOf('trimmed')).toBeGreaterThan(order.indexOf('marked'));
});

it('a cut link lets nothing through, and the sender notices late', () => {
  const full = run(EMPTY, 12, 4);
  expect(full.queue.length).toBeLessThanOrEqual(ROOM);
  const early = run({ ...full, reports: [] }, 5, 4, true);
  expect(early.reports).toEqual([]);
  expect(marks(run(early, 10, 4, true))).toEqual(new Set(['lost']));
});
