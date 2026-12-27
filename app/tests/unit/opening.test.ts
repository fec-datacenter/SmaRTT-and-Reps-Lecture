import { expect, it } from 'vitest';
import { theCase } from '../../src/data/scenarios';
import { simulate } from '../../src/engine/simulate';
import { Kind, type Recording } from '../../src/engine/types';
import { csv } from '../support';

const quoted = (version: string, choice: string) => {
  const row = csv('review.csv').find(([check, scenario, c]) => check === 'opening' && scenario === version && c === choice)!;
  return { us: Number(row[4]), resends: Number(row[5]) };
};

function heardByFirstSender({ reports }: Recording) {
  let empty = 0, marked = 0, delivered = 0, delay = 0;
  reports.time.forEach((t, i) => {
    if (reports.flow[i] !== 0 || t < 20 || t > 120) return;
    if (reports.kind[i] === Kind.trimmed) return void empty++;
    delivered++;
    delay += reports.delay[i];
    if (reports.kind[i] === Kind.marked) marked++;
  });
  return { empty: empty / (empty + delivered), marked: marked / delivered, delay: delay / delivered };
}

it('both versions of the case sound alike to the sender', () => {
  const a = heardByFirstSender(simulate({ ...theCase.A.nothing, record: true }).recording!);
  const b = heardByFirstSender(simulate({ ...theCase.B.nothing, record: true }).recording!);
  expect(a.marked).toBeGreaterThan(0.98);
  expect(b.marked).toBeGreaterThan(0.98);
  expect(Math.abs(a.empty - b.empty)).toBeLessThan(0.08);
  expect(Math.abs(a.delay - b.delay)).toBeLessThan(0.5);
});

for (const [seat, version] of [['A', 'collision'], ['B', 'incast']] as const)
  for (const [mine, choice] of [['nothing', 'nothing'], ['move', 'move'], ['slowDown', 'slow_down']] as const)
    it(`${version}, ${choice}: close to HTSIM`, () => {
      const run = simulate(theCase[seat][mine]);
      const { us, resends } = quoted(version, choice);
      expect(Math.abs(run.slowestFlow / us - 1)).toBeLessThan(0.07);
      expect(Math.abs(run.resendsPerPacket - resends)).toBeLessThan(0.15);
    });
