import { hurt, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 輪胎雪橇。輪胎會一直彈，落地時要剛好在雪堆上。 */
export interface Mound { x: number; w: number }
export interface State extends Basic { hearts: number; x: number; from: Mound; to: Mound; after: Mound; t: number; hop: number; bounces: number }
const make = (from: Mound, count: number, random: Random): Mound => {
  const reach = Math.min(230, 110 + count * 5);
  let x = from.x + (random() < 0.5 ? -1 : 1) * between(40, reach, random);
  if (x < 70 || x > 570) x = from.x * 2 - x;
  return { x: Math.max(70, Math.min(570, x)), w: Math.max(34, 62 - count * 0.9) };
};
export const create = (random: Random): State => {
  const from = { x: 320, w: 62 };
  const to = make(from, 0, random);
  return { score: 0, over: false, hearts: 3, x: 320, from, to, after: make(to, 1, random), t: 0, hop: 1.35, bounces: 0 };
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.x = Math.max(30, Math.min(610, s.x + input.way * 330 * dt));
  if ((s.t += dt / s.hop) < 1) return [];
  s.t -= 1;
  const ok = Math.abs(s.x - s.to.x) < s.to.w;
  const x = s.x;
  s.from = s.to;
  s.to = s.after;
  s.after = make(s.to, ++s.bounces, random);
  s.hop = Math.max(0.8, 1.35 - s.bounces * 0.013);
  if (ok) {
    s.score++;
    return [['jump', '+1', x, 330]];
  }
  /* 沒踩到就撿回雪堆上重來 */
  s.x = s.from.x;
  hurt(s);
  return [['bad', '栽進雪裡', x, 330]];
};
