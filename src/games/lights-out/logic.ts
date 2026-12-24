import { neighbors } from '../../game-kit/grid';
import { shuffle, type Random } from '../../game-kit/random';

/** 關燈。按一格，自己和上下左右都會切換；從全暗倒著按出題目，所以一定解得開。 */
export const LEVELS = 10;
export interface State { n: number; lit: boolean[]; par: number; moves: number; level: number; score: number; start: boolean[] }
export const press = (lit: boolean[], n: number, at: number) => {
  for (const i of [at, ...neighbors(at, n, n)]) if (i >= 0) lit[i] = !lit[i];
};
export const create = (random: Random, level = 1, score = 0): State => {
  const n = level < 3 ? 3 : level < 6 ? 4 : 5;
  const lit = Array<boolean>(n * n).fill(false);
  const par = Math.min(n * n - 2, 1 + level);
  do for (const at of shuffle([...lit.keys()], random).slice(0, par)) press(lit, n, at);
  while (!lit.some(Boolean));
  return { n, lit, par, moves: 0, level, score, start: [...lit] };
};
export const tap = (s: State, at: number) => {
  press(s.lit, s.n, at);
  s.moves++;
};
export const isDone = (s: State) => !s.lit.some(Boolean);
export const reward = (s: State) => Math.max(20, s.level * 20 + 60 - Math.max(0, s.moves - s.par) * 5);
export const reset = (s: State) => {
  s.lit = [...s.start];
  s.moves = 0;
};
/** 找出要按哪幾格（用第一排的所有按法往下推） */
export const solution = (s: State): number[] => {
  const { n } = s;
  let best: number[] | undefined;
  for (let mask = 0; mask < 1 << n; mask++) {
    const lit = [...s.lit];
    const list: number[] = [];
    const hit = (at: number) => {
      press(lit, n, at);
      list.push(at);
    };
    for (let x = 0; x < n; x++) if (mask & (1 << x)) hit(x);
    for (let at = n; at < n * n; at++) if (lit[at - n]) hit(at);
    if (!lit.some(Boolean) && (!best || list.length < best.length)) best = list;
  }
  return best ?? [];
};
