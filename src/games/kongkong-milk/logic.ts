import type { Basic, Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 灌牛奶。按一下喝一口，太急會嗆到；一分鐘內看能喝完幾瓶。 */
export const ROUND = 45;
const SIP = 0.07;
export interface State extends Basic { left: number; choke: number; time: number; bottles: number; cough: number; chokes: number; gulp: number }
export const create = (_: Random): State => ({ score: 0, over: false, left: 1, choke: 0, time: ROUND, bottles: 0, cough: 0, chokes: 0, gulp: 0 });
export const press = (s: State): Cue[] => {
  if (s.cough || s.over) return [];
  s.gulp = 0.12;
  s.left -= SIP;
  s.choke += 0.22;
  if (s.choke >= 1) {
    s.cough = 2.2;
    s.chokes++;
    s.choke = 0;
    return [['bad', '嗆到了！', 320, 130]];
  }
  if (s.left > 0) return [['tap']];
  s.left = 1;
  s.bottles++;
  s.score = s.bottles * 100;
  return [['great', `第 ${s.bottles} 瓶！`, 320, 130]];
};
export const step = (s: State, dt: number): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  s.cough = Math.max(0, s.cough - dt);
  s.gulp = Math.max(0, s.gulp - dt);
  s.choke = Math.max(0, s.choke - dt * 0.95);
  if (!s.time) {
    s.score = Math.round(s.bottles * 100 + (1 - s.left) * 100);
    s.over = true;
  }
  return [];
};
