import { shuffle, type Random } from '../../game-kit/random';
import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';

/** 刮刮樂。一人五張，九格裡有三個一樣就中；拿到的是分數，不是錢。 */
export const CARDS = 5;
export const [X, Y, SIZE] = [185, 125, 90];
export const prizes = [10, 20, 30, 50, 100, 200];
export interface State { card: number; symbols: number[]; win: number; mask: Mask; score: number; wins: number; open: boolean }
export const symbols = (random: Random): { symbols: number[]; win: number } => {
  const roll = random();
  const win = roll < 0.45 ? -1 : roll < 0.65 ? 0 : roll < 0.8 ? 1 : roll < 0.89 ? 2 : roll < 0.95 ? 3 : roll < 0.985 ? 4 : 5;
  /* 沒中的圖案最多出現兩次 */
  const rest = shuffle([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5].filter((x) => x !== win), random);
  return { win, symbols: shuffle(win < 0 ? rest.slice(0, 9) : [win, win, win, ...rest.slice(0, 6)], random) };
};
export const create = (random: Random, card = 1, score = 0, wins = 0): State => ({ card, ...symbols(random), mask: mask(SIZE * 3, SIZE * 3), score, wins, open: false });
export const scratch = (s: State, a: Point, b: Point) => {
  if (s.open) return false;
  rub(s.mask, a, b, 20);
  if (cleaned(s.mask) < 0.8) return false;
  s.open = true;
  s.score += s.win < 0 ? 5 : prizes[s.win]!;
  s.wins += Number(s.win >= 0);
  return true;
};
