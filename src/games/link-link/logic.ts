import { shuffle, type Random } from '../../game-kit/random';

/** 連連看。四周多留一圈空的，線可以從外面繞；最多轉兩次彎。 */
export const [W, H] = [14, 9];
export const KINDS = 16;
export interface State { cells: number[]; level: number; time: number; score: number; hints: number; mixes: number; combo: number; since: number }
export const inner = Array.from({ length: W * H }, (_, i) => i).filter((i) => i % W > 0 && i % W < W - 1 && i >= W && i < W * (H - 1));
export const timeOf = (level: number) => Math.max(80, 190 - level * 12);
export const create = (random: Random, level = 1, score = 0, hints = 3, mixes = 2): State => {
  const cells = Array<number>(W * H).fill(-1);
  const kinds = Math.min(KINDS, 9 + level * 2);
  const list = shuffle(Array.from({ length: inner.length }, (_, i) => Math.floor(i / 2) % kinds), random);
  inner.forEach((at, i) => (cells[at] = list[i]!));
  const s: State = { cells, level, time: timeOf(level), score, hints, mixes, combo: 0, since: 9 };
  while (!findPair(s)) mix(s, random);
  return s;
};
const straight = (s: State, a: number, b: number) => {
  const step = a % W === b % W ? W : Math.floor(a / W) === Math.floor(b / W) ? 1 : 0;
  if (!step) return false;
  for (let i = Math.min(a, b) + step; i < Math.max(a, b); i += step) if (s.cells[i]! >= 0) return false;
  return true;
};
/** 回傳連線經過的格子（含頭尾），連不到是 undefined */
export const connect = (s: State, a: number, b: number): number[] | undefined => {
  if (a === b || s.cells[a]! < 0 || s.cells[a] !== s.cells[b]) return undefined;
  if (straight(s, a, b)) return [a, b];
  const empty = (i: number) => s.cells[i]! < 0;
  let best: number[] | undefined;
  let short = Infinity;
  const far = (x: number, y: number) => Math.abs((x % W) - (y % W)) + Math.abs(Math.floor(x / W) - Math.floor(y / W));
  const offer = (path: number[]) => {
    const d = path.slice(1).reduce((sum, x, i) => sum + far(x, path[i]!), 0);
    if (d < short) [best, short] = [path, d];
  };
  const [ax, ay, bx, by] = [a % W, Math.floor(a / W), b % W, Math.floor(b / W)];
  for (let x = 0; x < W; x++) {
    const [p, q] = [ay * W + x, by * W + x];
    if ((p === a || empty(p)) && (q === b || empty(q)) && (p === a || straight(s, a, p)) && (p === q || straight(s, p, q)) && (q === b || straight(s, q, b))) offer([a, p, q, b]);
  }
  for (let y = 0; y < H; y++) {
    const [p, q] = [y * W + ax, y * W + bx];
    if ((p === a || empty(p)) && (q === b || empty(q)) && (p === a || straight(s, a, p)) && (p === q || straight(s, p, q)) && (q === b || straight(s, q, b))) offer([a, p, q, b]);
  }
  return best;
};
export const findPair = (s: State): [number, number] | undefined => {
  const left = inner.filter((i) => s.cells[i]! >= 0);
  for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) if (connect(s, left[i]!, left[j]!)) return [left[i]!, left[j]!];
  return undefined;
};
export const mix = (s: State, random: Random) => {
  const left = inner.filter((i) => s.cells[i]! >= 0);
  const kinds = shuffle(left.map((i) => s.cells[i]!), random);
  left.forEach((at, i) => (s.cells[at] = kinds[i]!));
};
/** 消掉後如果沒得連就自動重排 */
export const link = (s: State, a: number, b: number, random: Random) => {
  const path = connect(s, a, b);
  if (!path) return undefined;
  s.cells[a] = s.cells[b] = -1;
  s.combo = s.since < 3 ? s.combo + 1 : 1;
  s.since = 0;
  s.score += 10 + Math.min(10, s.combo - 1) * 2;
  while (!isClear(s) && !findPair(s)) mix(s, random);
  return path;
};
export const isClear = (s: State) => inner.every((i) => s.cells[i]! < 0);
