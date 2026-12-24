import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 打魔球。球飛過來會變成好幾顆，全部點到才算打出去。 */
export interface Ball { x: number; y: number; hit: boolean }
export interface State extends Basic { hearts: number; balls: Ball[]; t: number; fly: number; wait: number; pitches: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, balls: [], t: 0, fly: 2, wait: 0.8, pitches: 0 });
const FROM = { x: 320, y: 150 };
export const SPLIT = 0.3;
/** 球現在的位置和大小 */
export const place = (s: State, b: Ball) => {
  const go = Math.min(1, s.t / s.fly);
  const q = go < SPLIT ? 0 : (go - SPLIT) / (1 - SPLIT);
  return { x: FROM.x + (b.x - FROM.x) * q, y: FROM.y + (b.y - FROM.y) * go * go, r: 9 + 27 * go };
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  if (!at || s.wait || s.t / s.fly < SPLIT) return [];
  const ball = s.balls.find((b) => !b.hit && Math.hypot(place(s, b).x - at.x, place(s, b).y - at.y) < place(s, b).r + 14);
  if (!ball) return [['tap']];
  ball.hit = true;
  if (s.balls.some((b) => !b.hit)) return [['tap']];
  s.score += s.balls.length;
  s.wait = 0.9;
  return [['great', `轟出去 +${s.balls.length}`, 320, 120]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.wait) {
    if ((s.wait -= dt) > 0) return [];
    s.wait = s.t = 0;
    const count = Math.min(6, 1 + Math.floor((s.pitches + 2) / 3));
    s.fly = Math.max(1.5, 2.2 + count * 0.18 - s.pitches * 0.045);
    s.pitches++;
    const [start, order] = [between(0, 60, random), int(0, 1, random)];
    s.balls = Array.from({ length: count }, (_, i) => ({ x: 90 + start + (i * 460) / Math.max(1, count - 1) * (count > 1 ? 0.88 : 0) + (count < 2 ? between(0, 380, random) : 0), y: (i + order) % 2 ? between(250, 300, random) : between(345, 400, random), hit: false }));
    return [['jump']];
  }
  if ((s.t += dt) < s.fly) return [];
  s.wait = 0.9;
  hurt(s);
  return [['bad', '揮空了', 320, 200]];
};
