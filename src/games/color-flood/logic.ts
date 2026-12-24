import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 染成一色：從左上角開始換顏色，把同色的鄰居吃進來，步數內全部變成一種顏色。 */
export const COLORS = 6;
export const LEVELS = [{ n: 8, extra: 4 }, { n: 10, extra: 4 }, { n: 12, extra: 3 }, { n: 14, extra: 3 }, { n: 14, extra: 2 }];
export interface State { score: number; over: boolean; level: number; board: number[]; left: number; wait: number; won: boolean }
const around = (i: number, n: number) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((j) => j >= 0 && j < n * n);
export const region = (board: number[], n: number) => {
  const seen = new Set([0]);
  for (const i of seen) for (const j of around(i, n)) if (board[j] === board[0]) seen.add(j);
  return seen;
};
export const fill = (board: number[], n: number, color: number) => {
  const next = [...board];
  for (const i of region(board, n)) next[i] = color;
  return next;
};
/** 每步都選吃最多格的顏色，用來決定步數 */
export const greedy = (board: number[], n: number) => {
  let count = 0;
  for (; region(board, n).size < n * n; count++) {
    let best = board;
    let most = 0;
    for (let c = 0; c < COLORS; c++) {
      const next = fill(board, n, c);
      const size = region(next, n).size;
      if (c !== board[0] && size > most) [best, most] = [next, size];
    }
    board = best;
  }
  return count;
};
const deal = (level: number, random: Random) => {
  const { n, extra } = LEVELS[level]!;
  const board = Array.from({ length: n * n }, () => Math.floor(random() * COLORS));
  return { level, board, left: greedy(board, n) + extra, wait: 0, won: false };
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, ...deal(0, random) }),
  choose(s, color) {
    const { n } = LEVELS[s.level]!;
    if (s.wait > 0 || s.board[0] === color) return [];
    s.board = fill(s.board, n, color);
    s.left--;
    if (region(s.board, n).size === n * n) {
      s.score += 100 + s.left * 20;
      Object.assign(s, { wait: 1.4, won: true });
      return [['great', `剩 ${s.left} 步，染好了！`, 240, 220]];
    }
    if (!s.left) s.wait = 1.2;
    return [['pop']];
  },
  down(s, at) {
    const { n } = LEVELS[s.level]!;
    const [x, y] = [Math.floor((at.x - 16) / (448 / n)), Math.floor((at.y - 16) / (448 / n))];
    return x < 0 || y < 0 || x >= n || y >= n ? [] : rules.choose!(s, s.board[y * n + x]!, Math.random);
  },
  step(s, dt, random) {
    if (s.wait <= 0 || (s.wait -= dt) > 0) return [];
    if (!s.won || s.level + 1 >= LEVELS.length) s.over = true;
    else Object.assign(s, deal(s.level + 1, random));
    return [];
  },
};
