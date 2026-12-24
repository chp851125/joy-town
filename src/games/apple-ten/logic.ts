import { int, shuffle, type Random } from '../../game-kit/random';

/** 蘋果湊十。框起來的蘋果加起來剛好是 10 就會消掉。 */
export const [W, H, TIME] = [17, 10, 120];
export interface State { cells: number[]; time: number; score: number; hint: number }
export interface Area { x1: number; y1: number; x2: number; y2: number }
/** 總和一定是 10 的倍數，才有機會全部清空 */
export const create = (random: Random): State => {
  const cells = Array.from({ length: W * H }, () => int(1, 9, random));
  let extra = cells.reduce((a, b) => a + b, 0) % 10;
  for (const i of shuffle(cells.map((_, n) => n), random)) {
    const cut = Math.min(extra, cells[i]! - 1);
    cells[i]! -= cut;
    extra -= cut;
    if (!extra) break;
  }
  return { cells, time: TIME, score: 0, hint: 0 };
};
export const inArea = (a: Area) => {
  const list: number[] = [];
  for (let y = Math.max(0, Math.min(a.y1, a.y2)); y <= Math.min(H - 1, Math.max(a.y1, a.y2)); y++)
    for (let x = Math.max(0, Math.min(a.x1, a.x2)); x <= Math.min(W - 1, Math.max(a.x1, a.x2)); x++) list.push(y * W + x);
  return list;
};
export const sum = (s: State, a: Area) => inArea(a).reduce((n, i) => n + s.cells[i]!, 0);
/** 剛好 10 就消掉，回傳消掉的格子 */
export const take = (s: State, a: Area): number[] => {
  if (sum(s, a) !== 10 || !s.time) return [];
  const gone = inArea(a).filter((i) => s.cells[i]);
  for (const i of gone) s.cells[i] = 0;
  s.score += gone.length;
  return gone;
};
/** 還有沒有框得出來的，從小的開始找 */
export const find = (s: State): Area | undefined => {
  let best: Area | undefined;
  let size = Infinity;
  for (let y1 = 0; y1 < H; y1++) for (let x1 = 0; x1 < W; x1++) {
    let limit = W;
    const columns = Array<number>(W).fill(0);
    for (let y2 = y1; y2 < H && limit > x1; y2++) {
      let total = 0;
      for (let x2 = x1; x2 < limit; x2++) {
        columns[x2]! += s.cells[y2 * W + x2]!;
        total += columns[x2]!;
        if (total === 10 && (x2 - x1 + 1) * (y2 - y1 + 1) < size) {
          size = (x2 - x1 + 1) * (y2 - y1 + 1);
          best = { x1, y1, x2, y2 };
        }
        if (total >= 10) {
          if (total > 10) limit = x2;
          break;
        }
      }
    }
  }
  return best;
};
export const step = (s: State, dt: number) => {
  s.time = Math.max(0, s.time - dt);
  s.hint = Math.max(0, s.hint - dt);
};
