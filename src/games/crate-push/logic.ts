import { steps, type Direction } from '../../game-kit/pen';
import { levels } from './levels';

/** 推箱子。# 牆、. 目標、$ 箱子、* 放好的箱子、@ 玩家、+ 站在目標上的玩家。 */
export { levels };
export interface State { w: number; h: number; walls: boolean[]; goals: number[]; boxes: number[]; me: number; moves: number; pushes: number; past: { me: number; boxes: number[] }[] }
export const create = (level: number): State => {
  const rows = levels[level]!;
  const w = Math.max(...rows.map((x) => x.length));
  const map = rows.map((x) => x.padEnd(w)).join('');
  const find = (chars: string) => [...map].flatMap((c, i) => (chars.includes(c) ? [i] : []));
  return { w, h: rows.length, walls: [...map].map((c) => c === '#'), goals: find('.*+'), boxes: find('$*'), me: find('@+')[0]!, moves: 0, pushes: 0, past: [] };
};
export const walk = (s: State, way: Direction): 'walk' | 'push' | '' => {
  const d = steps[way][0] + steps[way][1] * s.w;
  const next = s.me + d;
  if (s.walls[next]) return '';
  const box = s.boxes.indexOf(next);
  if (box >= 0 && (s.walls[next + d] || s.boxes.includes(next + d))) return '';
  s.past.push({ me: s.me, boxes: [...s.boxes] });
  if (box >= 0) {
    s.boxes[box] = next + d;
    s.pushes++;
  }
  s.me = next;
  s.moves++;
  return box >= 0 ? 'push' : 'walk';
};
export const undo = (s: State) => {
  const last = s.past.pop();
  if (!last) return false;
  Object.assign(s, last);
  s.moves++;
  return true;
};
export const isDone = (s: State) => s.boxes.every((x) => s.goals.includes(x));
/** 找出最少要推幾次；解不開回傳 -1。做關卡和測試用。 */
export const solve = (s: State, limit = 200000) => {
  const reach = (me: number, boxes: number[]) => {
    const seen = new Set([me]);
    for (const at of seen) for (const d of [1, -1, s.w, -s.w]) if (!s.walls[at + d] && !boxes.includes(at + d)) seen.add(at + d);
    return seen;
  };
  const key = (boxes: number[], area: Set<number>) => `${[...boxes].sort((a, b) => a - b).join()}|${Math.min(...area)}`;
  let list = [{ me: s.me, boxes: s.boxes }];
  const seen = new Set<string>();
  for (let depth = 0; list.length; depth++) {
    const next: typeof list = [];
    for (const { me, boxes } of list) {
      if (boxes.every((x) => s.goals.includes(x))) return depth;
      const area = reach(me, boxes);
      const id = key(boxes, area);
      if (seen.has(id)) continue;
      seen.add(id);
      if (seen.size > limit) return -1;
      boxes.forEach((at, i) => {
        for (const d of [1, -1, s.w, -s.w]) {
          if (!area.has(at - d) || s.walls[at + d] || boxes.includes(at + d)) continue;
          /* 推進死角就不用再找了 */
          const to = at + d;
          if (!s.goals.includes(to) && (s.walls[to - 1] || s.walls[to + 1]) && (s.walls[to - s.w] || s.walls[to + s.w])) continue;
          next.push({ me: at, boxes: boxes.map((x, n) => (n === i ? to : x)) });
        }
      });
    }
    list = next;
  }
  return -1;
};
