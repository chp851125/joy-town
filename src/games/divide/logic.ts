import { flood } from '../../game-kit/grid';
import type { Random } from '../../game-kit/random';

/** 圍出沒有球的區域，圍滿 75% 過關。座標單位是格子。 */
export const [W, H] = [30, 20];
export const GOAL = 0.75;
export const BALL = 0.42;
export interface Ball { x: number; y: number; vx: number; vy: number }
/** 正在往一邊長的牆 */
export interface Growing { cells: number[]; dx: number; dy: number; length: number; x: number; y: number; done: boolean }
export interface State { level: number; solid: boolean[]; balls: Ball[]; growing: Growing[]; hearts: number; score: number; time: number }
export const create = (random: Random, level = 1, hearts = 4, score = 0): State => ({
  level, hearts, score, solid: Array<boolean>(W * H).fill(false), growing: [], time: 0,
  balls: Array.from({ length: level + 1 }, () => {
    const speed = 6.5 + level * 0.35;
    const a = Math.PI / 4 + Math.floor(random() * 4) * (Math.PI / 2) + (random() - 0.5) * 0.7;
    return { x: 3 + random() * (W - 6), y: 3 + random() * (H - 6), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
  }),
});
export const filled = (s: State) => s.solid.filter(Boolean).length / s.solid.length;
export const build = (s: State, x: number, y: number, upright: boolean) => {
  if (s.growing.length || x < 0 || y < 0 || x >= W || y >= H || s.solid[y * W + x]) return false;
  const [dx, dy] = upright ? [0, 1] : [1, 0];
  s.growing = [-1, 1].map((d) => ({ cells: [], dx: dx * d, dy: dy * d, length: 0, x: d > 0 ? x : x - dx, y: d > 0 ? y : y - dy, done: false }));
  return true;
};
const free = (s: State, x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !s.solid[Math.floor(y) * W + Math.floor(x)];
export const step = (s: State, dt: number): ('wall' | 'broken' | 'clear')[] => {
  const events: ('wall' | 'broken' | 'clear')[] = [];
  s.time += dt;
  for (const b of s.balls) {
    const nx = b.x + b.vx * dt;
    if (free(s, nx + Math.sign(b.vx) * BALL, b.y)) b.x = nx;
    else b.vx *= -1;
    const ny = b.y + b.vy * dt;
    if (free(s, b.x, ny + Math.sign(b.vy) * BALL)) b.y = ny;
    else b.vy *= -1;
  }
  for (const g of s.growing) {
    if (g.done) continue;
    g.length += 15 * dt;
    while (g.cells.length < Math.floor(g.length) + 1) {
      const n = g.cells.length;
      const [x, y] = [g.x + g.dx * n, g.y + g.dy * n];
      if (!free(s, x, y)) {
        g.done = true;
        break;
      }
      g.cells.push(y * W + x);
    }
    const hit = s.balls.some((b) => g.cells.some((i) => Math.abs((i % W) + 0.5 - b.x) < 0.5 + BALL * 0.8 && Math.abs(Math.floor(i / W) + 0.5 - b.y) < 0.5 + BALL * 0.8));
    if (hit && !g.done) {
      g.cells = [];
      g.done = true;
      s.hearts--;
      events.push('broken');
    } else if (g.done && g.cells.length) {
      for (const i of g.cells) s.solid[i] = true;
      const open = flood(s.balls.map((b) => Math.floor(b.y) * W + Math.floor(b.x)), W, H, (i) => !s.solid[i]);
      const before = filled(s);
      s.solid = s.solid.map((x, i) => x || !open.has(i));
      s.score += Math.round((filled(s) - before) * 200);
      events.push('wall');
    }
  }
  s.growing = s.growing.filter((g) => !g.done);
  if (filled(s) >= GOAL && s.hearts > 0) {
    s.score += 100 + Math.round((filled(s) - GOAL) * 1000);
    events.push('clear');
  }
  return events;
};
