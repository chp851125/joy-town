import { pick, type Random } from '../../game-kit/random';

/** 數字滑塊。0 是空格，從排好的樣子倒著打亂，所以一定解得開。 */
export const levels = [{ name: '簡單 3×3', n: 3, score: 200, par: 60 }, { name: '普通 4×4', n: 4, score: 600, par: 180 }, { name: '困難 5×5', n: 5, score: 1200, par: 400 }] as const;
export interface State { n: number; cells: number[]; moves: number; time: number }
const near = (n: number, a: number, b: number) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
export const isDone = (s: State) => s.cells.every((x, i) => x === (i + 1) % s.cells.length);
export const create = (random: Random, n: number): State => {
  const cells = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
  let last = -1;
  for (let i = 0; i < n ** 4 * 2 || cells.every((x, k) => x === (k + 1) % (n * n)); i++) {
    const hole = cells.indexOf(0);
    const to = pick([...cells.keys()].filter((k) => near(n, hole, k) && k !== last), random);
    [cells[hole], cells[to]] = [cells[to]!, 0];
    last = hole;
  }
  return { n, cells, moves: 0, time: 0 };
};
/** 點同一排或同一列的任何一塊，中間的會一起滑；回傳滑了幾塊 */
export const slide = (s: State, at: number) => {
  const hole = s.cells.indexOf(0);
  if (at === hole || at < 0) return 0;
  const step = Math.floor(at / s.n) === Math.floor(hole / s.n) ? Math.sign(at - hole) : at % s.n === hole % s.n ? Math.sign(at - hole) * s.n : 0;
  if (!step) return 0;
  let count = 0;
  for (let i = hole; i !== at; i += step) {
    s.cells[i] = s.cells[i + step]!;
    count++;
  }
  s.cells[at] = 0;
  s.moves += count;
  return count;
};
