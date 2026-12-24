import type { Basic, Cue } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 煞車。只能煞一次，停得離白線越近越好，路面越滑煞得越遠。 */
export const [LINE, EDGE, ROUNDS] = [520, 556, 6];
export const roads = [{ name: '乾的路', grip: 430, color: '#8f8aa3' }, { name: '溼的路', grip: 270, color: '#6f8fb8' }, { name: '結冰的路', grip: 165, color: '#a9dcf2' }] as const;
export interface State extends Basic { round: number; road: number; x: number; v: number; braking: boolean; rest: number; fall: number; got: number; perfect: number }
const deal = (round: number, random: Random) => {
  const road = round < 2 ? round : int(0, 2, random);
  /* 先決定煞車距離再反推速度，每種路面都煞得住 */
  return { round, road, x: -120, v: Math.sqrt(2 * roads[road]!.grip * between(110, 300, random)), braking: false, rest: 0, fall: 0, got: 0 };
};
export const create = (random: Random): State => ({ score: 0, over: false, perfect: 0, ...deal(0, random) });
/** 現在煞車的話會停在哪裡 */
export const stop = (s: State) => s.x + (s.v * s.v) / (2 * roads[s.road]!.grip);
export const points = (x: number) => (x > LINE + 3 ? 0 : LINE - x < 6 ? 100 : Math.max(5, Math.round(100 - (LINE - x) * 0.7)));
export const press = (s: State): Cue[] => {
  if (s.braking || s.rest || s.fall || s.x < 0) return [];
  s.braking = true;
  return [['tap', '吱——', s.x, 230]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.rest) {
    if ((s.rest = Math.max(0, s.rest - dt))) {
      if (s.fall) s.fall += dt;
      return [];
    }
    if (s.round + 1 >= ROUNDS) s.over = true;
    else Object.assign(s, deal(s.round + 1, random));
    return [];
  }
  s.x += s.v * dt;
  if (s.braking) s.v = Math.max(0, s.v - roads[s.road]!.grip * dt);
  if (s.x > EDGE) {
    Object.assign(s, { rest: 1.8, fall: 0.01 });
    return [['bad', '掉下去了', 520, 180]];
  }
  if (s.v) return [];
  s.got = points(s.x);
  s.score += s.got;
  s.rest = 1.6;
  if (s.got === 100) s.perfect++;
  return [[s.got > 85 ? 'great' : s.got ? 'good' : 'bad', s.got === 100 ? '完美 +100' : s.got ? `+${s.got}` : '超過線了', Math.max(60, s.x), 200]];
};
