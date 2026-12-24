import { bestMove, type Board } from '../../game-kit/search';
import type { Random } from '../../game-kit/random';

/** 棋盤 64 格，大寫是白方（玩家，在下面），小寫是黑方，空格是 '' */
export interface State {
  board: string[];
  white: boolean;
  /** 還能入堡的方向 */
  castle: string;
  /** 吃過路兵的格子，沒有是 -1 */
  pass: number;
  /** 沒吃子也沒動兵的步數，滿 100 就和棋 */
  quiet: number;
}
export interface Move { from: number; to: number }

export const create = (): State => ({ board: [...'rnbqkbnrpppppppp', ...Array<string>(32).fill(''), ...'PPPPPPPPRNBQKBNR'], white: true, castle: 'KQkq', pass: -1, quiet: 0 });
const isWhite = (piece: string) => piece < 'a';
const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const slanted = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const leaps = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] as const;
const rays: Record<string, readonly (readonly [number, number])[]> = { r: straight, b: slanted, q: [...straight, ...slanted], k: [...straight, ...slanted], n: leaps };
const shift = (at: number, dx: number, dy: number) => {
  const [x, y] = [(at % 8) + dx, (at >> 3) + dy];
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
};

export const attacked = (board: string[], at: number, byWhite: boolean) => {
  const is = (i: number, kinds: string) => i >= 0 && board[i] !== '' && isWhite(board[i]!) === byWhite && kinds.includes(board[i]!.toLowerCase());
  const dy = byWhite ? 1 : -1;
  if (is(shift(at, 1, dy), 'p') || is(shift(at, -1, dy), 'p')) return true;
  if (leaps.some(([x, y]) => is(shift(at, x, y), 'n')) || rays.k!.some(([x, y]) => is(shift(at, x, y), 'k'))) return true;
  return ([[straight, 'rq'], [slanted, 'bq']] as const).some(([ways, kinds]) =>
    ways.some(([x, y]) => {
      let i = shift(at, x, y);
      while (i >= 0 && !board[i]) i = shift(i, x, y);
      return is(i, kinds);
    }),
  );
};
export const inCheck = (s: State, white = s.white) => attacked(s.board, s.board.indexOf(white ? 'K' : 'k'), !white);

