import type { Random } from '../../game-kit/random';

/** 打磚塊。每關的圖案都是自己畫的，數字是磚塊要打幾下。 */
export const [COLS, BW, BH, LEFT, TOP] = [12, 50, 24, 20, 50];
export const levels = [
  ['............', '..11....11..', '.1111..1111.', '.1111111111.', '..11111111..', '...111111...', '....1111....', '.....11.....'],
  ['22........22', '2211....1122', '.1111111111.', '.1.11..11.1.', '.1111111111.', '..11.11.11..', '...111111...'],
  ['....2222....', '..22111122..', '.2111111112.', '.2112112112.', '.2111111112.', '..22111122..', '....2222....', '....1..1....'],
  ['1.1.1.1.1.1.', '.2.2.2.2.2.2', '1.1.1.1.1.1.', '.2.2.2.2.2.2', '1.1.1.1.1.1.', '.3.3.3.3.3.3'],
  ['333333333333', '3..........3', '3.22222222.3', '3.21111112.3', '3.22222222.3', '3..........3', '33333..33333'],
];
export const PADDLE_Y = 440;
export const R = 8;
export interface Ball { x: number; y: number; vx: number; vy: number }
export type Power = 'wide' | 'multi' | 'slow';
export interface State { level: number; bricks: { x: number; y: number; hits: number; max: number }[]; paddle: number; wide: number; balls: Ball[]; stuck: boolean; hearts: number; score: number; combo: number; drops: { x: number; y: number; kind: Power }[]; slow: number }
export const create = (level = 0, hearts = 3, score = 0): State => ({
  level, hearts, score, paddle: 320, wide: 0, balls: [{ x: 320, y: PADDLE_Y - R - 8, vx: 0, vy: 0 }], stuck: true, combo: 0, drops: [], slow: 0,
  bricks: levels[level % levels.length]!.flatMap((row, y) => [...row].flatMap((c, x) => (c === '.' ? [] : [{ x: LEFT + x * BW, y: TOP + y * BH, hits: Number(c), max: Number(c) }]))),
});
export const speedOf = (s: State) => (268 + s.level * 22 + Math.min(90, s.combo * 2)) * (s.slow ? 0.7 : 1);
export const width = (s: State) => (s.wide ? 160 : 114);
export const launch = (s: State) => {
  if (!s.stuck) return false;
  s.stuck = false;
  Object.assign(s.balls[0]!, { vx: 0.35, vy: -1 });
  return true;
};
export type Event = { type: 'brick' | 'paddle' | 'lost' | 'power' | 'clear'; x: number; y: number };
export const step = (s: State, dt: number, random: Random): Event[] => {
  const events: Event[] = [];
  s.wide = Math.max(0, s.wide - dt);
  s.slow = Math.max(0, s.slow - dt);
  const half = width(s) / 2;
  s.paddle = Math.max(half + 8, Math.min(632 - half, s.paddle));
  if (s.stuck) {
    s.balls[0]!.x = s.paddle;
    return events;
  }
  const parts = Math.max(1, Math.ceil((speedOf(s) * dt) / 5));
  for (const b of [...s.balls])
    for (let n = 0; n < parts; n++) {
      const d = Math.hypot(b.vx, b.vy) || 1;
      const v = (speedOf(s) * dt) / parts;
      b.x += (b.vx / d) * v;
      b.y += (b.vy / d) * v;
      if (b.x < R + 6) b.vx = Math.abs(b.vx);
      if (b.x > 634 - R) b.vx = -Math.abs(b.vx);
      if (b.y < R + 6) b.vy = Math.abs(b.vy);
      if (b.vy > 0 && b.y > PADDLE_Y - R - 7 && b.y < PADDLE_Y + 8 && Math.abs(b.x - s.paddle) < half + R) {
        /* 打在越旁邊，彈出去越斜 */
        const a = ((b.x - s.paddle) / (half + R)) * 1.05;
        [b.vx, b.vy] = [Math.sin(a), -Math.cos(a)];
        s.combo = 0;
        events.push({ type: 'paddle', x: b.x, y: b.y });
      }
      const hit = s.bricks.find((q) => b.x > q.x - R && b.x < q.x + BW + R && b.y > q.y - R && b.y < q.y + BH + R);
      if (hit) {
        const [dx, dy] = [(b.x - hit.x - BW / 2) / (BW / 2 + R), (b.y - hit.y - BH / 2) / (BH / 2 + R)];
        if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx);
        else b.vy = Math.sign(dy) * Math.abs(b.vy);
        hit.hits--;
        s.combo++;
        s.score += 5 + Math.min(20, s.combo);
        events.push({ type: 'brick', x: hit.x + BW / 2, y: hit.y + BH / 2 });
        if (!hit.hits) {
          s.bricks.splice(s.bricks.indexOf(hit), 1);
          if (random() < 0.13) s.drops.push({ x: hit.x + BW / 2, y: hit.y, kind: (['wide', 'multi', 'slow'] as const)[Math.floor(random() * 3)]! });
        }
      }
      if (b.y > 500) {
        s.balls.splice(s.balls.indexOf(b), 1);
        break;
      }
    }
  for (const q of [...s.drops]) {
    q.y += 130 * dt;
    if (q.y > PADDLE_Y - 14 && q.y < PADDLE_Y + 14 && Math.abs(q.x - s.paddle) < half + 12) {
      if (q.kind === 'wide') s.wide = 14;
      if (q.kind === 'slow') s.slow = 9;
      if (q.kind === 'multi') for (const b of s.balls.slice(0, 3)) s.balls.push({ ...b, vx: b.vx + 0.6 }, { ...b, vx: b.vx - 0.6 });
      s.score += 20;
      events.push({ type: 'power', x: q.x, y: q.y });
      q.y = 999;
    }
    if (q.y > 500) s.drops.splice(s.drops.indexOf(q), 1);
  }
  if (!s.bricks.length) {
    s.score += 100;
    events.push({ type: 'clear', x: 320, y: 220 });
  } else if (!s.balls.length) {
    s.hearts--;
    Object.assign(s, { stuck: true, balls: [{ x: s.paddle, y: PADDLE_Y - R - 8, vx: 0, vy: 0 }], drops: [], wide: 0, slow: 0, combo: 0 });
    events.push({ type: 'lost', x: s.paddle, y: PADDLE_Y });
  }
  return events;
};
