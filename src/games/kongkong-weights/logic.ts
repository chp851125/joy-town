import { hurt, type Basic, type Cue, type Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 舉重。左右輪流按把鐵塊推上去，每次限時，越舉越重。 */
export const LIMIT = 6;
export interface State extends Basic { hearts: number; round: number; power: number; last: Side; left: number; rest: number; result: '' | 'up' | 'drop'; push: number; best: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, round: 0, power: 0, last: 0, left: LIMIT, rest: 0, result: '', push: 0, best: 0 });
export const kilos = (round: number) => 20 + round * 15;
export const press = (s: State, side: Side): Cue[] => {
  if (!side || s.rest) return [];
  s.push = side;
  if (side === s.last) {
    s.power = Math.max(0, s.power - 0.05);
    return [['bad', '換一邊', 320, 130]];
  }
  s.last = side;
  s.power += 0.1 / (1 + 0.075 * s.round);
  if (s.power < 1) return [['tap']];
  s.best = kilos(s.round);
  s.score += s.best;
  Object.assign(s, { result: 'up', rest: 1.3, power: 1 });
  return [['great', `${s.best} 公斤！`, 320, 90]];
};
export const step = (s: State, dt: number): Cue[] => {
  s.push *= 1 - Math.min(1, dt * 9);
  if (s.rest) {
    s.rest = Math.max(0, s.rest - dt);
    if (!s.rest) Object.assign(s, { round: s.round + (s.result === 'up' ? 1 : 0), power: 0, last: 0, left: LIMIT, result: '' });
    return [];
  }
  s.power = Math.max(0, s.power - (0.09 + s.round * 0.012) * dt);
  s.left -= dt;
  if (s.left > 0) return [];
  Object.assign(s, { result: 'drop', rest: 1.3, power: 0 });
  hurt(s);
  return [['bad', '舉不起來', 320, 130]];
};
