import { expect, it } from 'vitest';
import { combination, runQueue } from '../../src/class/session2/queue';

it('one queue shows all four combinations, in the order we teach them', () => {
  const seen = runQueue().map(combination).filter((c, i, all) => c !== all[i - 1]);
  expect(seen).toEqual(['clear', 'starting', 'full', 'draining', 'clear']);
});
