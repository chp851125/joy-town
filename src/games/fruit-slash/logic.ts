import type { Cue } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';
import type { Hand, TrayRules } from '../../game-kit/tray';

/** 切水果。滑過去就切開；切到辣椒或漏掉水果少一顆心。 */
export const HEARTS = 5;
export const CHILI = 5;
const G = 620;
export interface Fruit { x: number; y: number; vx: number; vy: number; kind: number; r: number; a: number; spin: number; cut: number; way: number }
export interface State { score: number; over: boolean; hearts: number; time: number; next: number; list: Fruit[]; trail: { x: number; y: number; t: number }[]; swipe: number; idle: number; cuts: number; best: number; bonus: number }
const toss = (s: State, random: Random) => {
  const many = Math.min(5, int(1, 2 + Math.floor(s.time / 14), random));
  for (let i = 0; i < many; i++) {
    const x = between(70, 410, random);
    s.list.push({ x, y: 510 + i * 26, vx: (240 - x) * between(0.1, 0.6, random), vy: -between(690, 800, random), kind: s.time > 6 && random() < Math.min(0.24, 0.12 + s.time / 600) ? CHILI : int(0, 4, random), r: 30, a: random() * 6, spin: between(-3, 3, random), cut: 0, way: 0 });
  }
};
/** 點到線段的距離 */
const far = (px: number, py: number, h: Hand) => {
  const [dx, dy] = [h.x - h.fromX, h.y - h.fromY];
  const q = Math.max(0, Math.min(1, ((px - h.fromX) * dx + (py - h.fromY) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - h.fromX - dx * q, py - h.fromY - dy * q);
};
const combo = (s: State): Cue[] => {
  const n = s.swipe;
  s.swipe = 0;
  s.best = Math.max(s.best, n);
  if (n < 3) return [];
  s.score += n * 5;
  return [['great', `一刀 ${n} 個！+${n * 5}`, 240, 130]];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, hearts: HEARTS, time: 0, next: 0.6, list: [], trail: [], swipe: 0, idle: 0, cuts: 0, best: 0, bonus: 1 }),
  step(s, dt, random, hand) {
    s.time += dt;
    const cues: Cue[] = [];
    if ((s.next -= dt) <= 0) {
      toss(s, random);
      s.next = between(1.5, 2, random) - Math.min(0.75, s.time / 90);
    }
    s.trail = s.trail.filter((x) => (x.t -= dt) > 0);
    const moved = Math.hypot(hand.x - hand.fromX, hand.y - hand.fromY);
    if (hand.hold && moved > 1) s.trail.push({ x: hand.x, y: hand.y, t: 0.16 });
    s.idle = hand.hold && moved > 1 ? 0 : s.idle + dt;
    for (const f of s.list) {
      f.vy += G * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a += f.spin * dt;
      if (f.cut) f.cut += dt;
      else if (hand.hold && moved > 3 && f.y < 480 && far(f.x, f.y, hand) < f.r + 5) {
        f.cut = 0.001;
        f.way = Math.atan2(hand.y - hand.fromY, hand.x - hand.fromX);
        if (f.kind === CHILI) {
          s.hearts--;
          s.swipe = 0;
          cues.push(['bad', '好辣！', f.x, f.y]);
        } else {
          s.swipe++;
          s.cuts++;
          s.score += 5;
          cues.push(['pop', '', f.x, f.y]);
        }
      } else if (f.y > 540 && f.vy > 0) {
        f.cut = 9;
        if (f.kind === CHILI) continue;
        s.hearts--;
        cues.push(['bad', '掉了', Math.max(40, Math.min(440, f.x)), 440]);
      }
    }
    s.list = s.list.filter((f) => f.cut < 9 && f.y < 620);
    if (s.swipe && s.idle > 0.12) cues.push(...combo(s));
    if (s.score >= s.bonus * 100) {
      s.bonus++;
      if (s.hearts < HEARTS && s.hearts > 0) {
        s.hearts++;
        cues.push(['great', '+1 顆心', 240, 200]);
      }
    }
    if (s.hearts <= 0) [s.hearts, s.over] = [0, true];
    return cues;
  },
  up: combo,
};
