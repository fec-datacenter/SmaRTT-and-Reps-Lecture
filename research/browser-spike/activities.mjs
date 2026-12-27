// Do the three riskiest class activities work as designed? Usage: node activities.mjs   (a few seconds)
import { simulate } from './sim.mjs';
const median = v => v.sort((a, b) => a - b)[v.length >> 1];
const heard = (r, id, from, to) => { let n = 0, empty = 0, marked = 0, q = 0; for (let i = 0; i < r.LOG.length; i += 6) if (r.LOG[i + 1] === id && r.LOG[i] >= from && r.LOG[i] < to) { n++; if (r.LOG[i + 4] === 2) empty++; else { marked += r.LOG[i + 4]; q += r.LOG[i + 5]; } } return `${(100 * empty / n).toFixed(0)}% empty, ${(100 * marked / (n - empty)).toFixed(0)}% of the rest marked, ${(q / (n - empty)).toFixed(1)} us in queue`; };

console.log('1. THE CASE: same three senders. A = different receivers, one unlucky shared road. B = one receiver.');
const A = [0, 1, 2].map(i => ({ src: 8 + i, dst: 16 + i, size: 4e6 })), I = [0, 1, 2].map(i => ({ src: 8 + i, dst: 0, size: 4e6 }));
let sb = 1; while (new Set(simulate({ flows: I.map(f => ({ ...f, size: 4096 })), lb: 'ecmp', cc: 'constant', seed: sb }).sp).size < 3) sb++;
for (const [name, flows, seed] of [['A collision', A, 20], ['B incast', I, sb]]) {
  console.log(`  ${name}: sender 1 hears`, heard(simulate({ flows, lb: 'ecmp', cc: 'constant', seed, log: true }), 0, 2e4, 1.2e5));
  for (const [act, o] of [['do nothing', { lb: 'ecmp', cc: 'constant' }], ['move', { lb: 'rehash', cc: 'constant' }], ['slow down', { lb: 'ecmp', cc: 'nscc' }]]) { const r = simulate({ flows, seed, ...o }); console.log(`    ${act.padEnd(11)} ${r.us.toFixed(0)} us, ${r.resend.toFixed(2)} resends per packet`); }
}

console.log('\n2. BE REPS: 8 roads, 4 bad, 4 couriers out, a card travels with its courier. Goal: 12 clean in a row.');
let a = 12345; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647;
function play(rule) {
  const road = Array.from({ length: 100 }, () => rnd() * 8 | 0), bad = new Set(), seenBad = new Set(); while (bad.size < 4) bad.add(rnd() * 8 | 0);
  let out = [], hand = [], run = 0;
  for (let t = 1; t <= 60; t++) {
    while (out.length < 4) { let c = rnd() * 100 | 0; if (rule === 'recycle clean') c = hand.find(h => h.ok)?.c ?? c; if (rule === 'reuse whatever returns' && hand.length) c = hand[0].c; if (rule === 'only avoid marked') while (seenBad.has(c)) c = rnd() * 100 | 0; hand = hand.filter(h => h.c !== c); out.push(c); }
    const c = out.shift(), ok = !bad.has(road[c]); if (!ok) seenBad.add(c); hand.push({ c, ok }); run = ok ? run + 1 : 0; if (run >= 12) return t;
    if (t === 20) { const [b] = bad; bad.delete(b); let g; do g = rnd() * 8 | 0; while (bad.has(g) || g === b); bad.add(g); }
  } return Infinity;
}
for (const rule of ['random', 'reuse whatever returns', 'only avoid marked', 'recycle clean']) { const v = Array.from({ length: 4000 }, () => play(rule)); console.log(`  ${rule.padEnd(24)} reaches the goal within 60 couriers: ${(100 * v.filter(isFinite).length / 4000).toFixed(0)}%, typical ${median(v)}`); }

console.log('\n3. THE WALL: one sender, 16 cards, one row per card, time runs right. . clean  m marked  e empty');
let z = 3 * 48271; const r2 = () => (z = z * 16807 % 2147483647) / 2147483647, d = [...Array(32).keys()];
do for (let i = 31; i > 0; i--) { const j = r2() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } while (d.some((x, i) => (x >> 3) === (i >> 3)));
const all = d.map((x, i) => ({ src: i, dst: x, size: 8e6 }));
export const walls = {};
for (const [name, o] of [['some roads bad', { flows: all, slow: { 0: .25 } }], ['some roads dead', { flows: all, fail: { spine: 0, from: 0, to: 4e7 } }], ['every road bad (16:1 incast)', { flows: Array.from({ length: 16 }, (_, i) => ({ src: 8 + i, dst: 0, size: 2e6 })) }]]) {
  const r = simulate({ ...o, lb: 'spray', paths: 16, log: true, seed: 2, tmax: 6e5 }), row = Array(16).fill('');
  for (let i = 0; i < r.LOG.length; i += 6) if (r.LOG[i + 1] === 1 && r.LOG[i] > 1e5) row[r.LOG[i + 2]] += '.me'[r.LOG[i + 4]];
  walls[name] = row.map(s => s.slice(0, 22)); console.log(`  ${name}`); walls[name].forEach((s, c) => console.log('   ', String(c).padStart(2), s));
}
