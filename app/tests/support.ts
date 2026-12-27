import { readFileSync } from 'node:fs';
import { parseTraffic } from '../src/engine/traffic';

const research = new URL('../../research/htsim/', import.meta.url);

export const trafficPattern = (kind: 'perm' | 'incast', number: number) =>
  parseTraffic(readFileSync(new URL(`traffic/${kind}_${number}.cm`, research), 'utf8'));

export const csv = (name: string) => readFileSync(new URL(name, research), 'utf8').trim().split('\n').slice(1).map((line) => line.split(','));

export const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1];
