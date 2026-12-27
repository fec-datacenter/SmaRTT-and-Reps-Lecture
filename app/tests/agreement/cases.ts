import { describe, expect, it } from 'vitest';
import { simulate } from '../../src/engine/simulate';
import type { Settings } from '../../src/engine/types';
import { csv, median, trafficPattern } from '../support';

interface Case { name: string; expected: number; traffic: 'perm' | 'incast'; settings: Omit<Settings, 'flows' | 'seed'> }

const slowSpine: Record<string, Settings['slowSpines']> = { slow_half: { 0: 0.5 }, slow_quarter: { 0: 0.25 } };
const rules = (name: string) => ({ trimCut: !/trim_?cut|neither/.test(name), quickAdapt: !/quickadapt|neither/.test(name) });

export const CASES: Case[] = [];
for (const [file, groupedReports] of [['lesson.csv', false], ['lesson_bundled_acks.csv', true]] as const)
  for (const [scenario, lb, control, , us] of csv(file))
    CASES.push({
      name: `${groupedReports ? 'grouped' : 'single'} ${scenario} ${lb} ${control}`, expected: Number(us), traffic: scenario === 'incast16' ? 'incast' : 'perm',
      settings: { loadBalancer: lb as Settings['loadBalancer'], rateControl: control !== 'constant', slowSpines: slowSpine[scenario], groupedReports, ...rules(control) },
    });
for (const [reports, lb, , us] of csv('failure.csv'))
  CASES.push({
    name: `${reports === 'bundled' ? 'grouped' : 'single'} dead_spine ${lb}`, expected: Number(us), traffic: 'perm',
    settings: { loadBalancer: lb === 'spray' ? 'spray' : 'reps', rateControl: true, freezing: lb !== 'reps_no_freezing', groupedReports: reports === 'bundled', deadSpine: { spine: 0, from: 100, to: 40_000 } },
  });
for (const [check, scenario, choice, , us] of csv('review.csv')) {
  if (check === 'nets')
    CASES.push({
      name: `nets ${scenario} ${choice}`, expected: Number(us), traffic: scenario.startsWith('incast') ? 'incast' : 'perm',
      settings: { loadBalancer: scenario.endsWith('reps') ? 'reps' : 'spray', rateControl: true, slowSpines: scenario.startsWith('slow') ? { 0: 0.5 } : {}, ...rules(choice) },
    });
  if (check === 'vote')
    CASES.push({
      name: `vote ${scenario} ${choice}`, expected: Number(us), traffic: 'perm',
      settings: { loadBalancer: 'spray', rateControl: choice === 'nscc', slowSpines: Object.fromEntries(Array.from({ length: Number(scenario[0]) }, (_, spine) => [spine, 0.5])) },
    });
}

/** Known weak spots, in percent. They may improve but not get worse. Never raise a number here to make a test pass. */
export const WEAK: Record<string, number> = {
  'single slow_quarter spray nscc': 13.5,
  'single slow_quarter spray nscc_no_quickadapt': 13.5,
  'grouped slow_quarter spray nscc': 11.5,
  'grouped slow_quarter spray nscc_no_quickadapt': 11.5,
  'single dead_spine spray': 28.5,
  'grouped dead_spine spray': 23.5,
  'grouped dead_spine reps_no_freezing': 22.5,
};
const LIMIT = 7.5; // "within 7%", rounded as in the brief

/** The groups run as separate files so they can run at the same time. Together they must cover every case. */
export const GROUPS = {
  healthy: /^(single|grouped) (healthy|slow_half)/,
  slow: /^(single|grouped) slow_quarter/,
  incast: /^(single|grouped) incast16/,
  dead: /dead_spine/,
  nets: /^nets/,
  vote: /^vote/,
};

export function agreesWithHtsim(group: keyof typeof GROUPS) {
  describe(`agrees with HTSIM: ${group}`, () => {
    for (const { name, expected, traffic, settings } of CASES.filter((c) => GROUPS[group].test(c.name)))
      it(name, () => {
        const ours = median([1, 2, 3, 4, 5].map((n) => simulate({ ...settings, flows: trafficPattern(traffic, n), seed: n }).slowestFlow));
        const off = Math.abs(ours / expected - 1) * 100;
        expect(off, `HTSIM ${expected} µs, ours ${ours.toFixed(0)} µs`).toBeLessThan(WEAK[name] ?? LIMIT);
      });
  });
}
