import { describe, expect, it } from 'vitest';
import { simulate as reference } from '../../../research/browser-spike/sim.mjs';
import { simulate } from '../../src/engine/simulate';
import type { Settings } from '../../src/engine/types';
import { trafficPattern } from '../support';

/** The model was rewritten from the test version that was compared with HTSIM. Every switch must behave identically. */
const cases: [string, Partial<Settings>, Record<string, unknown>][] = [
  ['ECMP, fixed window', { loadBalancer: 'ecmp', rateControl: false }, { lb: 'ecmp', cc: 'constant' }],
  ['ECMP', { loadBalancer: 'ecmp' }, { lb: 'ecmp' }],
  ['spraying, slow spine', { loadBalancer: 'spray', slowSpines: { 0: 0.5 } }, { lb: 'spray', slow: { 0: 0.5 } }],
  ['spraying, slow spine, neither safety net', { loadBalancer: 'spray', slowSpines: { 0: 0.25 }, trimCut: false, quickAdapt: false }, { lb: 'spray', slow: { 0: 0.25 }, noTrimCut: true, noQA: true }],
  ['REPS', {}, {}],
  ['REPS, dead spine, grouped reports', { groupedReports: true, deadSpine: { spine: 0, from: 100, to: 40_000 } }, { bundle: 16384, fail: { spine: 0, from: 1e5, to: 4e7 } }],
  ['REPS, spine dead for a while, no freezing', { freezing: false, deadSpine: { spine: 2, from: 50, to: 300 } }, { freeze: false, fail: { spine: 2, from: 5e4, to: 3e5 } }],
  ['16 even cards, stopped early', { loadBalancer: 'spray', cards: 16, evenCards: true, stopAt: 500 }, { lb: 'spray', paths: 16, evenCards: true, tmax: 5e5 }],
];

describe('the model equals the reference version exactly', () => {
  for (const kind of ['perm', 'incast'] as const)
    for (const [name, mine, theirs] of cases)
      it(`${name} (${kind})`, () => {
        const flows = trafficPattern(kind, 4);
        const a = simulate({ flows, seed: 4, loadBalancer: 'reps', rateControl: true, record: true, ...mine });
        const b = reference({ flows, seed: 4, log: true, ...theirs });
        expect(a.slowestFlow).toBe(b.us);
        expect(a.counts).toEqual({ sent: b.st.sent, resent: b.st.rtx, trimmed: b.st.trims, lost: b.st.lost, events: b.events });
        expect(a.recording!.reports.time.length).toBe(b.LOG.length / 6);
        expect(a.recording!.hops.time.length).toBe(b.SEG.length / 4);
        expect(a.recording!.queues.time.length).toBe(b.QL.length / 3);
      });
});
