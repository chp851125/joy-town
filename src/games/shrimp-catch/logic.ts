import { hurt, type Basic, type Cue, type Input, type Side } from '../../game-kit/quick';
import { clamp } from '../../game-kit/pen';
import { between, type Random } from '../../game-kit/random';

/** 夜市釣蝦。鉤子輕輕碰到蝦尾巴就按住，再慢慢往上拉。蝦子掙扎時不要拉，線會斷。 */
export const TOP = 96;
export const TIME = 90;
export interface Shrimp { x: number; y: number; vx: number; size: number; turn: number; scared: number }
export interface State extends Basic { hearts: number; time: number; x: number; y: number; list: Shrimp[]; on: Shrimp | undefined; tail: boolean; strain: number; jerk: number; calm: number; caught: number; speed: number }
const spawn = (random: Random): Shrimp => ({ x: between(80, 560, random), y: between(230, 420, random), vx: (random() < 0.5 ? -1 : 1) * between(24, 60, random), size: between(0.8, 1.5, random), turn: between(1, 4, random), scared: 0 });
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, time: TIME, x: 320, y: 130, list: Array.from({ length: 7 }, () => spawn(random)), on: undefined, tail: false, strain: 0, jerk: 0, calm: 1, caught: 0, speed: 0 });
export const tailOf = (q: Shrimp) => ({ x: q.x - Math.sign(q.vx) * 34 * q.size, y: q.y + 6 * q.size });
export const press = (s: State, side: Side): Cue[] => {
  void side;
  if (s.on) return [];
  const near = s.list.map((q) => ({ q, tail: Math.hypot(tailOf(q).x - s.x, tailOf(q).y - s.y), body: Math.hypot(q.x - s.x, q.y - s.y) })).filter((x) => x.tail < 26 || x.body < 30 * x.q.size).sort((a, b) => a.tail - b.tail)[0];
  if (!near) {
    for (const q of s.list) if (Math.hypot(q.x - s.x, q.y - s.y) < 90) q.scared = 0.8;
    return [['splash', '沒勾到', s.x, s.y - 30]];
  }
  s.on = near.q;
  s.tail = near.tail < 26;
  s.strain = s.tail ? 0 : 0.25;
  s.calm = 0.8;
  s.jerk = 0;
  return [['good', s.tail ? '勾到尾巴！' : '勾到了，小心', s.x, s.y - 40]];
};
/** 勾到之後不用一直按著，把鉤子慢慢往上移就好 */
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  if ((s.time -= dt) <= 0) {
    s.time = 0;
    s.over = true;
  }
  const cues: Cue[] = [];
  /* 拉著蝦子時動作會變重 */
  const slow = s.on ? 2.2 : 14;
  const [px, py] = [s.x, s.y];
  s.x += clamp((input.x - s.x) * Math.min(1, dt * slow), -8, 8);
  s.y += clamp((clamp(input.y, 60, 440) - s.y) * Math.min(1, dt * slow), -8, 8);
  s.speed = Math.hypot(s.x - px, s.y - py) / Math.max(dt, 0.001);
  for (const q of s.list) {
    if (q === s.on) continue;
    q.scared = Math.max(0, q.scared - dt);
    if ((q.turn -= dt) < 0) {
      q.turn = between(1.5, 5, random);
      q.vx = -q.vx;
    }
    q.x += q.vx * (q.scared ? 3.5 : 1) * dt;
    if (q.x < 70) q.vx = Math.abs(q.vx);
    if (q.x > 570) q.vx = -Math.abs(q.vx);
  }
  const q = s.on;
  if (!q) return cues;
  q.x = s.x + Math.sign(q.vx) * 34 * q.size + (s.jerk > 0 ? Math.sin(s.time * 50) * 6 : 0);
  q.y = s.y + 14;
  if (s.jerk > 0) s.jerk -= dt;
  else if ((s.calm -= dt) < 0) {
    s.jerk = 0.55 + q.size * 0.25;
    s.calm = between(0.7, 1.5, random);
    cues.push(['splash', '別拉！', s.x, s.y - 44]);
  }
  const pull = Math.max(0, s.speed - 24);
  s.strain = clamp(s.strain + dt * (s.jerk > 0 ? pull * 0.03 * q.size : pull * 0.0024 * (s.tail ? 1 : 1.8) - 0.28), 0, 1.01);
  if (s.strain >= 1) {
    s.on = undefined;
    s.strain = 0;
    q.y = Math.max(q.y, 260);
    q.scared = 1.5;
    hurt(s);
    return [...cues, ['bad', '線斷了！', s.x, s.y - 40]];
  }
  if (s.y > TOP) return cues;
  const points = Math.round(q.size * 20) + (s.tail ? 10 : 0);
  s.score += points;
  s.caught++;
  s.on = undefined;
  s.strain = 0;
  s.list = s.list.map((z) => (z === q ? spawn(random) : z));
  return [...cues, ['great', `+${points}`, s.x, 90]];
};
