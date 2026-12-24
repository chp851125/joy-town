import { type Basic, type Cue, type Side } from '../../game-kit/quick';
import { shake, type Random } from '../../game-kit/random';

/** 珠仔台。拉彈簧把鋼珠彈上去，穿過釘子掉進有分數的格子。 */
export const LEFT = 130;
export const RIGHT = 470;
export const LANE = 500;
export const FLOOR = 430;
export const R = 8;
export const slots = [10, 40, 20, 80, 20, 40, 10];
export const SLOT = (RIGHT - LEFT) / slots.length;
export const pins: { x: number; y: number; r: number }[] = [];
for (let row = 0; row < 7; row++) for (let i = 0; i < (row % 2 ? 7 : 6); i++) pins.push({ x: LEFT + 48 + i * 48.7 - (row % 2 ? 24 : 0), y: 138 + row * 38, r: 5 });
export const cups = [{ x: 215, y: 112, points: 60 }, { x: 385, y: 112, points: 60 }, { x: 300, y: 90, points: 120 }];
export const goals = [['金賞', 460], ['銀賞', 340], ['銅賞', 210]] as const;
export interface Ball { x: number; y: number; vx: number; vy: number }
export interface State extends Basic { balls: number; pull: number; hold: boolean; ball?: Ball | undefined; rest: { x: number; y: number }[]; last: number; bumped: number; life: number }
export const create = (): State => ({ score: 0, over: false, balls: 6, pull: 0, hold: false, rest: [], last: 0, bumped: 0, life: 0 });
export const press = (s: State, _side: Side): Cue[] => {
  if (s.ball || s.balls <= 0) return [];
  s.hold = true;
  s.pull = 0;
  return [['tap']];
};
export const release = (s: State, random: Random): Cue[] => {
  if (!s.hold) return [];
  s.hold = false;
  s.balls--;
  s.life = 0;
  s.ball = { x: LANE, y: 400, vx: 0, vy: -(430 + s.pull * 420) * (1 + shake(random, 0.012)) };
  s.pull = 0;
  return [['jump']];
};
const G = 720;
const score = (s: State, points: number, x: number, y: number): Cue[] => {
  s.score += points;
  s.last = points;
  s.ball = undefined;
  if (s.balls <= 0) s.over = true;
  return points ? [[points > 50 ? 'great' : 'good', `+${points}`, x, y]] : [['bad', '沒力了', x, y]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.hold) s.pull = Math.min(1, s.pull + dt * 0.75);
  s.bumped = Math.max(0, s.bumped - dt);
  const cues: Cue[] = [];
  for (let n = 0; n < 4 && s.ball; n++) {
    const b = s.ball;
    const d = dt / 4;
    s.life += d;
    b.vy += G * d;
    b.x += b.vx * d;
    b.y += b.vy * d;
    /* 還在右邊軌道：上到圓頂就滑進盤面 */
    if (b.x > RIGHT + 6) {
      if (b.vy > 0 && b.y > 402) return [...cues, ...((s.balls++, (s.ball = undefined)), [['bad', '拉大力一點', LANE - 40, 360] as Cue])];
      b.x = Math.max(b.x, b.y < 110 ? 0 : LANE);
      if (b.y < 96 && b.vy < 0) {
        const v = Math.hypot(b.vx, b.vy);
        b.vx = -v * 0.72 - 30;
        b.vy = -v * 0.12;
        b.x = RIGHT - 2;
      }
      continue;
    }
    if (b.x < LEFT + R) { b.x = LEFT + R; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.x > RIGHT - R) { b.x = RIGHT - R; b.vx = -Math.abs(b.vx) * 0.6; }
    if (b.y < 52) { b.y = 52; b.vy = Math.abs(b.vy) * 0.5; }
    for (const p of pins) {
      const [dx, dy] = [b.x - p.x, b.y - p.y];
      const far = Math.hypot(dx, dy);
      if (far >= R + p.r || !far) continue;
      const [nx, ny] = [dx / far, dy / far];
      b.x = p.x + nx * (R + p.r);
      b.y = p.y + ny * (R + p.r);
      const hit = b.vx * nx + b.vy * ny;
      if (hit < 0) {
        b.vx -= hit * 1.55 * nx + shake(random, 14);
        b.vy -= hit * 1.55 * ny;
        if (s.bumped <= 0) cues.push(['tap']);
        s.bumped = 0.06;
      }
    }
    for (const c of cups) if (Math.abs(b.x - c.x) < 11 && Math.abs(b.y - c.y) < 7 && b.vy > 0 && b.vy < 420) return [...cues, ...((s.rest.push({ x: c.x, y: c.y - 4 }), score(s, c.points, c.x, c.y - 30)))];
    if (b.y > 380) {
      const i = Math.max(0, Math.min(slots.length - 1, Math.floor((b.x - LEFT) / SLOT)));
      b.x = Math.max(LEFT + i * SLOT + R, Math.min(LEFT + (i + 1) * SLOT - R, b.x));
      if (b.y > FLOOR - R) {
        const used = s.rest.filter((q) => q.y > 300 && Math.floor((q.x - LEFT) / SLOT) === i).length;
        s.rest.push({ x: LEFT + (i + 0.5) * SLOT, y: FLOOR - R - used * 14 });
        return [...cues, ...score(s, slots[i]!, b.x, 360)];
      }
    }
    if (s.life > 14) return score(s, 0, b.x, b.y);
  }
  return cues;
};
export const prize = (score: number) => goals.find(([, need]) => score >= need)?.[0];
