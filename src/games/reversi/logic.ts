import { bestMove, type Board } from '../../game-kit/search';
import type { Random } from '../../game-kit/random';

/** 1 是玩家，-1 是電腦 */
export interface State { board: number[]; turn: 1 | -1 }
export const create = (): State => {
  const board = Array<number>(64).fill(0);
  board[27] = board[36] = -1;
  board[28] = board[35] = 1;
  return { board, turn: 1 };
};
const ways = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** 下在這格會翻過來的棋子 */
export const flips = (board: number[], at: number, side: number) => {
  if (board[at]) return [];
  const out: number[] = [];
  for (const [dx, dy] of ways) {
    const line: number[] = [];
    let [x, y] = [(at % 8) + dx, (at >> 3) + dy];
    while (x >= 0 && x < 8 && y >= 0 && y < 8 && board[y * 8 + x] === -side) {
      line.push(y * 8 + x);
      x += dx;
      y += dy;
    }
    if (line.length && x >= 0 && x < 8 && y >= 0 && y < 8 && board[y * 8 + x] === side) out.push(...line);
  }
  return out;
};
export const moves = (s: State, side = s.turn) => s.board.flatMap((_, i) => (flips(s.board, i, side).length ? [i] : []));
/** 對手沒地方下就繼續輪到自己 */
export const play = (s: State, at: number): State => {
  const board = [...s.board];
  for (const i of [at, ...flips(board, at, s.turn)]) board[i] = s.turn;
  const next = { board, turn: -s.turn as 1 | -1 };
  return moves(next).length || !moves(next, s.turn).length ? next : { board, turn: s.turn };
};
export const count = (s: State, side: number) => s.board.filter((x) => x === side).length;
/** 角落最值錢，角落旁邊最危險 */
const value = [100, -25, 10, 5, 5, 10, -25, 100, -25, -45, 1, 1, 1, 1, -45, -25, 10, 1, 3, 2, 2, 3, 1, 10, 5, 1, 2, 1, 1, 2, 1, 5];
const brain: Board<State, number> = {
  moves,
  play,
  same: (a, b) => a.turn === b.turn,
  score(s) {
    const empty = count(s, 0);
    const diff = count(s, s.turn) - count(s, -s.turn);
    if (!moves(s).length) return diff * 1000;
    const spots = s.board.reduce((n, x, i) => n + x * value[i < 32 ? i : 63 - i]!, 0) * s.turn;
    return spots + (moves(s).length - moves(s, -s.turn as 1 | -1).length) * 6 + (empty < 12 ? diff * 8 : 0);
  },
};
export const think = (s: State, level: number, random: Random) => bestMove(brain, s, [1, 3, 5][level]!, random, [30, 5, 0][level]);
