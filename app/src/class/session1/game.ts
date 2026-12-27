import { RULES } from '../../data/beReps';

export interface DeskCard { card: number; clean: boolean }
export interface Game {
  random: number;
  /** The secret: which road each card leads to, and which roads are bad. */
  roads: number[];
  bad: number[];
  /** Couriers on the road, first to leave first. */
  out: number[];
  /** Returned cards, newest first. */
  desk: DeskCard[];
  returns: boolean[];
  streak: number;
}

export const won = (game: Game) => game.streak >= RULES.goal;

const step = (random: number) => (random * 16807) % 2147483647;
const pick = (random: number, n: number) => Math.floor((random / 2147483647) * n);

export function newGame(seed: number): Game {
  let random = step(step(seed * 48271));
  const roads = Array.from({ length: RULES.cards }, () => pick((random = step(random)), RULES.roads));
  const bad: number[] = [];
  while (bad.length < RULES.badRoads) {
    const road = pick((random = step(random)), RULES.roads);
    if (!bad.includes(road)) bad.push(road);
  }
  return { random, roads, bad, out: [], desk: [], returns: [], streak: 0 };
}

/** Sends one courier with this card, or with a random new one. Once all couriers are out, the first one returns. */
export function send(game: Game, chosen: number | null): Game {
  if (won(game)) return game;
  let { random, bad } = game;
  let card = chosen;
  if (card === null) {
    do card = pick((random = step(random)), RULES.cards);
    while (game.out.includes(card) || game.desk.some((d) => d.card === card));
  }
  const out = [...game.out, card];
  let desk = game.desk.filter((d) => d.card !== card);
  if (out.length < RULES.couriers) return { ...game, random, out, desk };

  const back = out.shift()!;
  const clean = !bad.includes(game.roads[back]);
  desk = [{ card: back, clean }, ...desk].slice(0, RULES.deskSize);
  const returns = [...game.returns, clean];
  if (returns.length === RULES.roadsChangeAfter) {
    const [recovers, ...rest] = bad;
    let breaks: number;
    do breaks = pick((random = step(random)), RULES.roads);
    while (bad.includes(breaks) || breaks === recovers);
    bad = [...rest, breaks];
  }
  return { ...game, random, bad, out, desk, returns, streak: clean ? game.streak + 1 : 0 };
}

/** The machine's rule: the clean card that has waited longest, or a new one. */
export const machineChoice = (game: Game) => game.desk.findLast((d) => d.clean)?.card ?? null;
