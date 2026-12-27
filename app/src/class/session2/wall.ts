import { WALL_CARDS, WALL_FROM } from '../../data/scenarios';
import type { RunResult } from '../../engine/types';
import { markOf, type Mark } from '../../kit/Symbols';

/** What every sender heard: per sender, one row per card. */
export function wallsOf(result: RunResult, senders: number): Mark[][][] {
  const { reports } = result.recording!;
  const walls = Array.from({ length: senders }, () => Array.from({ length: WALL_CARDS }, (): Mark[] => []));
  reports.time.forEach((t, i) => {
    if (t >= WALL_FROM) walls[reports.flow[i]][reports.card[i]].push(markOf(reports.kind[i]));
  });
  return walls;
}

export const isSilent = (row: Mark[]) => row.length === 0;
export const isBad = (row: Mark[]) => row.filter((m) => m !== 'clean').length > row.length / 2;
export const read = (wall: Mark[][]) => ({ bad: wall.filter(isBad).length, silent: wall.filter(isSilent).length });
