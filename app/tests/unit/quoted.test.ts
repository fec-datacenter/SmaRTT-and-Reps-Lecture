import { expect, it } from 'vitest';
import * as quoted from '../../src/data/quoted';
import { csv } from '../support';

const review = (check: string, scenario: string, choice: string) => {
  const row = csv('review.csv').find(([a, b, c]) => a === check && b === scenario && c === choice)!;
  return { us: Number(row[4]), resends: Number(row[5]), cut: Number(row[6]) };
};
const lesson = (scenario: string, lb: string, control: string) => csv('lesson.csv').find(([a, b, c]) => a === scenario && b === lb && c === control)!.map(Number);

it('every quoted number equals its research file', () => {
  for (const lb of ['ecmp', 'spray', 'reps'] as const) {
    expect(quoted.healthy[lb]).toBe(lesson('healthy', lb, 'nscc')[4]);
    expect(quoted.halfSpeed[lb]).toBe(lesson('slow_half', lb, 'nscc')[4]);
  }
  const failure = (lb: string) => Number(csv('failure.csv').find(([a, b]) => a === 'bundled' && b === lb)![3]);
  expect(quoted.deadSpine).toEqual({ withoutFreezing: failure('reps_no_freezing'), withFreezing: failure('reps_freezing') });
  expect(quoted.incastWithReps.rateControlOff.us).toBe(lesson('incast16', 'reps', 'constant')[4]);
  expect(quoted.incastWithReps.rateControlOn.us).toBe(lesson('incast16', 'reps', 'nscc')[4]);

  const choices = { nothing: 'nothing', move: 'move', slowDown: 'slow_down' } as const;
  for (const [version, scenario] of [['A', 'collision'], ['B', 'incast']] as const)
    for (const [mine, theirs] of Object.entries(choices)) expect(quoted.theCase[version][mine as keyof typeof choices]).toMatchObject({ us: review('opening', scenario, theirs).us, resends: review('opening', scenario, theirs).resends });

  for (let bad = 0; bad <= 8; bad++) {
    const on = review('vote', `${bad}_of_8_half_speed`, 'nscc'), off = review('vote', `${bad}_of_8_half_speed`, 'constant');
    expect([quoted.vote.flowsCut[bad], quoted.vote.withRateControl[bad], quoted.vote.withoutRateControl[bad]], `${bad} bad`).toEqual([on.cut, on.us, off.us]);
  }

  const rules = { 'on,on': 'both_rules', 'off,on': 'no_trim_cut', 'on,off': 'no_quickadapt', 'off,off': 'neither' } as const;
  for (const [mine, theirs] of Object.entries(rules)) {
    expect(quoted.safetyNets[mine as keyof typeof rules]).toEqual({ incastResends: review('nets', 'incast_spray', theirs).resends, slowSpine: review('nets', 'slow_half_spray', theirs).us });
    expect(quoted.safetyNetsWithReps).toBe(review('nets', 'slow_half_reps', theirs).us);
  }

  const days = { 1: 'day1_slow_spine', 2: 'day2_dead_spine_ack16384', 3: 'day3_incast' } as const;
  for (const day of [1, 2, 3] as const) {
    const q = quoted.finale[day], from = (choice: string) => { const { us, resends } = review('finale', days[day], choice); return { us, resends }; };
    expect(q.move).toEqual(from('move'));
    expect(q.slowDown).toEqual(from('slow_down'));
    expect(q.stopGuessing).toEqual(from(day === 2 ? 'stop_guessing' : 'move'));
  }
});
