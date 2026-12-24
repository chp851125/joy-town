import type { Basic, Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 溫泉彈跳。碰到水面的瞬間按一下就能再彈起來，按得越準彈越高、評審給越多分。 */
export const G = 900;
export interface State extends Basic { y: number; vy: number; window: number; judge: number; judgeT: number; bounces: number; missed: boolean; x: number; way: 1 | -1; best: number }
export const create = (_: Random): State => ({ score: 0, over: false, y: 260, vy: 0, window: 108, judge: 0, judgeT: 0, bounces: 0, missed: false, x: 200, way: 1, best: 260 });
export const press = (s: State): Cue[] => {
  if (s.vy > 0 || s.missed) return [];
  const off = Math.abs(s.y);
  if (off > s.window * 2.2) return [];
  if (off > s.window) {
    /* 太早按就來不及再按一次 */
    s.missed = true;
    return [['bad', '太早了', 320, 250]];
  }
  s.judge = off < s.window * 0.25 ? 10 : off < s.window * 0.55 ? 7 : 4;
  s.judgeT = 0.9;
  s.score += s.judge;
  s.bounces++;
  s.vy = { 10: 760, 7: 680, 4: 590 }[s.judge]! + Math.min(90, s.bounces * 3);
  s.y = Math.max(0, s.y);
  s.window = Math.max(46, 108 - s.bounces * 1.6);
  s.way = s.way === 1 ? -1 : 1;
  return [[s.judge === 10 ? 'great' : 'splash', `${s.judge} 分`, 320, 230]];
};
export const step = (s: State, dt: number): Cue[] => {
  s.judgeT = Math.max(0, s.judgeT - dt);
  s.vy -= G * dt;
  s.y += s.vy * dt;
  s.best = Math.max(s.best, s.y);
  s.x += s.way * 150 * dt;
  if (s.x < 150) s.way = 1;
  if (s.x > 490) s.way = -1;
  if (s.y > -s.window * 0.6) return [];
  s.over = true;
  return [['splash', '噗通', s.x, 330]];
};
