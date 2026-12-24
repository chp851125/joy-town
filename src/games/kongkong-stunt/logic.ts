import { hurt, type Basic, type Cue, type Input, type Side } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 特技演員。騎車往前衝，地上的跳過去，頭上的趴下閃。 */
export const ME = 150;
export type Kind = 'mine' | 'ramp' | 'sign' | 'star';
export interface Thing { x: number; kind: Kind; done: boolean }
export interface State extends Basic { hearts: number; y: number; vy: number; duck: number; things: Thing[]; next: number; speed: number; far: number; safe: number; stars: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, y: 0, vy: 0, duck: 0, things: [], next: 1, speed: 270, far: 0, safe: 0, stars: 0 });
export const press = (s: State, side: Side): Cue[] => {
  if (side < 0) {
    s.duck = 0.5;
    if (s.y > 0) s.vy = -700;
    return [['tap']];
  }
  if (s.y > 0) return [];
  s.vy = 640;
  s.duck = 0;
  return [['jump']];
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  const cues: Cue[] = [];
  s.speed = Math.min(560, s.speed + dt * 5);
  s.far += s.speed * dt;
  s.safe = Math.max(0, s.safe - dt);
  /* 按住左邊可以一直趴著 */
  s.duck = input.way < 0 && !s.y ? Math.max(s.duck, 0.05) : Math.max(0, s.duck - dt);
  s.vy -= 1750 * dt;
  s.y = Math.max(0, s.y + s.vy * dt);
  if (!s.y) s.vy = 0;
  if ((s.next -= dt) <= 0) {
    const roll = random();
    s.things.push({ x: 720, kind: roll < 0.38 ? 'mine' : roll < 0.55 ? 'ramp' : roll < 0.86 ? 'sign' : 'star', done: false });
    s.next = between(0.95, 1.6, random) * Math.max(0.72, 1 - s.far / 60000);
  }
  for (const t of s.things) {
    t.x -= s.speed * dt;
    const wide = t.kind === 'ramp' ? 46 : 26;
    if (t.done || Math.abs(t.x - ME) > wide + 8) continue;
    if (t.kind === 'star') {
      if (s.y < 45) continue;
      t.done = true;
      s.stars++;
      cues.push(['good', '+20', ME, 230]);
    } else if (!s.safe && (t.kind === 'sign' ? !s.duck : s.y < 26)) {
      t.done = true;
      s.safe = 1.2;
      hurt(s);
      cues.push(['bad', t.kind === 'sign' ? '撞到招牌' : t.kind === 'mine' ? '踩到地雷' : '翻車了', ME, 230]);
    }
  }
  s.things = s.things.filter((t) => t.x > -90);
  s.score = Math.floor(s.far / 50) + s.stars * 20;
  return cues;
};
