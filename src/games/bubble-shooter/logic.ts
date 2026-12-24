import { int, pick, type Random } from '../../game-kit/random';

/** 六角排列，單數列往右半格。0 是空的，1 到 5 是顏色。 */
export const [COLS, ROWS, R] = [14, 13, 17];
export const ROW_H = 30;
export const LEFT = 320 - COLS * R - R / 2;
export const TOP = 12;
export const ORIGIN = { x: 320, y: 440 };
export interface State { cells: number[]; shift: number; now: number; next: number; score: number; misses: number; level: number; cleared: number }
export const colorsOf = (level: number) => Math.min(5, 3 + Math.floor(level / 2));
export const position = (s: State, i: number) => {
  const [x, y] = [i % COLS, Math.floor(i / COLS)];
  return { x: LEFT + R + x * R * 2 + ((y + s.shift) % 2 ? R : 0), y: TOP + R + y * ROW_H };
};
const row = (level: number, random: Random) => {
  const out: number[] = [];
  /* 同色常常連在一起，比較好消 */
  for (let i = 0; i < COLS; i++) out.push(i && random() < 0.45 ? out[i - 1]! : int(1, colorsOf(level), random));
  return out;
};
export const create = (random: Random, level = 1, score = 0): State => {
  const s: State = { cells: Array<number>(COLS * ROWS).fill(0), shift: 0, now: 1, next: 1, score, misses: 0, level, cleared: 0 };
  s.cells.splice(0, COLS * 5, ...Array.from({ length: 5 }, () => row(level, random)).flat());
  s.now = draw(s, random);
  s.next = draw(s, random);
  return s;
};
/** 只發場上還有的顏色 */
const draw = (s: State, random: Random) => {
  const left = [...new Set(s.cells.filter(Boolean))];
  return left.length ? pick(left, random) : 1;
};
export const around = (s: State, i: number) => {
  const [x, y] = [i % COLS, Math.floor(i / COLS)];
  const d = (y + s.shift) % 2 ? 0 : -1;
  return ([[x - 1, y], [x + 1, y], [x + d, y - 1], [x + d + 1, y - 1], [x + d, y + 1], [x + d + 1, y + 1]] as const).filter(([a, b]) => a >= 0 && a < COLS && b >= 0 && b < ROWS).map(([a, b]) => b * COLS + a);
};
/** 算出射出去的路線和會停在哪一格 */
export const trace = (s: State, angle: number) => {
  let { x, y } = ORIGIN;
  let [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const path = [x, y];
  const taken = s.cells.flatMap((c, i) => (c ? [position(s, i)] : []));
  for (let n = 0; n < 700; n++) {
    x += dx * 4;
    y += dy * 4;
    if (x < LEFT + R || x > 640 - LEFT - R) {
      x = Math.max(LEFT + R, Math.min(640 - LEFT - R, x));
      dx *= -1;
      path.push(x, y);
    }
    if (y <= TOP + R || taken.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < (R * 1.75) ** 2)) break;
  }
  path.push(x, y);
  let cell = -1;
  let best = Infinity;
  s.cells.forEach((c, i) => {
    if (c || (i >= COLS && !around(s, i).some((j) => s.cells[j]))) return;
    const q = position(s, i);
    const d = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (d < best) [best, cell] = [d, i];
  });
  return { path, cell };
};
export const swap = (s: State) => ([s.now, s.next] = [s.next, s.now]);
export interface Result { popped: number[]; fell: number[]; pushed: boolean }
export const land = (s: State, cell: number, random: Random): Result => {
  s.cells[cell] = s.now;
  const color = s.now;
  const group = new Set([cell]);
  for (const i of group) for (const j of around(s, i)) if (s.cells[j] === color) group.add(j);
  const popped = group.size >= 3 ? [...group] : [];
  for (const i of popped) s.cells[i] = 0;
  const hang = new Set(Array.from({ length: COLS }, (_, i) => i).filter((i) => s.cells[i]));
  for (const i of hang) for (const j of around(s, i)) if (s.cells[j]) hang.add(j);
  const fell = popped.length ? s.cells.flatMap((c, i) => (c && !hang.has(i) ? [i] : [])) : [];
  for (const i of fell) s.cells[i] = 0;
  s.score += popped.length * 10 + fell.length * 20;
  s.cleared += popped.length + fell.length;
  let pushed = false;
  if (!popped.length && ++s.misses >= Math.max(4, 7 - Math.floor(s.level / 2))) {
    s.misses = 0;
    s.shift ^= 1;
    s.cells = [...row(s.level, random), ...s.cells.slice(0, -COLS)];
    pushed = true;
  }
  s.now = s.next;
  s.next = draw(s, random);
  if (!s.cells.includes(s.now)) s.now = draw(s, random);
  return { popped, fell, pushed };
};
export const isClear = (s: State) => !s.cells.some(Boolean);
/** 泡泡碰到最下面一排就輸 */
export const isLost = (s: State) => s.cells.slice(COLS * (ROWS - 1)).some(Boolean);
