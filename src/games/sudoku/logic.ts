import { shuffle, type Random } from '../../game-kit/random';

/** 數獨，保證只有一個答案 */
export const levels = [{ name: '簡單', holes: 36, score: 300 }, { name: '普通', holes: 45, score: 600 }, { name: '困難', holes: 52, score: 1000 }] as const;
export interface State { answer: number[]; given: boolean[]; cells: number[]; notes: Set<number>[]; mistakes: number; time: number; hints: number }
export const units = (at: number) => {
  const [x, y] = [at % 9, Math.floor(at / 9)];
  const [bx, by] = [x - (x % 3), y - (y % 3)];
  return new Set(Array.from({ length: 9 }, (_, i) => [y * 9 + i, i * 9 + x, (by + Math.floor(i / 3)) * 9 + bx + (i % 3)]).flat());
};
const peers = Array.from({ length: 81 }, (_, i) => [...units(i)].filter((x) => x !== i));
const options = (cells: number[], at: number) => {
  let used = 0;
  for (const i of peers[at]!) used |= 1 << cells[i]!;
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !(used & (1 << n)));
};
/** 數有幾個解，數到 limit 就停；每次挑選擇最少的格子 */
export const solve = (cells: number[], limit = 1, order = (list: number[]) => list): { count: number; first?: number[] } => {
  let count = 0;
  let first: number[] | undefined;
  const go = () => {
    let at = -1;
    let best: number[] = [];
    for (let i = 0; i < 81; i++) {
      if (cells[i]) continue;
      const list = options(cells, i);
      if (at < 0 || list.length < best.length) [at, best] = [i, list];
      if (best.length < 2) break;
    }
    if (at < 0) {
      first ??= [...cells];
      count++;
      return;
    }
    for (const n of order(best)) {
      cells[at] = n;
      go();
      cells[at] = 0;
      if (count >= limit) return;
    }
  };
  go();
  return { count, first };
};
export const create = (random: Random, holes: number): State => {
  const answer = solve(Array<number>(81).fill(0), 1, (list) => shuffle(list, random)).first!;
  const cells = [...answer];
  let left = holes;
  for (const at of shuffle([...cells.keys()], random)) {
    if (!left) break;
    const n = cells[at]!;
    cells[at] = 0;
    if (solve([...cells], 2).count === 1) left--;
    else cells[at] = n;
  }
  return { answer, given: cells.map(Boolean), cells, notes: cells.map(() => new Set()), mistakes: 0, time: 0, hints: 3 };
};
/** 填錯會記一次失誤，但先留在上面讓你看到 */
export const put = (s: State, at: number, n: number): 'right' | 'wrong' | 'clear' | '' => {
  if (s.given[at] || (s.cells[at] && s.cells[at] === s.answer[at])) return '';
  if (!n || s.cells[at] === n) {
    s.cells[at] = 0;
    return 'clear';
  }
  s.cells[at] = n;
  if (n !== s.answer[at]) {
    s.mistakes++;
    return 'wrong';
  }
  for (const i of peers[at]!) s.notes[i]!.delete(n);
  return 'right';
};
export const note = (s: State, at: number, n: number) => {
  if (s.cells[at]) return;
  const set = s.notes[at]!;
  set.has(n) ? set.delete(n) : set.add(n);
};
export const hint = (s: State, at: number) => {
  const target = at >= 0 && s.cells[at] !== s.answer[at] ? at : s.cells.findIndex((x, i) => x !== s.answer[i]);
  if (!s.hints || target < 0) return -1;
  s.hints--;
  s.cells[target] = s.answer[target]!;
  s.given[target] = true;
  return target;
};
export const isDone = (s: State) => s.cells.every((x, i) => x === s.answer[i]);
export const MISTAKES = 5;
