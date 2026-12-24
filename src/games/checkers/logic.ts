import { bestMove, type Board } from '../../game-kit/search';
import type { Random } from '../../game-kit/random';

/** 8×8 只用深色格。1 是玩家、2 是玩家的王，-1、-2 是電腦。能吃一定要吃。 */
export interface State { board: number[]; turn: 1 | -1; /** 連跳到一半的棋子 */ chain: number }
export interface Move { from: number; to: number; take: number }

export const create = (): State => ({
  board: Array.from({ length: 64 }, (_, i) => ((i + (i >> 3)) % 2 === 0 ? 0 : i < 24 ? -1 : i > 39 ? 1 : 0)),
  turn: 1,
  chain: -1,
});
const from = (s: State, at: number): Move[] => {
  const piece = s.board[at]!;
  if (Math.sign(piece) !== s.turn) return [];
  const out: Move[] = [];
  for (const dy of Math.abs(piece) === 2 ? [-1, 1] : [-s.turn])
    for (const dx of [-1, 1]) {
      const cell = (n: number) => {
        const [x, y] = [(at % 8) + dx * n, (at >> 3) + dy * n];
        return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
      };
      const [near, far] = [cell(1), cell(2)];
      if (near < 0) continue;
      if (!s.board[near]) out.push({ from: at, to: near, take: -1 });
      else if (Math.sign(s.board[near]!) === -s.turn && far >= 0 && !s.board[far]) out.push({ from: at, to: far, take: near });
    }
  return out;
};
export const moves = (s: State) => {
  const all = s.chain >= 0 ? from(s, s.chain) : s.board.flatMap((_, i) => from(s, i));
  const takes = all.filter((m) => m.take >= 0);
  return takes.length || s.chain >= 0 ? takes : all;
};
export const play = (s: State, m: Move): State => {
  const board = [...s.board];
  const row = m.to >> 3;
  const crowned = Math.abs(board[m.from]!) === 1 && row === (s.turn === 1 ? 0 : 7);
  board[m.to] = crowned ? s.turn * 2 : board[m.from]!;
  board[m.from] = 0;
  if (m.take >= 0) {
    board[m.take] = 0;
    const next: State = { board, turn: s.turn, chain: m.to };
    /* 剛升王就停，其他情況能繼續跳就要跳 */
    if (!crowned && moves(next).length) return next;
  }
  return { board, turn: -s.turn as 1 | -1, chain: -1 };
};
export const count = (s: State, side: 1 | -1) => s.board.filter((x) => Math.sign(x) === side).length;
const brain: Board<State, Move> = {
  moves,
  play,
  same: (a, b) => a.turn === b.turn,
  score(s) {
    if (!moves(s).length) return -1000;
    return s.turn * s.board.reduce((n, x, i) => {
      const y = i >> 3;
      const ahead = x > 0 ? 7 - y : y;
      return n + (Math.abs(x) === 2 ? 17 : Math.abs(x) === 1 ? 10 + ahead * 0.3 : 0) * Math.sign(x) + (x && i % 8 > 1 && i % 8 < 6 ? Math.sign(x) * 0.4 : 0);
    }, 0);
  },
};
export const think = (s: State, level: number, random: Random) => bestMove(brain, s, [2, 4, 7][level]!, random, [2, 0.5, 0.1][level]);
