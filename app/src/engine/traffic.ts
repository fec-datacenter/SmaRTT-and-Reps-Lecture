import { HOSTS, HOSTS_PER_LEAF } from './constants';
import { randomFrom } from './random';
import type { FlowSpec } from './types';

/** Reads HTSIM's traffic files: lines like "3->17 id 4 start 0 size 8000000". */
export function parseTraffic(text: string): FlowSpec[] {
  return [...text.matchAll(/^(\d+)->(\d+) .*size (\d+)/gm)].map((m) => ({ src: Number(m[1]), dst: Number(m[2]), size: Number(m[3]) }));
}

/** Every sender gets its own receiver in another rack. Only the first few hosts of each rack send. */
export function pairsAcrossRacks(seed: number, sendersPerRack: number, size: number): FlowSpec[] {
  const random = randomFrom(seed);
  const rack = (host: number) => Math.floor(host / HOSTS_PER_LEAF);
  const to = Array.from({ length: HOSTS }, (_, i) => i);
  do {
    for (let i = HOSTS - 1; i > 0; i--) {
      const j = (random() * (i + 1)) | 0;
      [to[i], to[j]] = [to[j], to[i]];
    }
  } while (to.some((dst, src) => rack(dst) === rack(src)));
  return to.map((dst, src) => ({ src, dst, size })).filter(({ src }) => src % HOSTS_PER_LEAF < sendersPerRack);
}
