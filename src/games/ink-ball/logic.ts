import { between, int, type Random } from '../../game-kit/random';

/** 用畫的線把球彈進同色的洞。線被撞一次就消失。 */
export const R = 11;
export const HOLE = 24;
export const holes = [{ x: 62, y: 62, color: 0 }, { x: 578, y: 62, color: 1 }, { x: 62, y: 418, color: 2 }, { x: 578, y: 418, color: 0 }, { x: 320, y: 240, color: 1 }];
export const walls = [{ x: 200, y: 110, w: 24, h: 90 }, { x: 416, y: 280, w: 24, h: 90 }, { x: 290, y: 60, w: 60, h: 24 }, { x: 290, y: 396, w: 60, h: 24 }];
export interface Ball { x: number; y: number; vx: number; vy: number; color: number; age: number }
export interface State { balls: Ball[]; strokes: number[][]; wait: number; time: number; hearts: number; score: number; streak: number; caught: number }
export type Event = { type: 'good' | 'wrong' | 'bounce' | 'new'; x: number; y: number };
export const create = (): State => ({ balls: [], strokes: [], wait: 0.6, time: 0, hearts: 5, score: 0, streak: 0, caught: 0 });
export const speedOf = (caught: number) => Math.min(190, 88 + caught * 4);
/** 一筆最多畫這麼長 */
export const INK = 230;
export const lengthOf = (stroke: number[]) => {
  let sum = 0;
  for (let i = 2; i < stroke.length; i += 2) sum += Math.hypot(stroke[i]! - stroke[i - 2]!, stroke[i + 1]! - stroke[i - 1]!);
  return sum;
};
export const step = (s: State, dt: number, random: Random): Event[] => {
  const events: Event[] = [];
  s.time += dt;
  s.wait -= dt;
  if (s.wait <= 0 && s.balls.length < Math.min(4, 1 + Math.floor(s.caught / 5))) {
    const a = between(0, Math.PI * 2, random);
    const v = speedOf(s.caught);
    s.balls.push({ x: 320, y: 160, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: int(0, 2, random), age: 0 });
    s.wait = 2.5;
    events.push({ type: 'new', x: 320, y: 160 });
  }
  const parts = Math.max(1, Math.ceil(dt * 120));
  for (const b of [...s.balls]) {
    b.age += dt;
    for (let n = 0; n < parts; n++) {
      b.x += (b.vx * dt) / parts;
      b.y += (b.vy * dt) / parts;
      if ((b.x < R + 14 && b.vx < 0) || (b.x > 626 - R && b.vx > 0)) b.vx *= -1;
      if ((b.y < R + 14 && b.vy < 0) || (b.y > 466 - R && b.vy > 0)) b.vy *= -1;
      for (const w of walls) bounce(b, Math.max(w.x, Math.min(w.x + w.w, b.x)), Math.max(w.y, Math.min(w.y + w.h, b.y)), R);
      const hit = s.strokes.findIndex((stroke) => {
        for (let i = 2; i < stroke.length; i += 2) {
          const [x1, y1, x2, y2] = stroke.slice(i - 2, i + 2) as [number, number, number, number];
          const [dx, dy] = [x2 - x1, y2 - y1];
          const t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy || 1)));
          if (bounce(b, x1 + dx * t, y1 + dy * t, R + 4)) return true;
        }
        return false;
      });
      if (hit >= 0) {
        s.strokes.splice(hit, 1);
        events.push({ type: 'bounce', x: b.x, y: b.y });
      }
      const hole = holes.find((h) => Math.hypot(h.x - b.x, h.y - b.y) < HOLE - 4);
      if (!hole || b.age < 1) continue;
      s.balls.splice(s.balls.indexOf(b), 1);
      s.wait = Math.min(s.wait, 0.7);
      const good = hole.color === b.color;
      if (good) {
        s.streak++;
        s.caught++;
        s.score += 20 * Math.min(5, s.streak);
      } else {
        s.streak = 0;
        s.hearts--;
      }
      events.push({ type: good ? 'good' : 'wrong', x: hole.x, y: hole.y });
      break;
    }
  }
  return events;
};
const bounce = (b: Ball, x: number, y: number, reach: number) => {
  const [dx, dy] = [b.x - x, b.y - y];
  const d = Math.hypot(dx, dy);
  if (d >= reach || !d) return false;
  const dot = (b.vx * dx + b.vy * dy) / d;
  if (dot >= 0) return false;
  b.vx -= (2 * dot * dx) / d;
  b.vy -= (2 * dot * dy) / d;
  return true;
};
