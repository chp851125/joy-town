import type { Cue } from '../../game-kit/quick';
import { shake } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 射飛鏢，跟貓比 301。剛好扣到 0 才算贏，不用雙倍收尾。 */
export const [CX, CY, R, START] = [240, 226, 172, 301];
/** 由內到外：紅心、外紅心、三倍環、兩倍環的半徑 */
export const ring = { bull: 11, outer: 25, t1: 88, t2: 105, d1: 156, d2: R };
export const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const;
export const value = (x: number, y: number): { n: number; times: number; points: number } => {
  const [dx, dy] = [x - CX, y - CY];
  const d = Math.hypot(dx, dy);
  if (d > ring.d2) return { n: 0, times: 0, points: 0 };
  if (d <= ring.bull) return { n: 25, times: 2, points: 50 };
  if (d <= ring.outer) return { n: 25, times: 1, points: 25 };
  const turn = Math.atan2(dx, -dy) / (Math.PI * 2);
  const n = order[Math.floor((((turn + 1) % 1) * 20 + 0.5) % 20)]!;
  const times = d > ring.d1 ? 2 : d > ring.t1 && d <= ring.t2 ? 3 : 1;
  return { n, times, points: n * times };
};
export interface Dart { x: number; y: number }
export interface State { score: number; over: boolean; left: [number, number]; who: 0 | 1; from: number; darts: Dart[]; wait: number; held: number; t: number; aim: Dart; ready: boolean; /** 這一輪射完了，等一下換人 */ done: boolean; rounds: number; high: number; won: boolean }
/** 準心中間的位置：瞄準點在手指上方，手機才看得到 */
export const LIFT = 46;
/** 晃動的幅度：剛按下最晃，停一下變穩，撐太久手又開始抖 */
export const wobble = (held: number) => (held < 0.9 ? 26 - held * 18 : Math.min(26, 10 + Math.max(0, held - 1.8) * 14));
const throwAt = (s: State, x: number, y: number): Cue[] => {
  const hit = value(x, y);
  s.darts.push({ x, y });
  const next = s.left[s.who] - hit.points;
  const at = [x, Math.max(50, y - 30)] as const;
  if (next < 0) {
    s.left[s.who] = s.from;
    s.wait = 1.5;
    s.done = true;
    s.ready = false;
    return [['bad', '扣過頭，這輪不算', 240, 60]];
  }
  s.left[s.who] = next;
  const text = hit.times === 3 ? `三倍 ${hit.points}` : hit.times === 2 ? (hit.n === 25 ? '紅心 50' : `兩倍 ${hit.points}`) : hit.points ? `${hit.points}` : '沒中';
  if (!next || s.darts.length === 3) {
    s.done = true;
    s.wait = next ? 1.3 : 1.8;
    s.ready = false;
    if (!s.who) s.high = Math.max(s.high, s.from - next);
  }
  return [[!next ? 'great' : hit.points > 24 ? 'good' : hit.points ? 'tap' : 'bad', next ? text : '剛好 0！', ...at]];
};
/** 貓想瞄的地方 */
const target = (left: number): Dart => {
  const want = left > 60 ? { n: 20, r: 96 } : left <= 20 ? { n: left, r: 130 } : left === 25 || left === 50 ? { n: 20, r: 0 } : left % 2 === 0 && left <= 40 ? { n: left / 2, r: 164 } : { n: Math.min(20, left - 20 > 0 ? left - 20 : left), r: 130 };
  const a = (order.indexOf(want.n as 20) / 20) * Math.PI * 2;
  return { x: CX + Math.sin(a) * want.r, y: CY - Math.cos(a) * want.r };
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, left: [START, START], who: 0, from: START, darts: [], wait: 0, held: 0, t: 0, aim: { x: CX, y: CY }, ready: false, done: false, rounds: 1, high: 0, won: false }),
  step(s, dt, random, hand) {
    s.t += dt;
    s.held = hand.hold ? s.held + dt : 0;
    if (hand.keys || hand.tilt) Object.assign(hand, { x: Math.max(0, Math.min(480, hand.x + hand.keys * 170 * dt)), y: Math.max(0, Math.min(480, hand.y + hand.tilt * 170 * dt)) });
    const w = wobble(s.held);
    s.aim = { x: hand.x + Math.sin(s.t * 2.3) * w + Math.sin(s.t * 5.1) * w * 0.3, y: hand.y - LIFT + Math.cos(s.t * 3.1) * w + Math.sin(s.t * 4.3) * w * 0.3 };
    if (s.wait) {
      if ((s.wait = Math.max(0, s.wait - dt))) return [];
      if (!s.left[s.who]) {
        s.won = !s.who;
        s.score = s.won ? 200 + s.left[1] : Math.round((START - s.left[0]) / 3);
        s.over = true;
        return [];
      }
      if (s.done) {
        s.done = false;
        s.who = s.who ? 0 : 1;
        if (!s.who) s.rounds++;
        s.from = s.left[s.who];
        s.darts = [];
        if (s.who) s.wait = 0.8;
        return [];
      }
    }
    if (!s.who) return [];
    const aim = target(s.left[1]);
    const out = throwAt(s, aim.x + shake(random, 45), aim.y + shake(random, 45));
    s.wait ||= 0.8;
    return out;
  },
  down(s) {
    s.ready = !s.who && !s.wait;
    return [];
  },
  up(s, _, random) {
    if (!s.ready || s.who || s.wait) return [];
    s.ready = false;
    return throwAt(s, s.aim.x + shake(random, 26), s.aim.y + shake(random, 26));
  },
};
