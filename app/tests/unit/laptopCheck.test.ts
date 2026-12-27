import { expect, it } from 'vitest';
import { CHECK_RUNS } from '../../src/data/laptopCheck';
import { simulate } from '../../src/engine/simulate';

it('the laptop check knows the right answers', () => {
  const answers = CHECK_RUNS.map(({ settings }) => simulate(settings)).map((r) => ({ events: r.counts.events, slowestFlow: r.slowestFlow }));
  expect(CHECK_RUNS.map(({ events, slowestFlow }) => ({ events, slowestFlow }))).toEqual(answers);
});
