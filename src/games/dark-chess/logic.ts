import { neighbors } from '../../game-kit/grid';
import { pick, shuffle, type Random } from '../../game-kit/random';

/** 暗棋。32 顆棋蓋著，翻開或走一步。大吃小、一樣大也能吃，兵卒吃將帥，炮包要隔一顆才能吃。 */
export const [W, H] = [8, 4];
/** rank 7 將帥、6 士仕、5 象相、4 車俥、3 馬傌、2 包炮、1 卒兵；side 0 紅、1 黑 */
export interface Piece { side: 0 | 1; rank: number; open: boolean }
export interface State { board: (Piece | undefined)[]; /** 0 是玩家、1 是電腦 */ turn: 0 | 1; /** 玩家是哪一色，翻第一顆才決定 */ mine: 0 | 1 | -1; quiet: number }
export interface Move { from: number; /** 跟 from 一樣就是翻棋 */ to: number }
const counts = [0, 5, 2, 2, 2, 2, 2, 1];
export const create = (random: Random): State => ({
  board: shuffle(([0, 1] as const).flatMap((side) => counts.flatMap((n, rank) => Array.from({ length: n }, (): Piece => ({ side, rank, open: false })))), random),
  turn: 0, mine: -1, quiet: 0,
});
export const sideOf = (s: State, turn = s.turn) => (s.mine < 0 ? -1 : turn ? 1 - s.mine : s.mine);
export const beats = (a: number, b: number) => (a === 1 ? b === 1 || b === 7 : a === 7 ? b !== 1 : a >= b);
const line = (at: number, step: number) => {
  const list: number[] = [];
  for (let i = at + step; i >= 0 && i < W * H && (Math.abs(step) === W || Math.floor(i / W) === Math.floor(at / W)); i += step) list.push(i);
  return list;
};
/** 不含翻棋的走法 */
export const walks = (s: State): Move[] => {
  const side = sideOf(s);
  return s.board.flatMap((a, from) => {
    if (!a?.open || a.side !== side) return [];
    const list = neighbors(from, W, H).filter((to) => {
      if (to < 0) return false;
      const b = s.board[to];
      return !b || (b.open && b.side !== side && a.rank !== 2 && beats(a.rank, b.rank));
    });
    if (a.rank === 2) for (const step of [1, -1, W, -W]) {
      const met = line(from, step).filter((i) => s.board[i]);
      const b = met[1] === undefined ? undefined : s.board[met[1]];
      if (b?.open && b.side !== side) list.push(met[1]!);
    }
    return list.map((to) => ({ from, to }));
  });
};
export const flips = (s: State): Move[] => s.board.flatMap((a, i) => (a && !a.open ? [{ from: i, to: i }] : []));
export const moves = (s: State) => [...walks(s), ...flips(s)];
export const play = (s: State, m: Move): State => {
  const board = [...s.board];
  const a = board[m.from]!;
  const turn = s.turn ? 0 : 1;
  if (m.from === m.to) {
    board[m.from] = { ...a, open: true };
    return { board, turn, mine: s.mine < 0 ? (s.turn ? ((1 - a.side) as 0 | 1) : a.side) : s.mine, quiet: 0 };
  }
  const took = Boolean(board[m.to]);
  board[m.to] = a;
  board[m.from] = undefined;
  return { board, turn, mine: s.mine, quiet: took ? 0 : s.quiet + 1 };
};
export const count = (s: State, side: number) => s.board.filter((a) => a?.side === side).length;
/** 現在的人輸了、和了，還是繼續 */
export const status = (s: State): 'play' | 'lost' | 'draw' => (s.mine >= 0 && (!count(s, sideOf(s)) || !moves(s).length) ? 'lost' : s.quiet >= 50 ? 'draw' : 'play');
const worth = [0, 6, 20, 10, 15, 24, 42, 60];
/** 對輪到的人有利的分數；蓋著的棋兩邊都知道還剩哪些，所以也算進去 */
const score = (s: State) => {
  const side = sideOf(s);
  let sum = 0;
  s.board.forEach((a, i) => {
    if (!a) return;
    sum += (a.side === side ? 1 : -1) * worth[a.rank]!;
    if (!a.open) return;
    /* 往吃得到的棋靠近 */
    let near = 9;
    s.board.forEach((b, k) => {
      if (b?.open && b.side !== a.side && a.rank !== 2 && beats(a.rank, b.rank)) near = Math.min(near, Math.abs((i % W) - (k % W)) + Math.abs(Math.floor(i / W) - Math.floor(k / W)));
    });
    sum += (a.side === side ? 1 : -1) * (9 - near) * 0.15;
  });
  return sum;
};
const value = (s: State, depth: number, low: number, high: number): number => {
  if (!count(s, sideOf(s))) return -500 - depth;
  const now = score(s);
  if (!depth) return now;
  /* 還有蓋著的棋時，可以不走而去翻棋，所以至少有現在的分數 */
  const covered = s.board.some((a) => a && !a.open);
  let best = covered ? now - 1 : -500;
  /* 先看吃得到的，比較快排除不好的走法 */
  const gain = (m: Move) => worth[s.board[m.to]?.rank ?? 0]!;
  for (const m of walks(s).sort((a, b) => gain(b) - gain(a))) {
    if (best >= high) break;
    best = Math.max(best, -value(play(s, m), depth - 1, -high, -Math.max(low, best)));
  }
  return best;
};
export const think = (s: State, level: number, random: Random): Move => {
  const all = moves(s);
  if (s.mine < 0 || (!level && random() < 0.3)) return pick(all, random);
  const depth = [1, 2, 4][level]!;
  const covered = s.board.filter((a): a is Piece => Boolean(a && !a.open));
  const rated = walks(s).map((m) => ({ m, v: -value(play(s, m), depth - 1, -999, 999) - (s.board[m.to] ? 0 : s.quiet * 0.05) }));
  /* 翻棋：不能偷看，用剩下的棋平均算 */
  for (const m of flips(s)) {
    let sum = 0;
    const kinds = Map.groupBy(covered, (a) => a.side * 10 + a.rank);
    for (const list of kinds.values()) {
      const board = [...s.board];
      board[m.from] = { ...list[0]!, open: true };
      sum += -value({ ...s, board, turn: s.turn ? 0 : 1 }, Math.min(2, depth - 1), -999, 999) * list.length;
    }
    rated.push({ m, v: sum / covered.length + 0.6 });
  }
  const best = Math.max(...rated.map((x) => x.v));
  return pick(rated.filter((x) => x.v >= best - 0.3), random).m;
};
