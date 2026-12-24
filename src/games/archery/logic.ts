import { between, type Random } from '../../game-kit/random';

/** 射箭。往後拉弓，風會把箭吹偏；靶會越來越遠、開始移動。 */
export const ARROWS = 12;
export const BOW = { x: 90, y: 330 };
const GRAVITY = 260;
export interface Arrow { x: number; y: number; vx: number; vy: number }
export interface State { left: number; score: number; wind: number; target: { x: number; y: number; vy: number }; arrow?: Arrow; stuck: { dy: number }[]; shot: number; bulls: number }
const setup = (s: State, random: Random) => {
  const n = s.shot;
  s.wind = n < 2 ? 0 : Math.round(between(-1, 1, random) * Math.min(6, 2 + n * 0.5)) * 10;
  s.target = { x: Math.min(590, 430 + n * 14), y: between(170, 330, random), vy: n < 5 ? 0 : (random() < 0.5 ? -1 : 1) * (30 + n * 4) };
  s.stuck = [];
};
export const create = (random: Random): State => {
  const s: State = { left: ARROWS, score: 0, wind: 0, target: { x: 0, y: 0, vy: 0 }, stuck: [], shot: 0, bulls: 0 };
  setup(s, random);
  return s;
};
/** 拉弓的向量，太長會限制住 */
export const pull = (dx: number, dy: number) => {
  const d = Math.hypot(dx, dy);
  const power = Math.min(1, d / 130);
  return { power, angle: Math.atan2(dy, dx) };
};
export const launch = (power: number, angle: number): Arrow => ({ ...BOW, vx: Math.cos(angle) * (200 + power * 480), vy: Math.sin(angle) * (200 + power * 480) });
export const shoot = (s: State, dx: number, dy: number) => {
  const { power, angle } = pull(dx, dy);
  if (s.arrow || !s.left || power < 0.15) return false;
  s.arrow = launch(power, angle);
  s.left--;
  return true;
};
export const fly = (a: Arrow, wind: number, dt: number) => {
  a.vx += wind * dt;
  a.vy += GRAVITY * dt;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
};
export const RADIUS = 62;
export const pointsAt = (d: number) => (d < 10 ? 100 : d < 24 ? 60 : d < 42 ? 30 : d <= RADIUS ? 10 : 0);
/** 有結果時回傳得分，沒射中是 0 */
export const step = (s: State, dt: number, random: Random): number | undefined => {
  s.target.y += s.target.vy * dt;
  if (s.target.y < 120 || s.target.y > 370) s.target.vy = Math.abs(s.target.vy) * (s.target.y < 120 ? 1 : -1);
  const a = s.arrow;
  if (!a) return undefined;
  const parts = 6;
  for (let i = 0; i < parts; i++) {
    const before = a.x;
    fly(a, s.wind, dt / parts);
    if (before < s.target.x && a.x >= s.target.x) {
      const d = Math.abs(a.y - s.target.y);
      const points = pointsAt(d);
      if (points) {
        s.stuck.push({ dy: a.y - s.target.y });
        if (points === 100) s.bulls++;
        return finish(s, points, random);
      }
    }
  }
  return a.y > 470 || a.x > 700 || a.x < -40 ? finish(s, 0, random) : undefined;
};
const finish = (s: State, points: number, random: Random) => {
  s.score += points;
  s.arrow = undefined;
  s.shot++;
  const old = s.stuck;
  if (s.left) setup(s, random);
  else s.stuck = old;
  return points;
};
