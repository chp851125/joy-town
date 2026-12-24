import type { Point } from '../../game-kit/wipe';

/** 切香皂。外面一層切掉，裡面藏著一張圖；再切一次才全部變成小方塊。 */
export const [COLS, ROWS, C] = [12, 6, 34];
export const [X, Y] = [320 - (COLS * C) / 2, 150];
export const soaps = [{ name: '草莓牛奶', colors: ['#ffb3c8', '#fffdf8'] }, { name: '海鹽薄荷', colors: ['#8fe3f0', '#c9f5e4'] }, { name: '芋頭布丁', colors: ['#c9a0f5', '#ffe27a'] }, { name: '西瓜蘇打', colors: ['#7ddc9a', '#ff8fa3'] }];
/** 藏在裡面的圖：愛心、小魚、貓、星星 */
const art = [
  ['.##....##...', '#####.####..', '###########.', '.#########..', '...#####....', '.....#......'],
  ['............', '...#####...#', '.########.##', '##.#########', '.########.##', '...#####...#'],
  ['.#.......#..', '.##.....##..', '.#########..', '.##.###.##..', '.####.####..', '..#######...'],
  ['.....##.....', '.....##.....', '.##########.', '...######...', '..###..###..', '..#......#..'],
];
export const hidden = (soap: number, x: number, y: number) => art[soap]![y]![x] === '#';
/** 每格還有幾層：2 是外皮，1 是裡面的圖，0 是切掉了 */
export interface State { soap: number; cells: number[]; score: number; combo: number }
export const create = (): State => ({ soap: 0, cells: Array<number>(COLS * ROWS).fill(2), score: 0, combo: 0 });
/** 香皂裡的花紋，每塊不一樣 */
export const tint = (soap: number, x: number, y: number) => (soap === 0 ? Number((x + y) % 4 < 2) : soap === 1 ? Number(y % 2 === 0) : Number((x - 5.5) ** 2 + (y * 1.7 - 4.2) ** 2 < 14));
/** 刀子碰到的方塊：上面那格要比它薄才切得到。外皮全部切完才輪到裡面。 */
export const cut = (s: State, at: Point): number => {
  const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return -1;
  const i = y * COLS + x;
  const now = s.cells[i]!;
  if (!now || (y > 0 && s.cells[i - COLS]! >= now) || (now === 1 && s.cells.includes(2))) return -1;
  s.cells[i] = now - 1;
  s.score += 2;
  return i;
};
export const left = (s: State) => s.cells.reduce((a, b) => a + b, 0);
export const next = (s: State) => {
  s.score += 50;
  if (s.soap + 1 >= soaps.length) return false;
  s.soap++;
  s.cells.fill(2);
  return true;
};
