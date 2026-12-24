import type { TrayRules } from '../../game-kit/tray';
import { pick, shuffle, type Random } from '../../game-kit/random';
import { neighbors } from '../../game-kit/grid';

/** 把配菜拼進便當盒，剛好填滿。題目是把便當盒切開做出來的，一定有解。 */
export const CELL = 44;
export const SMALL = 0.62;
export interface Piece { cells: [number, number][]; w: number; h: number; food: number; x: number; y: number; at: number; homeX: number; homeY: number }
export interface State { score: number; over: boolean; level: number; w: number; h: number; walls: Uint8Array; board: Int8Array; pieces: Piece[]; grab: number; dx: number; dy: number; rest: number; seconds: number; moves: number; hints: number }
export const LEVELS = [{ w: 4, h: 3, n: 3, walls: 0 }, { w: 5, h: 4, n: 5, walls: 0 }, { w: 5, h: 5, n: 6, walls: 1 }, { w: 6, h: 5, n: 7, walls: 2 }, { w: 7, h: 5, n: 8, walls: 2 }, { w: 7, h: 6, n: 10, walls: 3 }, { w: 8, h: 6, n: 11, walls: 4 }, { w: 9, h: 6, n: 12, walls: 4 }];
export const origin = (s: { w: number; h: number }) => ({ x: 240 - (s.w * CELL) / 2, y: 148 - (s.h * CELL) / 2 });
/** 把盒子隨機切成 n 塊，每塊都連在一起 */
export const slice = (w: number, h: number, n: number, holes: number, random: Random) => {
  for (let tries = 0; tries < 400; tries++) {
    const owner = new Int8Array(w * h).fill(-1);
    for (const i of shuffle([0, w - 1, w * (h - 1), w * h - 1, ...Array.from({ length: w * h }, (_, i) => i)], random).slice(0, holes)) owner[i] = -2;
    const free = () => owner.reduce<number[]>((list, x, i) => (x === -1 ? [...list, i] : list), []);
    shuffle(free(), random).slice(0, n).forEach((i, k) => (owner[i] = k));
    const size = Array<number>(n).fill(1);
    while (free().length) {
      /* 小塊先長大，大小才會平均 */
      const edge = free().flatMap((i) => neighbors(i, w, h).filter((j) => j >= 0 && owner[j]! >= 0).map((j) => [i, owner[j]!] as const));
      if (!edge.length) break;
      const small = Math.min(...edge.map(([, k]) => size[k]!));
      const [i, k] = pick(edge.filter(([, x]) => size[x]! === small || random() < 0.1), random);
      if (owner[i] !== -1) continue;
      owner[i] = k;
      size[k]!++;
    }
    if (!free().length && Math.min(...size) >= 2 && Math.max(...size) <= 6) return owner;
  }
  throw new Error('切不出便當');
};
const deal = (level: number, random: Random) => {
  const { w, h, n, walls } = LEVELS[level]!;
  const owner = slice(w, h, n, walls, random);
  const pieces = shuffle(Array.from({ length: n }, (_, k) => k), random).map((k, i): Piece => {
    const list = [...owner.keys()].filter((x) => owner[x] === k).map((x) => [x % w, Math.floor(x / w)] as [number, number]);
    const [left, top] = [Math.min(...list.map((c) => c[0])), Math.min(...list.map((c) => c[1]))];
    const cells = list.map(([x, y]) => [x - left, y - top] as [number, number]);
    return { cells, w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1, food: i % 8, x: 0, y: 0, at: -1, homeX: 0, homeY: 0 };
  });
  /* 下面的盤子排成一到兩排 */
  const rows = n > 6 ? 2 : 1;
  const per = Math.ceil(n / rows);
  pieces.forEach((q, i) => {
    const [row, col] = [Math.floor(i / per), i % per];
    const count = Math.min(per, n - row * per);
    q.homeX = 240 + (col - (count - 1) / 2) * (464 / Math.max(count, 3)) - (q.w * CELL * SMALL) / 2;
    q.homeY = (rows === 1 ? 382 : 338 + row * 92) - (q.h * CELL * SMALL) / 2;
    [q.x, q.y] = [q.homeX, q.homeY];
  });
  return { level, w, h, walls: Uint8Array.from(owner, (x) => Number(x === -2)), board: new Int8Array(w * h).fill(-1), pieces, grab: -1, rest: 0, seconds: 0 };
};
export const fits = (s: State, q: Piece, x: number, y: number) => q.cells.every(([cx, cy]) => {
  const [bx, by] = [x + cx, y + cy];
  return bx >= 0 && by >= 0 && bx < s.w && by < s.h && !s.walls[by * s.w + bx] && s.board[by * s.w + bx]! < 0;
});
export const lift = (s: State, k: number) => {
  const q = s.pieces[k]!;
  q.at = -1;
  s.board.forEach((x, i) => x === k && (s.board[i] = -1));
};
export const put = (s: State, k: number, x: number, y: number) => {
  const [q, o] = [s.pieces[k]!, origin(s)];
  q.at = y * s.w + x;
  for (const [cx, cy] of q.cells) s.board[(y + cy) * s.w + x + cx] = k;
  [q.x, q.y] = [o.x + x * CELL, o.y + y * CELL];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, dx: 0, dy: 0, moves: 0, hints: 0, ...deal(0, random) }),
  down(s, at) {
    if (s.rest > 0) return [];
    let [best, far] = [-1, 26];
    s.pieces.forEach((q, k) => {
      const size = CELL * (q.at < 0 ? SMALL : 1);
      for (const [cx, cy] of q.cells) {
        const d = Math.max(Math.abs(at.x - q.x - (cx + 0.5) * size), Math.abs(at.y - q.y - (cy + 0.5) * size)) - size / 2;
        if (d < Math.min(far, 14)) [best, far] = [k, d];
      }
    });
    if (best < 0) return [];
    const q = s.pieces[best]!;
    const grow = q.at < 0 ? 1 / SMALL : 1;
    s.grab = best;
    s.dx = (at.x - q.x) * grow;
    /* 手指會擋住，所以往上抬一點 */
    s.dy = (at.y - q.y) * grow + (q.at < 0 ? 14 : 0);
    lift(s, best);
    [q.x, q.y] = [at.x - s.dx, at.y - s.dy];
    return [['tap']];
  },
  up(s) {
    const k = s.grab;
    const q = s.pieces[k];
    s.grab = -1;
    if (!q) return [];
    s.moves++;
    const o = origin(s);
    const [x, y] = [Math.round((q.x - o.x) / CELL), Math.round((q.y - o.y) / CELL)];
    if (!fits(s, q, x, y)) {
      [q.x, q.y] = [q.homeX, q.homeY];
      return [];
    }
    put(s, k, x, y);
    if (s.pieces.some((i) => i.at < 0)) return [['pop']];
    s.rest = 1.8;
    s.score += 100 + s.level * 30 + Math.max(0, Math.round(60 - s.seconds));
    return [['great', '蓋上蓋子！']];
  },
  choose(s) {
    /* 全部拿出來重排 */
    s.pieces.forEach((q, k) => {
      lift(s, k);
      [q.x, q.y] = [q.homeX, q.homeY];
    });
    s.grab = -1;
    return [['pop']];
  },
  step(s, dt, random, hand) {
    s.seconds += dt;
    const q = s.pieces[s.grab];
    if (q) [q.x, q.y] = [hand.x - s.dx, hand.y - s.dy];
    if (s.rest <= 0 || (s.rest -= dt) > 0) return [];
    if (s.level + 1 >= LEVELS.length) {
      s.over = true;
      return [['great']];
    }
    Object.assign(s, deal(s.level + 1, random));
    return [['good', `第 ${s.level + 1} 個便當`]];
  },
};
