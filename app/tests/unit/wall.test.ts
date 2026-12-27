import { expect, it } from 'vitest';
import { read, wallsOf } from '../../src/class/session2/wall';
import { wallDays } from '../../src/data/scenarios';
import { simulate } from '../../src/engine/simulate';

function rowsPerSender(day: keyof typeof wallDays, variant: number) {
  const settings = wallDays[day](variant);
  return wallsOf(simulate({ ...settings, record: true }), settings.flows.length).map(read);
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
