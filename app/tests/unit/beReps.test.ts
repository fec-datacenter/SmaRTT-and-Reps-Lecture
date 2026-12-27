import { expect, it } from 'vitest';
import { machineChoice, newGame, send, won, type Game } from '../../src/class/session1/game';
import { RULES } from '../../src/data/beReps';
import { median } from '../support';

const GAMES = 2000;

function returnsToWin(seed: number, choose: (g: Game) => number | null): number {
  let game = newGame(seed);
  while (game.returns.length < 60) {
    game = send(game, choose(game));
    if (won(game)) return game.returns.length;
  }
  return Infinity;
}
const play = (choose: Parameters<typeof returnsToWin>[1]) => {
  const results = Array.from({ length: GAMES }, (_, i) => returnsToWin(i + 1, choose));
  return { wins: results.filter(Number.isFinite).length / GAMES, typical: median(results) };
};

it('only reusing clean cards wins', () => {
  const right = play(machineChoice);
  expect(right.wins).toBeGreaterThan(0.99);
  expect(right.typical).toBeLessThanOrEqual(25);
  expect(play(() => null).wins, 'always draw').toBeLessThan(0.05);
  expect(play((g) => g.desk[0]?.card ?? null).wins, 'reuse whatever returns').toBeLessThan(0.12);
  expect(play((g) => g.desk.find((d) => !d.clean)?.card ?? null).wins, 'send marked cards again').toBeLessThan(0.05);
});

it('keeps the rules: couriers return in order, and a card travels with its courier', () => {
  let game = newGame(5);
  const sent: number[] = [];
  for (let i = 0; i < 40 && !won(game); i++) {
    const before = game.out;
    game = send(game, i % 3 === 0 ? (game.desk[0]?.card ?? null) : null);
    sent.push(game.out.at(-1)!);
    expect(new Set([...game.out, ...game.desk.map((d) => d.card)]).size).toBe(game.out.length + game.desk.length);
    if (before.length === RULES.couriers - 1) expect(game.desk[0].card).toBe(before[0]);
  }
  expect(newGame(5).bad).toHaveLength(RULES.badRoads);
  expect(game.bad).toHaveLength(RULES.badRoads);
});
