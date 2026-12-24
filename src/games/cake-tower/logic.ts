import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';

/** 一層一層的蛋糕左右晃，時機對了放下去，超出去的會被切掉。 */
export const [HIGH, WIDE, SNAP] = [36, 210, 7];
export interface Layer { x: number; w: number; kind: number }
export interface State {
  score: number; over: boolean; layers: Layer[]; now: Layer; way: number; combo: number; best: number; perfect: number; bits: { x: number; y: number; w: number; vy: number; vx: number; kind: number; a: number }[]; camera: number; squash: number; fall: number;
}
const next = (s: Pick<State, 'layers'>) => {
  const last = s.layers.at(-1)!;
  const left = s.layers.length % 2 === 1;
  return { now: { x: left ? -last.w / 2 : 480 + last.w / 2, w: last.w, kind: s.layers.length % 6 }, way: left ? 1 : -1 };
};
export const speed = (s: State) => Math.min(430, 165 + s.layers.length * 7);
/** 層數換算成幾公尺，背景跟著變 */
export const height = (s: State) => s.layers.length - 1;
export const place = (s: State): Cue[] => {
  if (s.fall > 0) return [];
  const [last, now] = [s.layers.at(-1)!, s.now];
  const off = now.x - last.x;
  const y = (s.layers.length + 0.5) * HIGH;
  if (Math.abs(off) >= (last.w + now.w) / 2 - 3) {
    s.bits.push({ ...now, y, vy: 0, vx: s.way * 60, a: 0 });
    s.fall = 1.4;
    s.now = { ...now, w: 0 };
    return [['bad', '整層掉下去了', now.x, 150]];
  }
  s.squash = 0.25;
  if (Math.abs(off) <= SNAP) {
    s.combo++;
    s.perfect++;
    s.best = Math.max(s.best, s.combo);
    const w = Math.min(WIDE, last.w + (s.combo >= 3 ? 14 : 0));
    s.layers.push({ x: last.x, w, kind: now.kind });
    s.score += 10 + Math.min(10, s.combo) * 2;
    Object.assign(s, next(s));
    return [['great', s.combo > 1 ? `完美 ×${s.combo}` : '完美', last.x, 190]];
  }
  s.combo = 0;
  const w = last.w - Math.abs(off);
  const x = last.x + off / 2;
  s.layers.push({ x, w, kind: now.kind });
  s.bits.push({ x: x + (Math.sign(off) * (w + Math.abs(off))) / 2, y, w: Math.abs(off), vy: 0, vx: Math.sign(off) * 70, kind: now.kind, a: 0 });
  s.score += 10;
  Object.assign(s, next(s));
  return [['pop']];
};
export const rules: TrayRules<State> = {
  create() {
    const layers = [{ x: 240, w: WIDE, kind: 0 }];
    return { score: 0, over: false, layers, ...next({ layers }), combo: 0, best: 0, perfect: 0, bits: [], camera: 0, squash: 0, fall: 0 };
  },
  down: (s) => place(s),
  choose: (s) => place(s),
  space: (s) => place(s),
  step(s, dt) {
    s.squash = Math.max(0, s.squash - dt);
    s.camera += (Math.max(0, (s.layers.length - 6) * HIGH) - s.camera) * Math.min(1, dt * 6);
    for (const b of s.bits) {
      b.vy -= 900 * dt;
      b.y += b.vy * dt;
      b.x += b.vx * dt;
      b.a += Math.sign(b.vx) * dt * 3;
    }
    s.bits = s.bits.filter((b) => b.y > s.camera - 200);
    if (s.fall > 0) {
      if ((s.fall -= dt) <= 0) s.over = true;
      return [];
    }
    s.now.x += s.way * speed(s) * dt;
    const limit = 40;
    if (s.now.x < limit) s.way = 1;
    if (s.now.x > 480 - limit) s.way = -1;
    return [];
  },
};
