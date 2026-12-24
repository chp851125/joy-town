import { neighbors } from '../../game-kit/grid';
import { shuffle, type Random } from '../../game-kit/random';

/** 轉水管。每格用四個位元記開口：1 上、2 右、4 下、8 左。 */
export interface State { w: number; h: number; pipes: number[]; source: number; drains: number[]; time: number; level: number; score: number; turns: number }
export const rotate = (pipe: number) => ((pipe << 1) | (pipe >> 3)) & 15;
export const sizeOf = (level: number) => ({ w: Math.min(10, 5 + Math.floor(level / 2)), h: Math.min(7, 4 + Math.floor((level + 1) / 3)) });
export const timeOf = (level: number) => {
  const { w, h } = sizeOf(level);
  return Math.round(25 + w * h * Math.max(0.9, 1.8 - level * 0.08));
};
/** 先長出一棵一定通的水管樹，再把每格隨便轉 */
export const create = (random: Random, level = 1, score = 0): State => {
  const { w, h } = sizeOf(level);
  const pipes = Array<number>(w * h).fill(0);
  const source = Math.floor(h / 2) * w;
  const seen = new Set([source]);
  const stack = [source];
  while (stack.length) {
    const at = stack.at(-1)!;
    const next = shuffle(neighbors(at, w, h).map((to, side) => ({ to, side })), random).find((x) => x.to >= 0 && !seen.has(x.to));
    if (!next) {
      stack.pop();
      continue;
    }
    pipes[at]! |= 1 << next.side;
    pipes[next.to]! |= 1 << ((next.side + 2) % 4);
    seen.add(next.to);
    stack.push(next.to);
  }
  const ends = [...pipes.keys()].filter((i) => i !== source && [1, 2, 4, 8].includes(pipes[i]!));
  const drains = shuffle(ends, random).slice(0, Math.min(ends.length, 1 + Math.floor(level / 2)));
  const s: State = { w, h, pipes, source, drains, time: timeOf(level), level, score, turns: 0 };
  do s.pipes = pipes.map((x) => { for (let n = Math.floor(random() * 4); n; n--) x = rotate(x); return x; });
  while (isDone(s));
  return s;
};
/** 目前有水的格子和它離水源多遠 */
export const flow = (s: State) => {
  const far = new Map([[s.source, 0]]);
  const queue = [s.source];
  for (const at of queue)
    neighbors(at, s.w, s.h).forEach((to, side) => {
      if (to < 0 || far.has(to) || !(s.pipes[at]! & (1 << side)) || !(s.pipes[to]! & (1 << ((side + 2) % 4)))) return;
      far.set(to, far.get(at)! + 1);
      queue.push(to);
    });
  return far;
};
export const isDone = (s: State) => {
  const wet = flow(s);
  return s.drains.every((x) => wet.has(x));
};
export const turn = (s: State, at: number) => {
  s.pipes[at] = rotate(s.pipes[at]!);
  s.turns++;
};
export const reward = (s: State) => s.level * 50 + Math.ceil(s.time) * 2;
