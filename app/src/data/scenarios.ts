import type { FlowSpec, Settings } from '../engine/types';
import { pairsAcrossRacks } from '../engine/traffic';

/** HTSIM's traffic pattern 4, which comes closest to the quoted numbers. The order counts: a flow's place decides its roads. */
const PAIRS = [
  [8, 22], [5, 20], [19, 1], [20, 26], [26, 18], [13, 29], [6, 25], [10, 6], [22, 3], [29, 28], [14, 13], [18, 11], [28, 24], [21, 4], [25, 14], [11, 0], [16, 9], [7, 17], [1, 30], [30, 8], [17, 15], [27, 31], [0, 5], [24, 7], [2, 16], [4, 12], [31, 21], [12, 10], [23, 19], [3, 27], [9, 2], [15, 23],
];
export const everyoneSends: FlowSpec[] = PAIRS.map(([src, dst]) => ({ src, dst, size: 8_000_000 }));
export const sixteenToOne: FlowSpec[] = Array.from({ length: 16 }, (_, i) => ({ src: 16 + i, dst: 0, size: 2_000_000 }));

const usual = { seed: 4, rateControl: true } as const;

export const network: Record<'oneRoad' | 'everyRoad' | 'everyRoadOneSlow' | 'reps', Settings> = {
  oneRoad: { ...usual, flows: everyoneSends, loadBalancer: 'ecmp' },
  everyRoad: { ...usual, flows: everyoneSends, loadBalancer: 'spray' },
  everyRoadOneSlow: { ...usual, flows: everyoneSends, loadBalancer: 'spray', slowSpines: { 0: 0.5 } },
  reps: { ...usual, flows: everyoneSends, loadBalancer: 'reps' },
};

// --- The case ---------------------------------------------------------------------------------------------------------

const threeSenders = (receivers: number[], spines: number[]): FlowSpec[] => receivers.map((dst, i) => ({ src: 8 + i, dst, size: 4_000_000, spine: spines[i] }));

/** Moving gives each flow its own spine. In B the flows start apart already, so moving gives them three other ones. */
function versionOf(receivers: number[], startOn: number[], moveTo: number[]) {
  const base = { seed: 1, loadBalancer: 'ecmp', rateControl: false } as const;
  return {
    nothing: { ...base, flows: threeSenders(receivers, startOn) },
    move: { ...base, flows: threeSenders(receivers, moveTo) },
    slowDown: { ...base, flows: threeSenders(receivers, startOn), rateControl: true },
  } satisfies Record<string, Settings>;
}
export const theCase = {
  A: versionOf([16, 17, 18], [2, 2, 2], [2, 4, 5]),
  B: versionOf([0, 0, 0], [2, 4, 5], [1, 3, 6]),
};

// --- The walls --------------------------------------------------------------------------------------------------------

export const WALL_CARDS = 16;
/** Walls show what arrives from this time on, in microseconds. */
export const WALL_FROM = 100;

/**
 * Cards dealt evenly and only 20 hosts sending. With random cards and a busy network, a healthy wall shows more
 * bad rows than a broken one, because cards crowd onto the same road by chance.
 */
const wall = (variant: number, day: Partial<Settings>): Settings => ({
  flows: pairsAcrossRacks(variant, 5, 8_000_000), seed: variant, loadBalancer: 'spray', rateControl: true, cards: WALL_CARDS, evenCards: true, stopAt: 500, ...day,
});
export const wallDays = {
  healthy: (variant: number) => wall(variant, {}),
  slowSpine: (variant: number) => wall(variant, { slowSpines: { 0: 0.25 } }),
  deadSpine: (variant: number) => wall(variant, { deadSpine: { spine: 0, from: 0, to: 40_000 }, groupedReports: true }),
  incast: (variant: number) => wall(variant, { flows: sixteenToOne }),
};

// --- Silence and the cliffhanger --------------------------------------------------------------------------------------

export const SPINE_DIES_AT = 100;
const silent: Settings = { ...usual, flows: everyoneSends, loadBalancer: 'reps', groupedReports: true, deadSpine: { spine: 0, from: SPINE_DIES_AT, to: 40_000 } };
export const silence: Record<'guessing' | 'freezing', Settings> = {
  guessing: { ...silent, freezing: false },
  freezing: { ...silent, freezing: true },
};
export const everyoneToOne: Record<'on' | 'off', Settings> = {
  on: { ...usual, flows: sixteenToOne, loadBalancer: 'reps' },
  off: { ...usual, flows: sixteenToOne, loadBalancer: 'reps', rateControl: false },
};

// --- Two safety nets --------------------------------------------------------------------------------------------------

export const safetyNet = (trimCut: boolean, quickAdapt: boolean): Record<'incast' | 'slowSpine', Settings> => ({
  incast: { ...usual, flows: sixteenToOne, loadBalancer: 'spray', trimCut, quickAdapt },
  slowSpine: { ...network.everyRoadOneSlow, trimCut, quickAdapt },
});
