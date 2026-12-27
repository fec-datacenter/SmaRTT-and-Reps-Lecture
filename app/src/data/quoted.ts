/** Results from HTSIM, the UE simulator: medians of five traffic patterns (two for the case). A test compares each with its CSV file. */
export const healthy = { ecmp: 1991, spray: 675, reps: 672 };
export const halfSpeed = { ecmp: 2635, spray: 973, reps: 673 };
export const deadSpine = { withoutFreezing: 1557, withFreezing: 1020 };
export const incastWithReps = { rateControlOff: { us: 3203, resends: 14.8 }, rateControlOn: { us: 2628, resends: 0.09 } };

export type CaseChoice = 'nothing' | 'move' | 'slowDown';
export const theCase: Record<'A' | 'B', Record<CaseChoice, { us: number; resends: number }>> = {
  A: { nothing: { us: 1013, resends: 1.91 }, move: { us: 335, resends: 0 }, slowDown: { us: 997, resends: 0.02 } },
  B: { nothing: { us: 1013, resends: 1.95 }, move: { us: 1014, resends: 2.01 }, slowDown: { us: 994, resends: 0.02 } },
};

/** By number of half-speed spines, 0 to 8, while spraying. */
export const vote = {
  flowsCut: [0, 0, 0, 0.03, 0.31, 0.53, 0.59, 0.72, 0.72],
  withRateControl: [675, 973, 1169, 1195, 1242, 1289, 1434, 1391, 1397],
  withoutRateControl: [675, 737, 811, 908, 986, 1054, 1138, 1196, 1235],
};

/** Keys: is the trim cut on, is QuickAdapt on. */
export const safetyNets = {
  'on,on': { incastResends: 0.09, slowSpine: 973 },
  'off,on': { incastResends: 0.15, slowSpine: 746 },
  'on,off': { incastResends: 0.09, slowSpine: 973 },
  'off,off': { incastResends: 0.63, slowSpine: 746 },
};
export const safetyNetsWithReps = 673;

export type Answer = 'move' | 'slowDown' | 'stopGuessing';
export const finale: Record<1 | 2 | 3, Record<Answer, { us: number; resends: number }>> = {
  1: { move: { us: 677, resends: 0 }, slowDown: { us: 1368, resends: 0.06 }, stopGuessing: { us: 677, resends: 0 } },
  2: { move: { us: 1557, resends: 0.06 }, slowDown: { us: 8719, resends: 0.1 }, stopGuessing: { us: 1020, resends: 0.01 } },
  3: { move: { us: 3203, resends: 14.79 }, slowDown: { us: 2638, resends: 0.09 }, stopGuessing: { us: 3203, resends: 14.79 } },
};
