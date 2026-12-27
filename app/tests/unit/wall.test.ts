import { expect, it } from 'vitest';
import { WALL_CARDS, WALL_FROM, wallDays } from '../../src/data/scenarios';
import { simulate } from '../../src/engine/simulate';
import { Kind } from '../../src/engine/types';

/** For every sender: how many of its 16 rows look bad (more than half not clean), and how many stay silent. */
function rowsPerSender(day: keyof typeof wallDays, variant: number) {
  const settings = wallDays[day](variant);
  const { reports } = simulate({ ...settings, record: true }).recording!;
  const seen = settings.flows.map(() => Array.from({ length: WALL_CARDS }, () => ({ all: 0, notClean: 0 })));
  reports.time.forEach((t, i) => {
    if (t < WALL_FROM) return;
    const row = seen[reports.flow[i]][reports.card[i]];
    row.all++;
    if (reports.kind[i] !== Kind.clean) row.notClean++;
  });
  return seen.map((rows) => ({ silent: rows.filter((r) => r.all === 0).length, bad: rows.filter((r) => r.notClean > r.all / 2).length }));
}

// A wall is honest only if a healthy network looks clean to (nearly) every sender.
for (const variant of [1, 2, 3]) {
  it(`healthy, slow and dead walls look the way we teach them (variant ${variant})`, () => {
    const share = (day: keyof typeof wallDays, bad: number, silent: number) => {
      const senders = rowsPerSender(day, variant);
      return senders.filter((s) => s.bad === bad && s.silent === silent).length / senders.length;
    };
    expect(share('healthy', 0, 0)).toBeGreaterThanOrEqual(0.9);
    expect(share('slowSpine', 2, 0)).toBeGreaterThanOrEqual(0.9);
    expect(share('deadSpine', 0, 2)).toBeGreaterThanOrEqual(0.9);
  });

  it(`in an incast every row that answers is bad (variant ${variant})`, () => {
    const senders = rowsPerSender('incast', variant);
    expect(senders.filter((s) => s.bad + s.silent >= 15 && s.silent <= 1).length / senders.length).toBeGreaterThanOrEqual(0.8);
  });
}
