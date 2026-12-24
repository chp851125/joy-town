import { pick, type Random } from '../../game-kit/random';

/** 疊漢堡。料從左右晃過來，點一下放下去；偏掉的部分會切掉，越疊越窄。 */
export const layers = ['patty', 'cheese', 'lettuce', 'tomato', 'egg', 'onion'] as const;
export type Layer = (typeof layers)[number] | 'bottom' | 'top';
export interface Piece { x: number; w: number; kind: Layer }
export const START = 200;
export const PERFECT = 7;
export interface State { stack: Piece[]; swing: Piece; time: number; score: number; streak: number; over: boolean; finished: number }
export const speedOf = (count: number) => Math.min(3.1, 1.35 + count * 0.055);
const next = (s: State, random: Random) => {
  const last = s.stack.at(-1)!;
  const kind = pick(layers.filter((x) => x !== last.kind), random);
  s.swing = { x: 0, w: last.w, kind };
  s.time = random() < 0.5 ? 0 : Math.PI;
  move(s, 0);
};
export const move = (s: State, dt: number) => {
  s.time += dt * speedOf(s.stack.length);
  s.swing.x = 320 + Math.cos(s.time) * 235;
};
export const create = (random: Random): State => {
  const s: State = { stack: [{ x: 320, w: START, kind: 'bottom' }], swing: { x: 0, w: START, kind: 'patty' }, time: 0, score: 0, streak: 0, over: false, finished: 0 };
  next(s, random);
  return s;
};
export const drop = (s: State, random: Random): 'perfect' | 'good' | 'miss' => {
  const last = s.stack.at(-1)!;
  const off = s.swing.x - last.x;
  if (Math.abs(off) >= last.w - 6) {
    s.over = true;
    return 'miss';
  }
  let result: 'perfect' | 'good' = 'good';
  if (Math.abs(off) <= PERFECT) {
    result = 'perfect';
    s.streak++;
    /* 連續放準會長回來一點 */
    s.stack.push({ x: last.x, w: Math.min(START, last.w + (s.streak > 2 ? 14 : 0)), kind: s.swing.kind });
    s.score += 10 + Math.min(10, s.streak) * 2;
  } else {
    s.streak = 0;
    s.stack.push({ x: last.x + off / 2, w: last.w - Math.abs(off), kind: s.swing.kind });
    s.score += 10;
  }
  next(s, random);
  return result;
};
/** 隨時可以蓋上麵包收工，拿加分再開始新的一個；至少要疊五層 */
export const canFinish = (s: State) => !s.over && s.stack.length > 5;
export const finish = (s: State, random: Random) => {
  if (!canFinish(s)) return 0;
  const count = s.stack.length - 1;
  const bonus = count * count;
  s.score += bonus;
  s.finished++;
  /* 下一個漢堡的麵包會比較小 */
  s.stack = [{ x: 320, w: Math.max(110, START - s.finished * 22), kind: 'bottom' }];
  s.streak = 0;
  next(s, random);
  return bonus;
};
