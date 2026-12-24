import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';

/** 跳豆子（單人跳棋）。跳過旁邊的豆子就把它拿掉，只剩一顆過關。o 是豆子、. 是洞、空白不能放。 */
export const boards = [
  { name: '十字', map: ['  ...  ', '  .o.  ', '..ooo..', '...o...', '...o...', '  ...  ', '  ...  '] },
  { name: '加號', map: ['  ...  ', '  .o.  ', '...o...', '.ooooo.', '...o...', '  .o.  ', '  ...  '] },
  { name: '暖爐', map: ['  ooo  ', '  ooo  ', '..ooo..', '..o.o..', '.......', '  ...  ', '  ...  '] },
  { name: '金字塔', map: ['  ...  ', '  .o.  ', '..ooo..', '.ooooo.', 'ooooooo', '  ...  ', '  ...  '] },
  { name: '整盤', map: ['  ooo  ', '  ooo  ', 'ooooooo', 'ooo.ooo', 'ooooooo', '  ooo  ', '  ooo  '] },
] as const;
export const [N, CELL, LEFT] = [7, 62, 23];
export type Hole = 0 | 1 | -1;
export interface State { score: number; over: boolean; level: number; holes: Hole[]; from: number; undo: Hole[][]; rest: number; drag: boolean; solved: number; lastLeft: number }
export const read = (level: number): Hole[] => boards[level]!.map.flatMap((row) => [...row].map((c): Hole => (c === 'o' ? 1 : c === '.' ? 0 : -1)));
export const left = (holes: Hole[]) => holes.filter((x) => x === 1).length;
/** 從 a 跳到 b 會拿掉哪一顆，不能跳是 -1 */
export const over = (holes: Hole[], a: number, b: number) => {
  const [dx, dy] = [(b % N) - (a % N), Math.floor(b / N) - Math.floor(a / N)];
  if (Math.abs(dx) + Math.abs(dy) !== 2 || (dx && dy)) return -1;
  const mid = (a + b) / 2;
  return holes[a] === 1 && holes[b] === 0 && holes[mid] === 1 ? mid : -1;
};
export const moves = (holes: Hole[]) => holes.flatMap((_, a) => [2, -2, 2 * N, -2 * N].flatMap((d) => (a + d >= 0 && a + d < N * N && over(holes, a, a + d) >= 0 ? [[a, a + d] as const] : [])));
export const spot = (i: number) => ({ x: LEFT + (i % N) * CELL + CELL / 2, y: LEFT + Math.floor(i / N) * CELL + CELL / 2 });
const cellAt = (at: { x: number; y: number }) => {
  const [x, y] = [Math.floor((at.x - LEFT) / CELL), Math.floor((at.y - LEFT) / CELL)];
  return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
};
const load = (level: number) => ({ level, holes: read(level), from: -1, undo: [], rest: 0, drag: false });
const go = (s: State, to: number): Cue[] => {
  const mid = over(s.holes, s.from, to);
  if (mid < 0) return [];
  s.undo.push([...s.holes]);
  s.holes[s.from] = s.holes[mid] = 0;
  s.holes[to] = 1;
  s.from = moves(s.holes).some(([a]) => a === to) ? to : -1;
  const { x, y } = spot(to);
  if (left(s.holes) === 1) {
    s.rest = 1.6;
    s.solved++;
    s.score += 100 + s.level * 50;
    return [['great', `只剩一顆！+${100 + s.level * 50}`, 240, 200]];
  }
  if (moves(s.holes).length) return [['tap']];
  return [['bad', `還剩 ${left(s.holes)} 顆，跳不動了`, x, y - 30]];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, solved: 0, lastLeft: 0, ...load(0) }),
  step(s, dt) {
    if (!s.rest || (s.rest = Math.max(0, s.rest - dt))) return [];
    if (s.level + 1 < boards.length) Object.assign(s, load(s.level + 1));
    else [s.lastLeft, s.over] = [left(s.holes), true];
    return [];
  },
  down(s, at) {
    if (s.rest) return [];
    const i = cellAt(at);
    s.drag = false;
    if (i < 0) return [];
    if (s.holes[i] === 1) {
      [s.from, s.drag] = [i, true];
      return [['tap']];
    }
    return s.from >= 0 ? go(s, i) : [];
  },
  /* 也可以直接拖過去 */
  up(s, at) {
    const i = cellAt(at);
    if (!s.drag || s.rest || i < 0 || i === s.from) return [];
    s.drag = false;
    return go(s, i);
  },
  choose(s, tool) {
    if (s.rest) return [];
    if (tool === 0) {
      const last = s.undo.pop();
      if (last) [s.holes, s.from] = [last, -1];
    } else if (tool === 1) Object.assign(s, load(s.level));
    else {
      /* 跳過這關；最後一關照剩幾顆算分 */
      if (s.level === boards.length - 1) s.score += Math.max(0, 33 - left(s.holes)) * 5;
      s.rest = 0.01;
    }
    return [];
  },
};
