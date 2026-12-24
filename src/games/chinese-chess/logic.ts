import type { Random } from '../../game-kit/random';
import { bestMove, type Board } from '../../game-kit/search';

/** 象棋。大寫是玩家（紅，在下面），小寫是電腦（黑）。K 帥、A 仕、B 相、R 俥、N 傌、C 炮、P 兵。 */
export const [W, H] = [9, 10];
export interface State { board: string[]; red: boolean; quiet: number }
export interface Move { from: number; to: number }
const start = 'rnbakabnr..........c.....c.p.p.p.p.p..................P.P.P.P.P.C.....C..........RNBAKABNR';
export const create = (): State => ({ board: [...start].map((x) => (x === '.' ? '' : x)), red: true, quiet: 0 });
export const isRed = (x: string) => x !== '' && x < 'a';
const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x);
const around = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const;
const slant = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
/** 走法，還沒排除「走完自己被將」 */
export const rawMoves = (s: State): Move[] => {
  const { board, red } = s;
  const list: Move[] = [];
  const king = board.indexOf(red ? 'K' : 'k');
  if (king < 0) return list;
  const add = (from: number, to: number) => {
    if (to >= 0 && (!board[to] || isRed(board[to]) !== red)) list.push({ from, to });
  };
  const home = (i: number) => i >= 0 && i % W > 2 && i % W < 6 && (red ? i >= 7 * W : i < 3 * W);
  board.forEach((piece, i) => {
    if (!piece || isRed(piece) !== red) return;
    const [x, y] = [i % W, Math.floor(i / W)];
    const kind = piece.toLowerCase();
    if (kind === 'k') for (const [dx, dy] of around) { const to = at(x + dx, y + dy); if (home(to)) add(i, to); }
    if (kind === 'a') for (const [dx, dy] of slant) { const to = at(x + dx, y + dy); if (home(to)) add(i, to); }
    if (kind === 'b') for (const [dx, dy] of slant) {
      const to = at(x + dx * 2, y + dy * 2);
      if (to >= 0 && !board[at(x + dx, y + dy)] && (red ? to >= 5 * W : to < 5 * W)) add(i, to);
    }
    if (kind === 'n') for (const [dx, dy] of around) {
      const leg = at(x + dx, y + dy);
      if (leg < 0 || board[leg]) continue;
      for (const d of [-1, 1]) add(i, dx ? at(x + dx * 2, y + d) : at(x + d, y + dy * 2));
    }
    if (kind === 'p') {
      add(i, at(x, y + (red ? -1 : 1)));
      if (red ? y < 5 : y > 4) { add(i, at(x - 1, y)); add(i, at(x + 1, y)); }
    }
    if (kind === 'r' || kind === 'c' || kind === 'k') for (const [dx, dy] of around) {
      if (kind === 'k' && dx) continue;
      let jumped = false;
      for (let n = 1; ; n++) {
        const to = at(x + dx * n, y + dy * n);
        if (to < 0) break;
        const other = board[to]!;
        /* 將帥不能照面，等於可以直接吃過去 */
        if (kind === 'k') {
          if (!other) continue;
          if (other.toLowerCase() === 'k') add(i, to);
          break;
        }
        if (!other) {
          if (!jumped) add(i, to);
          continue;
        }
        if (kind === 'r' || jumped) {
          add(i, to);
          break;
        }
        jumped = true;
      }
    }
  });
  return list;
};
export const play = (s: State, m: Move): State => {
  const board = [...s.board];
  const quiet = board[m.to] ? 0 : s.quiet + 1;
  board[m.to] = board[m.from]!;
  board[m.from] = '';
  return { board, red: !s.red, quiet };
};
export const inCheck = (s: State) => {
  const king = s.board.indexOf(s.red ? 'K' : 'k');
  return rawMoves({ ...s, red: !s.red }).some((m) => m.to === king);
};
export const moves = (s: State) => rawMoves(s).filter((m) => !inCheck({ ...play(s, m), red: s.red }));
export const keyOf = (s: State) => s.board.map((x) => x || '.').join('') + Number(s.red);
export const status = (s: State, seen: string[] = []): 'play' | 'check' | 'lost' | 'draw' => {
  /* 象棋沒有「逼和」，沒路可走就是輸 */
  if (!moves(s).length) return 'lost';
  const key = keyOf(s);
  if (s.quiet >= 100 || seen.filter((x) => x === key).length >= 3) return 'draw';
  return inCheck(s) ? 'check' : 'play';
};
export const worth: Record<string, number> = { k: 6000, r: 90, c: 46, n: 42, a: 20, b: 20, p: 10 };
const value = (piece: string, i: number) => {
  const kind = piece.toLowerCase();
  const [x, y] = [i % W, isRed(piece) ? H - 1 - Math.floor(i / W) : Math.floor(i / W)];
  const middle = 4 - Math.abs(x - 4);
  if (kind === 'p') return 10 + (y > 4 ? 9 + middle * 1.5 : 0) - (y === 9 ? 8 : 0);
  if (kind === 'n') return 42 + (y > 0 ? 2 : 0) + Math.min(y, 6) * 0.8 + middle * 0.8;
  if (kind === 'r') return 90 + (y > 0 ? 2 : 0) + middle * 0.5 + Math.min(y, 6) * 0.4;
  if (kind === 'c') return 46 + middle * 0.9;
  return worth[kind]!;
};
const even = (s: State) => s.board.reduce((sum, x, i) => (x ? sum + (isRed(x) === s.red ? 1 : -1) * value(x, i) : sum), 0);
/** 還有得吃的時候再往下看幾步，免得剛好停在被吃掉之前 */
const settle = (s: State, low: number, high: number, left: number): number => {
  if (!s.board.includes(s.red ? 'K' : 'k')) return -20000;
  const now = even(s);
  if (now >= high || !left) return now;
  low = Math.max(low, now);
  const takes = rawMoves(s).filter((m) => s.board[m.to]).sort((a, b) => worth[s.board[b.to]!.toLowerCase()]! - worth[s.board[a.to]!.toLowerCase()]!);
  for (const m of takes) {
    low = Math.max(low, -settle(play(s, m), -high, -low, left - 1));
    if (low >= high) break;
  }
  return low;
};
export const think = (s: State, level: number, random: Random) => {
  const game: Board<State, Move> = {
    moves(q) {
      const list = q === s ? moves(q) : rawMoves(q);
      const gain = (m: Move) => (q.board[m.to] ? worth[q.board[m.to]!.toLowerCase()]! * 10 - worth[q.board[m.from]!.toLowerCase()]! : 0);
      return list.map((m) => [m, gain(m)] as const).sort((a, b) => b[1] - a[1]).map(([m]) => m);
    },
    play,
    score: (q) => settle(q, -30000, 30000, level ? 3 : 0),
  };
  return bestMove(game, s, level < 2 ? level + 1 : 3, random, [9, 2, 1][level]);
};
/** 玩家吃掉的分數 */
export const captured = (s: State) => {
  const full = [...start].filter((x) => x > 'a').reduce((sum, x) => sum + (x === 'k' ? 0 : worth[x]!), 0);
  return Math.round(full - s.board.reduce((sum, x) => sum + (x > 'a' && x !== 'k' ? worth[x]! : 0), 0));
};
