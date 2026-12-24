import type { Basic, Cue, Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 拔蘿蔔。按住用力拉，葉子快斷就鬆手；每根深淺都不一樣。 */
export const ROUND = 60;
export interface State extends Basic { time: number; pull: number; strain: number; deep: number; weak: number; gold: boolean; rest: number; result: '' | 'out' | 'snap'; got: number; broke: number }
const plant = (s: State, random: Random) => {
  const hard = Math.min(1, s.got / 14);
  Object.assign(s, { pull: 0, strain: 0, deep: between(0.8, 1.35, random) + hard * 0.5, weak: between(0.75, 1.1, random) + hard * 0.35, gold: random() < 0.15, rest: 0, result: '' });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, time: ROUND, got: 0, broke: 0 } as State;
  plant(s, random);
  return s;
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) {
    s.over = true;
    return [];
  }
  if (s.rest) {
    if ((s.rest -= dt) <= 0) plant(s, random);
    return [];
  }
  if (input.hold || input.way) {
    s.strain += dt * 0.95 * s.weak * (0.7 + s.strain);
    /* 拉得越緊出來越快，但也越容易斷 */
    s.pull += (dt * (0.25 + s.strain * 1.1)) / s.deep;
  } else s.strain = Math.max(0, s.strain - dt * 1.5);
  if (s.strain >= 1) {
    s.result = 'snap';
    s.rest = 1.1;
    s.broke++;
    return [['bad', '葉子斷了', 320, 200]];
  }
  if (s.pull < 1) return [];
  const points = Math.round(10 + s.deep * 10) * (s.gold ? 3 : 1);
  Object.assign(s, { result: 'out', rest: 0.8, score: s.score + points, got: s.got + 1 });
  return [[s.gold ? 'great' : 'good', `${s.gold ? '金蘿蔔 ' : ''}+${points}`, 320, 150]];
};
