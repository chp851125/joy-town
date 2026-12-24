import { shuffle, type Random } from '../../game-kit/random';

export const levels = [
  { name: '簡單 9×9', w: 9, h: 9, mines: 10, bonus: 200 },
  { name: '普通 14×11', w: 14, h: 11, mines: 24, bonus: 500 },
  { name: '困難 19×14', w: 19, h: 14, mines: 50, bonus: 1000 },
] as const;
export interface Cell { mine: boolean; near: number; open: boolean; flag: boolean }
export interface State { w: number; h: number; mines: number; cells: Cell[]; ready: boolean; lost: boolean }

export const create = (w: number, h: number, mines: number): State => ({ w, h, mines, ready: false, lost: false, cells: Array.from({ length: w * h }, () => ({ mine: false, near: 0, open: false, flag: false })) });
export const around = (s: State, at: number) => {
  const [x, y] = [at % s.w, Math.floor(at / s.w)];
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < s.w && y + dy >= 0 && y + dy < s.h) out.push((y + dy) * s.w + x + dx);
  return out;
};
/** 第一下打開後才埋地雷，第一格和周圍一定安全 */
const bury = (s: State, first: number, random: Random) => {
  const safe = new Set([first, ...around(s, first)]);
  for (const i of shuffle([...s.cells.keys()].filter((i) => !safe.has(i)), random).slice(0, s.mines)) s.cells[i]!.mine = true;
  s.cells.forEach((cell, i) => (cell.near = around(s, i).filter((x) => s.cells[x]!.mine).length));
  s.ready = true;
};
/** 回傳這次打開幾格 */
export const open = (s: State, at: number, random: Random): number => {
  if (s.lost || s.cells[at]!.flag || s.cells[at]!.open) return 0;
  if (!s.ready) bury(s, at, random);
  if (s.cells[at]!.mine) {
    s.cells[at]!.open = s.lost = true;
    return 0;
  }
  const queue = [at];
  let count = 0;
  while (queue.length) {
    const i = queue.pop()!;
    const cell = s.cells[i]!;
    if (cell.open || cell.flag) continue;
    cell.open = true;
    count++;
    if (!cell.near) queue.push(...around(s, i));
  }
  return count;
};
export const flag = (s: State, at: number) => {
  const cell = s.cells[at]!;
  if (cell.open || s.lost) return false;
  cell.flag = !cell.flag;
  return true;
};
/** 點已打開的數字：旗子夠了就一次打開周圍 */
export const chord = (s: State, at: number, random: Random) => {
  const cell = s.cells[at]!;
  const near = around(s, at);
  if (!cell.open || !cell.near || near.filter((i) => s.cells[i]!.flag).length !== cell.near) return 0;
  return near.reduce((sum, i) => sum + open(s, i, random), 0);
};
export const opened = (s: State) => s.cells.filter((x) => x.open && !x.mine).length;
export const flags = (s: State) => s.cells.filter((x) => x.flag).length;
export const isWon = (s: State) => !s.lost && opened(s) === s.cells.length - s.mines;
