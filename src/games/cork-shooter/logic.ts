import { between, int, type Random } from '../../game-kit/random';

/** 射軟木塞。三層架子上的獎品左右移動，木塞要飛一下才會到。 */
export const SHOTS = 12;
export const shelves = [120, 215, 310];
export const prizes = [
  { name: '糖果', r: 16, points: 40, hits: 1 },
  { name: '小雞', r: 21, points: 25, hits: 1 },
  { name: '不倒翁', r: 27, points: 30, hits: 2 },
  { name: '熊布偶', r: 34, points: 50, hits: 3 },
] as const;
export interface Prize { kind: number; x: number; row: number; hits: number; tilt: number; fall: number }
export interface Cork { x: number; y: number; tx: number; ty: number; t: number }
export interface State { list: Prize[]; corks: Cork[]; shots: number; score: number; time: number; reload: number; down: number }
export const create = (random: Random): State => {
  const list = shelves.flatMap((_, row) => Array.from({ length: 4 }, (_x, i): Prize => {
    const kind = row === 0 ? int(0, 1, random) : row === 1 ? int(0, 2, random) : int(1, 3, random);
    return { kind, x: i * 180 + between(0, 40, random), row, hits: prizes[kind]!.hits, tilt: 0, fall: 0 };
  }));
  return { list, corks: [], shots: SHOTS, score: 0, time: 0, reload: 0, down: 0 };
};
/** 上層走得快、方向相反 */
export const drift = (row: number) => [70, -48, 32][row]!;
export const WIDE = 720;
export const shoot = (s: State, x: number, y: number) => {
  if (!s.shots || s.reload > 0) return false;
  s.shots--;
  s.reload = 0.55;
  s.corks.push({ x: 320 + (x - 320) * 0.35, y: 430, tx: x, ty: y, t: 0 });
  return true;
};
export type Event = { type: 'hit' | 'down' | 'miss'; x: number; y: number; points: number };
export const step = (s: State, dt: number): Event[] => {
  const events: Event[] = [];
  s.time += dt;
  s.reload = Math.max(0, s.reload - dt);
  for (const q of s.list) {
    q.x = (q.x + drift(q.row) * dt + WIDE) % WIDE;
    q.tilt *= Math.max(0, 1 - dt * 5);
    if (q.fall) q.fall += dt * 2;
  }
  for (const c of s.corks) {
    c.t += dt / 0.28;
    if (c.t < 1) continue;
    const hit = s.list.find((q) => {
      const { r } = prizes[q.kind]!;
      return !q.fall && Math.hypot(q.x - 40 - c.tx, shelves[q.row]! - r - c.ty) < r + 7;
    });
    if (!hit) {
      events.push({ type: 'miss', x: c.tx, y: c.ty, points: 0 });
      continue;
    }
    hit.hits--;
    hit.tilt = 1;
    const down = hit.hits <= 0;
    /* 射掉獎品會送一發，重的獎品要連續射同一個 */
    if (down) {
      hit.fall = 0.01;
      s.down++;
      if (s.down % 3 === 0) s.shots++;
    }
    const points = down ? prizes[hit.kind]!.points : 5;
    s.score += points;
    events.push({ type: down ? 'down' : 'hit', x: c.tx, y: c.ty, points });
  }
  s.corks = s.corks.filter((c) => c.t < 1);
  return events;
};
export const isOver = (s: State) => (!s.shots && !s.corks.length) || s.list.every((q) => q.fall);
