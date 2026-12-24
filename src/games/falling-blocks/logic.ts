import { shuffle, type Random } from '../../game-kit/random';

/** 俄羅斯方塊。七種方塊輪流掉下來，橫排填滿就消掉。 */
export const [W, H] = [10, 20];
export const shapes: [number, number][][] = [
  [[0, 1], [1, 1], [2, 1], [3, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
];
const span = (kind: number) => (kind === 0 ? 3 : kind === 3 ? 3 : 2);
export interface Piece { kind: number; x: number; y: number; cells: [number, number][] }
export interface State { grid: number[]; now: Piece; queue: number[]; hold: number; held: boolean; timer: number; lock: number; moves: number; score: number; lines: number; combo: number; over: boolean }
export type Cleared = number[] | undefined;
const spawn = (kind: number): Piece => ({ kind, x: 3, y: 0, cells: shapes[kind]!.map(([x, y]) => [x, y]) });
const fill = (s: Pick<State, 'queue'>, random: Random) => {
  while (s.queue.length < 7) s.queue.push(...shuffle([0, 1, 2, 3, 4, 5, 6], random));
};
export const create = (random: Random): State => {
  const s = { grid: Array<number>(W * H).fill(-1), queue: [], hold: -1, held: false, timer: 0, lock: 0, moves: 0, score: 0, lines: 0, combo: 0, over: false } as unknown as State;
  fill(s, random);
  s.now = spawn(s.queue.shift()!);
  return s;
};
export const levelOf = (s: State) => 1 + Math.floor(s.lines / 10);
export const pace = (s: State) => Math.max(0.05, 0.8 * 0.83 ** (levelOf(s) - 1));
export const fits = (s: State, q: Piece) => q.cells.every(([dx, dy]) => {
  const [x, y] = [q.x + dx, q.y + dy];
  return x >= 0 && x < W && y < H && (y < 0 || s.grid[y * W + x]! < 0);
});
const place = (s: State, q: Piece) => {
  if (s.over || !fits(s, q)) return false;
  s.now = q;
  /* 貼地後移動可以多撐一下，但不能無限拖 */
  if (s.moves++ < 15) s.lock = 0;
  return true;
};
export const shift = (s: State, dx: number) => place(s, { ...s.now, x: s.now.x + dx });
export const rotate = (s: State, way: 1 | -1 = 1) => {
  if (s.now.kind === 3) return true;
  const m = span(s.now.kind);
  const cells = s.now.cells.map(([x, y]): [number, number] => (way > 0 ? [m - y, x] : [y, m - x]));
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, 1], [-1, -1], [1, -1]] as const)
    if (place(s, { ...s.now, cells, x: s.now.x + dx, y: s.now.y + dy })) return true;
  return false;
};
export const landing = (s: State) => {
  const q = { ...s.now };
  while (fits(s, { ...q, y: q.y + 1 })) q.y++;
  return q;
};
const next = (s: State, kind: number) => {
  s.now = spawn(kind);
  s.timer = s.lock = s.moves = 0;
  if (!fits(s, s.now)) s.over = true;
};
const settle = (s: State, random: Random): number[] => {
  for (const [dx, dy] of s.now.cells) if (s.now.y + dy >= 0) s.grid[(s.now.y + dy) * W + s.now.x + dx] = s.now.kind;
  const full = Array.from({ length: H }, (_, y) => y).filter((y) => s.grid.slice(y * W, y * W + W).every((c) => c >= 0));
  for (const y of full) {
    s.grid.splice(y * W, W);
    s.grid.unshift(...Array<number>(W).fill(-1));
  }
  s.score += [0, 100, 300, 500, 800][full.length]! * levelOf(s) + (full.length ? s.combo * 50 : 0);
  s.combo = full.length ? s.combo + 1 : 0;
  s.lines += full.length;
  fill(s, random);
  next(s, s.queue.shift()!);
  s.held = false;
  return full;
};
/** 落地時回傳消掉的橫排，還沒落地是 undefined */
export const step = (s: State, dt: number, fast: boolean, random: Random): Cleared => {
  if (s.over) return undefined;
  s.timer += dt;
  const wait = fast ? Math.min(0.045, pace(s)) : pace(s);
  while (s.timer >= wait) {
    s.timer -= wait;
    if (!fits(s, { ...s.now, y: s.now.y + 1 })) break;
    s.now.y++;
    s.lock = 0;
    if (fast) s.score++;
  }
  if (fits(s, { ...s.now, y: s.now.y + 1 })) return undefined;
  return (s.lock += dt) < 0.5 ? undefined : settle(s, random);
};
export const drop = (s: State, random: Random) => {
  if (s.over) return [];
  const to = landing(s);
  s.score += (to.y - s.now.y) * 2;
  s.now = to;
  return settle(s, random);
};
/** 把現在的收起來換成之前收的，每次落地前只能換一次 */
export const swap = (s: State, random: Random) => {
  if (s.over || s.held) return false;
  const kind = s.hold;
  s.hold = s.now.kind;
  if (kind < 0) {
    next(s, s.queue.shift()!);
    fill(s, random);
  } else next(s, kind);
  s.held = true;
  return true;
};
