import { expect, it } from 'vitest';
import { CASES, GROUPS, WEAK } from './cases';

it('covers all 108 cases, each in exactly one group', () => {
  expect(CASES).toHaveLength(108);
  expect(new Set(CASES.map((c) => c.name)).size).toBe(108);
  for (const { name } of CASES) expect(Object.values(GROUPS).filter((g) => g.test(name)), name).toHaveLength(1);
});

it('has only the seven known weak spots', () => {
  expect(Object.keys(WEAK)).toHaveLength(7);
  for (const name of Object.keys(WEAK)) expect(CASES.some((c) => c.name === name), name).toBe(true);
});
