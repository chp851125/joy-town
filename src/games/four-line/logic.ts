import type { Random } from '../../game-kit/random';

/** 四子棋：七欄六列，棋子從上面掉下來，四顆連成一線就贏。1 是玩家，-1 是電腦。 */
export const [W, H] = [7, 6];
export interface State { board: number[]; turn: 1 | -1; line: number[]; last: number }
export const create = (): State => ({ board: Array<number>(W * H).fill(0), turn: 1, line: [], last: -1 });
/** 這一欄會掉到哪一格，滿了是 -1 */
export const landing = (board: number[], x: number) => {
  for (let y = H - 1; y >= 0; y--) if (!board[y * W + x]) return y * W + x;
  return -1;
};
const ways = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
/** 所有可能的四格 */
export const fours = Array.from({ length: W * H }, (_, i) => i).flatMap((i) => {
  const [x, y] = [i % W, Math.floor(i / W)];
  return ways.flatMap(([dx, dy]) => {
    const [ex, ey] = [x + dx * 3, y + dy * 3];
    return ex < W && ey < H && ey >= 0 ? [[0, 1, 2, 3].map((k) => i + k * (dx + dy * W))] : [];
  });
});
export const lineOf = (board: number[]) => fours.find((f) => board[f[0]!] && f.every((i) => board[i] === board[f[0]!])) ?? [];
export const isFull = (s: State) => s.board.every(Boolean);
export const play = (s: State, x: number) => {
  const i = landing(s.board, x);
  if (i < 0 || s.line.length) return false;
  s.board[i] = s.turn;
  s.last = i;
  s.line = lineOf(s.board);
  s.turn = s.turn === 1 ? -1 : 1;
  return true;
};
const worth = [0, 1, 6, 30, 10000];
const value = (board: number[], me: number) => fours.reduce((sum, f) => {
  let [mine, foe] = [0, 0];
  for (const i of f) board[i] === me ? mine++ : board[i] && foe++;
  return sum + (foe ? 0 : worth[mine]!) - (mine ? 0 : worth[foe]!);
}, 0);
const order = [3, 2, 4, 1, 5, 0, 6];
const search = (board: number[], me: number, depth: number, low: number, high: number): number => {
  const now = value(board, me);
  if (Math.abs(now) > 5000) return now - Math.sign(now) * (10 - depth);
  if (!depth) return now;
  let best = -Infinity;
  for (const x of order) {
    const i = landing(board, x);
    if (i < 0) continue;
    board[i] = me;
    best = Math.max(best, -search(board, -me, depth - 1, -high, -Math.max(low, best)));
    board[i] = 0;
    if (best >= high) break;
  }
  return best === -Infinity ? 0 : best;
};
export const think = (s: State, level: number, random: Random) => {
  const depth = [1, 2, 4][level]!;
  const board = [...s.board];
  let [pick, best] = [-1, -Infinity];
  for (const x of order) {
    const i = landing(board, x);
    if (i < 0) continue;
    board[i] = s.turn;
    const v = -search(board, -s.turn, depth - 1, -Infinity, Infinity) + random() * [30, 8, 2][level]!;
    board[i] = 0;
    if (v > best) [pick, best] = [x, v];
  }
  return pick;
};
