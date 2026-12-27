import { HOSTS, HOSTS_PER_LEAF, LEAVES, SPINES } from './constants';

/** Every queue sits at the start of the link with the same number. Host uplinks have no switch queue. */
export type Place =
  | { type: 'leafToSpine'; leaf: number; spine: number }
  | { type: 'spineToLeaf'; leaf: number; spine: number }
  | { type: 'leafToHost'; leaf: number; host: number }
  | { type: 'hostToLeaf'; leaf: number; host: number };

export const leafToSpine = (leaf: number, spine: number) => 2 * (leaf * SPINES + spine);
export const spineToLeaf = (leaf: number, spine: number) => 2 * (leaf * SPINES + spine) + 1;
export const leafToHost = (host: number) => 2 * LEAVES * SPINES + host;
export const hostToLeaf = (host: number) => QUEUES + host;

export const QUEUES = 2 * LEAVES * SPINES + HOSTS;
export const LINKS = QUEUES + HOSTS;

export const PLACES: Place[] = Array.from({ length: LINKS }, (_, id): Place => {
  if (id < 2 * LEAVES * SPINES) {
    const pair = id >> 1;
    return { type: id % 2 ? 'spineToLeaf' : 'leafToSpine', leaf: Math.floor(pair / SPINES), spine: pair % SPINES };
  }
  const host = (id - 2 * LEAVES * SPINES) % HOSTS;
  return { type: id < QUEUES ? 'leafToHost' : 'hostToLeaf', leaf: Math.floor(host / HOSTS_PER_LEAF), host };
});
