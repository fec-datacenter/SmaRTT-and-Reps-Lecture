import { network } from './scenarios';
import type { Settings } from '../engine/types';

/** What the laptop check runs, and the only right answers. A test keeps the answers equal to the model's. */
export const CHECK_RUNS: { settings: Settings; events: number; slowestFlow: number }[] = [
  { settings: network.oneRoad, events: 514683, slowestFlow: 1968.6643199999999 },
  { settings: network.everyRoad, events: 510528, slowestFlow: 667.04048 },
  { settings: network.everyRoadOneSlow, events: 530004, slowestFlow: 920.9865599999955 },
];
export const LIMITS = { runMs: 2000, frameMs: 34 };
