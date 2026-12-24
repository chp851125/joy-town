import type { Point } from '../../game-kit/wipe';

/** 切香皂。從最上面那層開始，一刀一刀切成小方塊。 */
export const [COLS, ROWS, C] = [12, 6, 34];
export const [X, Y] = [320 - (COLS * C) / 2, 150];
export const soaps = [{ name: '草莓牛奶', colors: ['#ffb3c8', '#fffdf8'] }, { name: '海鹽薄荷', colors: ['#8fe3f0', '#c9f5e4'] }, { name: '芋頭布丁', colors: ['#c9a0f5', '#ffe27a'] }];
export interface State { soap: number; cells: boolean[]; score: number; combo: number }
export const create = (): State => ({ soap: 0, cells: Array<boolean>(COLS * ROWS).fill(true), score: 0, combo: 0 });
/** 香皂裡的花紋，每塊不一樣 */
export const tint = (soap: number, x: number, y: number) => (soap === 0 ? Number((x + y) % 4 < 2) : soap === 1 ? Number(y % 2 === 0) : Number((x - 5.5) ** 2 + (y * 1.7 - 4.2) ** 2 < 14));
/** 刀子碰到的方塊：上面還有東西壓著就切不到 */
export const cut = (s: State, at: Point): number => {
  const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return -1;
  const i = y * COLS + x;
  if (!s.cells[i] || (y > 0 && s.cells[i - COLS])) return -1;
  s.cells[i] = false;
  s.score += 2;
  return i;
};
export const left = (s: State) => s.cells.filter(Boolean).length;
export const next = (s: State) => {
  s.score += 50;
  if (s.soap + 1 >= soaps.length) return false;
  s.soap++;
  s.cells.fill(true);
  return true;
};
