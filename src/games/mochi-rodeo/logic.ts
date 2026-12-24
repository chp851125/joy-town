import type { Basic, Cue, Side } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 騎牛。往哪邊倒就按另一邊拉回來，撐越久牛越兇。 */
export const LIMIT = 1.15;
export interface State extends Basic { tilt: number; spin: number; time: number; next: number; buck: number }
export const create = (_: Random): State => ({ score: 0, over: false, tilt: 0.05, spin: 0, time: 0, next: 1.2, buck: 0 });
export const press = (s: State, side: Side): Cue[] => {
  if (!side) return [];
  s.spin += side * 1.15;
  return [['tap']];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time += dt;
  s.score = Math.floor(s.time * 10);
  s.buck = Math.max(0, s.buck - dt * 3);
  if ((s.next -= dt) <= 0) {
    s.spin += (random() < 0.5 ? -1 : 1) * between(0.35, 0.75, random) * Math.min(2.4, 1 + s.time / 45);
    s.buck = 1;
    s.next = between(0.7, 1.5, random) / Math.min(1.8, 1 + s.time / 50);
  }
  s.spin += s.tilt * Math.min(8, 2 + s.time / 13) * dt;
  s.spin *= 1 - 1.1 * dt;
  s.tilt += s.spin * dt;
  if (Math.abs(s.tilt) < LIMIT) return [];
  s.over = true;
  return [['bad', '摔下來了', 320, 160]];
};