/** 不管會不會讓自己被將軍 */
const rough = (s: State): Move[] => {
  const out: Move[] = [];
  s.board.forEach((piece, from) => {
    if (!piece || isWhite(piece) !== s.white) return;
    const kind = piece.toLowerCase();
    const add = (to: number) => {
      if (to < 0 || (s.board[to] && isWhite(s.board[to]!) === s.white)) return false;
      out.push({ from, to });
      return !s.board[to];
    };
    if (kind === 'p') {
      const dy = s.white ? -1 : 1;
      const one = shift(from, 0, dy);
      if (one >= 0 && !s.board[one]) {
        out.push({ from, to: one });
        const two = shift(one, 0, dy);
        if (from >> 3 === (s.white ? 6 : 1) && !s.board[two]) out.push({ from, to: two });
      }
      for (const dx of [-1, 1]) {
        const to = shift(from, dx, dy);
        if (to >= 0 && (s.board[to] ? isWhite(s.board[to]!) !== s.white : to === s.pass)) out.push({ from, to });
      }
      return;
    }
    for (const [x, y] of rays[kind]!) {
      let to = shift(from, x, y);
      while (add(to) && kind !== 'n' && kind !== 'k') to = shift(to, x, y);
    }
    if (kind === 'k') {
      const safe = (...cells: number[]) => cells.every((i) => !attacked(s.board, i, !s.white));
      const empty = (...cells: number[]) => cells.every((i) => !s.board[i]);
      if (s.castle.includes(s.white ? 'K' : 'k') && empty(from + 1, from + 2) && safe(from, from + 1, from + 2)) out.push({ from, to: from + 2 });
      if (s.castle.includes(s.white ? 'Q' : 'q') && empty(from - 1, from - 2, from - 3) && safe(from, from - 1, from - 2)) out.push({ from, to: from - 2 });
    }
  });
  return out;
};
/** 兵走到底一律升變成后 */
export const play = (s: State, { from, to }: Move): State => {
  const board = [...s.board];
  const piece = board[from]!;
  const kind = piece.toLowerCase();
  const takes = Boolean(board[to]);
  board[to] = kind === 'p' && (to < 8 || to > 55) ? (s.white ? 'Q' : 'q') : piece;
  board[from] = '';
  if (kind === 'p' && to === s.pass) board[to + (s.white ? 8 : -8)] = '';
  if (kind === 'k' && Math.abs(to - from) === 2) {
    const rook = to > from ? from + 3 : from - 4;
    board[(from + to) / 2] = board[rook]!;
    board[rook] = '';
  }
  let castle = s.castle;
  const drop: Record<number, string> = { 60: 'KQ', 4: 'kq', 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  for (const at of [from, to]) for (const c of drop[at] ?? '') castle = castle.replace(c, '');
  return { board, white: !s.white, castle, pass: kind === 'p' && Math.abs(to - from) === 16 ? (from + to) / 2 : -1, quiet: takes || kind === 'p' ? 0 : s.quiet + 1 };
};
export const moves = (s: State) => rough(s).filter((m) => !inCheck(play(s, m), s.white));

export const worth: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const place = (kind: string, at: number, white: boolean) => {
  const [x, y] = [at % 8, white ? at >> 3 : 7 - (at >> 3)];
  const middle = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
  if (kind === 'p') return (6 - y) * 7 + (x > 1 && x < 6 ? (6 - y) * 4 : 0);
  if (kind === 'k') return y === 7 ? (x > 5 || x < 3 ? 25 : 0) : -20 * (7 - y);
  return kind === 'r' ? (y === 1 ? 20 : 0) : middle * (kind === 'q' ? 3 : 11);
};
const material = (s: State) => {
  const sum = s.board.reduce((n, piece, at) => {
    if (!piece) return n;
    const kind = piece.toLowerCase();
    return n + (isWhite(piece) ? 1 : -1) * (worth[kind]! + place(kind, at, isWhite(piece)));
  }, 0);
  return s.white ? sum : -sum;
};
/** 吃子還沒吃完就不要停下來算分，不然電腦會誤判 */
const settle = (s: State, alpha: number, beta: number, left: number): number => {
  const base = material(s);
  if (base >= beta || !left) return base;
  alpha = Math.max(alpha, base);
  const takes = rough(s).filter((m) => s.board[m.to]).sort(byCapture(s));
  for (const m of takes) {
    if (s.board[m.to]!.toLowerCase() === 'k') return 20000;
    const v = -settle(play(s, m), -beta, -alpha, left - 1);
    if (v >= beta) return v;
    alpha = Math.max(alpha, v);
  }
  return alpha;
};
const byCapture = (s: State) => (a: Move, b: Move) => gain(s, b) - gain(s, a);
const gain = (s: State, m: Move) => (s.board[m.to] ? worth[s.board[m.to]!.toLowerCase()]! * 10 - worth[s.board[m.from]!.toLowerCase()]! : 0);

const brain: Board<State, Move> = {
  moves: (s) => moves(s).sort(byCapture(s)),
  play,
  score: (s) => (moves(s).length ? settle(s, -30000, 30000, 4) : inCheck(s) ? -20000 : 0),
};
export const think = (s: State, level: number, random: Random) =>
  bestMove(brain, s, level === 2 ? 3 : level + 1, random, [90, 25, 8][level]);

export const status = (s: State, seen: string[] = []): 'play' | 'check' | 'mate' | 'draw' => {
  if (!moves(s).length) return inCheck(s) ? 'mate' : 'draw';
  const few = s.board.filter(Boolean).every((x) => 'kbn'.includes(x.toLowerCase())) && s.board.filter(Boolean).length <= 3;
  const now = keyOf(s);
  if (few || s.quiet >= 100 || seen.filter((x) => x === now).length >= 3) return 'draw';
  return inCheck(s) ? 'check' : 'play';
};
export const keyOf = (s: State) => `${s.board.map((x) => x || '.').join('')}${s.white}${s.castle}${s.pass}`;
/** 玩家吃掉的子力，拿來當分數 */
export const captured = (s: State) =>
  Math.max(0, 39 - s.board.filter((x) => x && !isWhite(x)).reduce((n, x) => n + Math.round(worth[x]! / 100), 0));
