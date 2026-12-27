// Compares the browser model with HTSIM on the same traffic. Usage: node check.mjs [regex on case names]   (all cases: about 2 minutes; run parts in parallel)
import fs from 'fs'; import { simulate } from './sim.mjs';
const here = new URL('../htsim/', import.meta.url);
const traffic = f => fs.readFileSync(new URL(`traffic/${f}`, here), 'utf8').split('\n').map(l => l.match(/(\d+)->(\d+).*size (\d+)/)).filter(Boolean).map(m => ({ src: +m[1], dst: +m[2], size: +m[3] }));
const csv = f => fs.readFileSync(new URL(f, here), 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
const slow = { slow_half: { 0: .5 }, slow_quarter: { 0: .25 } }, cases = [];
for (const [file, bundle] of [['lesson.csv', 0], ['lesson_bundled_acks.csv', 16384]]) for (const c of csv(file))
  cases.push([`${bundle ? 'bundled' : 'per-packet'} ${c[0]} ${c[1]} ${c[2]}`, +c[4], c[0] === 'incast16' ? 'incast' : 'perm', { bundle, lb: c[1], cc: c[2] === 'constant' ? 'constant' : 'nscc', slow: slow[c[0]] ?? {}, noQA: /quickadapt|neither/.test(c[2]), noTrimCut: /trimcut|neither/.test(c[2]) }]);
for (const c of csv('failure.csv')) cases.push([`${c[0]} dead_spine ${c[1]}`, +c[3], 'perm', { bundle: c[0] === 'bundled' ? 16384 : 0, lb: c[1] === 'spray' ? 'spray' : 'reps', freeze: c[1] !== 'reps_no_freezing', fail: { spine: 0, from: 1e5, to: 4e7 } }]);
// Two safety nets and the vote slider, from review.csv (columns: check, scenario, choice, seeds, slowest flow, ...)
for (const c of csv('review.csv')) {
  const rules = { noTrimCut: /no_trim_cut|neither/.test(c[2]), noQA: /no_quickadapt|neither/.test(c[2]) };
  if (c[0] === 'nets') cases.push([`nets ${c[1]} ${c[2]}`, +c[4], c[1].startsWith('incast') ? 'incast' : 'perm', { lb: c[1].endsWith('reps') ? 'reps' : 'spray', slow: c[1].startsWith('slow') ? { 0: .5 } : {}, ...rules }]);
  if (c[0] === 'vote') cases.push([`vote ${c[1]} ${c[2]}`, +c[4], 'perm', { lb: 'spray', cc: c[2], slow: Object.fromEntries(Array.from({ length: +c[1][0] }, (_, i) => [i, .5])) }]);
}
const only = process.argv[2]; let near = 0, n = 0;
for (const [name, ref, kind, o] of cases) {
  if (only && !new RegExp(only).test(name)) continue;
  const us = [1, 2, 3, 4, 5].map(seed => simulate({ ...o, seed, flows: traffic(`${kind}_${seed}.cm`) }).us).sort((a, b) => a - b)[2], d = (us / ref - 1) * 100;
  n++; if (Math.abs(d) <= 7) near++; console.log(name.padEnd(48), `HTSIM ${ref}`.padEnd(12), `browser ${us.toFixed(0)}`.padEnd(14), `${d.toFixed(0)}%`);
}
console.log(`${near} of ${n} within 7%`);
