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

console.log('\n3. THE WALL: one row per card, time runs right. . clean  m marked  e empty');
// Bad rows only mean bad roads if a healthy wall is clean. So we count, over every sender and three seeds, how many of 16 rows look bad (>50% not clean) or silent.
function traffic(k, perRack) { let z = k * 48271; const r = () => (z = z * 16807 % 2147483647) / 2147483647, d = [...Array(32).keys()];
  do for (let i = 31; i > 0; i--) { const j = r() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } while (d.some((x, i) => (x >> 3) === (i >> 3)));
  return d.map((x, i) => ({ src: i, dst: x, size: 8e6 })).filter(f => f.src % 8 < perRack); }
const incast = Array.from({ length: 16 }, (_, i) => ({ src: 8 + i, dst: 0, size: 2e6 }));
const days = [['healthy', {}], ['slow spine', { slow: { 0: .25 } }], ['dead spine', { bundle: 16384, fail: { spine: 0, from: 0, to: 4e7 } }], ['16:1 incast', { flows: incast }]];
export const walls = {};
for (const [setup, evenCards, perRack] of [['first idea: random cards, all 32 hosts sending', false, 8], ['fixed: cards dealt evenly, 20 hosts sending', true, 5]]) {
  console.log(`  ${setup}`);
  for (const [name, o] of days) { const bad = [], silent = [];
    for (const seed of [1, 2, 3]) { const flows = o.flows ?? traffic(seed + 2, perRack), r = simulate({ ...o, flows, evenCards, lb: 'spray', cc: 'nscc', paths: 16, log: true, seed, tmax: 5e5 });
      const row = Array.from({ length: flows.length * 16 }, () => ''); for (let i = 0; i < r.LOG.length; i += 6) if (r.LOG[i] > 1e5) row[r.LOG[i + 1] * 16 + r.LOG[i + 2]] += '.me'[r.LOG[i + 4]];
      for (let f = 0; f < flows.length; f++) { const mine = row.slice(f * 16, f * 16 + 16); silent.push(mine.filter(x => !x).length); bad.push(mine.filter(x => x && x.replaceAll('.', '').length > x.length / 2).length); }
      if (evenCards && seed === 2) walls[name] = row.slice(16, 32).map(x => x.slice(0, 22)); }
    const range = v => (v.sort((a, b) => a - b), `median ${v[v.length >> 1]}, 80% of senders ${v[v.length * .1 | 0]}-${v[v.length * .9 | 0]}`);
    console.log(`    ${name.padEnd(12)} bad rows: ${range(bad).padEnd(34)} silent rows: ${range(silent)}`); } }

console.log('\n4. TWO CLOCKS: one queue, one courier leaves per tick, two arrive per tick for 30 ticks, then one every second tick.');
for (const markAbove of [6, 12]) { const q = [], seen = [];
  for (let t = 0; t < 120; t++) { for (let i = 0; i < (t < 30 ? 2 : t % 2); i++) q.push(q.length); // each packet remembers the queue it found
    const found = q.shift(); if (found === undefined) continue;
    const now = `${q.length > markAbove ? 'mark' : 'no mark'} + ${found >= 21 ? 'late' : 'on time'}`; if (seen.at(-1) !== now) seen.push(now); }
  console.log(`  mark above ${String(markAbove).padEnd(2)} waiting, late means 21+ waiting: ${seen.join(' -> ')}`); }
