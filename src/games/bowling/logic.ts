import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 十格保齡球，計分跟真的一樣。往上滑出去，滑的弧度就是球的旋轉。 */
export const [LEFT, RIGHT, FOUL, R, PIN] = [152, 328, 392, 15, 8];
export interface Pin { x: number; y: number; vx: number; vy: number; up: boolean; a: number; gone: boolean }
export interface State {
  score: number; over: boolean; rolls: number[]; pins: Pin[]; ball: { x: number; y: number; vx: number; vy: number; spin: number; gutter: boolean }; mode: 'ready' | 'roll' | 'sweep'; path: Spot[] | undefined; wait: number; standing: number; strikes: number; talk: string;
}
/** 四排：1、2、3、4 支 */
export const spots = [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => ({ x: 240 + (i - row / 2) * 38, y: 118 - row * 26 })));
const rack = (): Pin[] => spots.map((p) => ({ ...p, vx: 0, vy: 0, up: true, a: 0, gone: false }));
const ready = (x = 240) => ({ x, y: FOUL + 34, vx: 0, vy: 0, spin: 0, gutter: false });
/** 每一格的兩三球和累計分數，還不能算的是 undefined */
export const frames = (rolls: number[]) => {
  const out: { balls: string[]; total: number | undefined }[] = [];
  let at = 0;
  let sum: number | undefined = 0;
  for (let f = 0; f < 10; f++) {
    const [a, b, c] = [rolls[at], rolls[at + 1], rolls[at + 2]];
    const mark = (x: number | undefined, before?: number) => (x === undefined ? '' : before !== undefined && before + x === 10 ? '／' : x === 10 ? 'X' : x === 0 ? '－' : String(x));
    const strike = a === 10;
    const spare = !strike && a !== undefined && b !== undefined && a + b === 10;
    const need: (number | undefined)[] = strike || spare ? [a, b, c] : [a, b];
    sum = sum !== undefined && need.every((x) => x !== undefined) ? sum + need.reduce<number>((x, y) => x + y!, 0) : undefined;
    if (f < 9) out.push({ balls: strike ? ['', 'X'] : [mark(a), mark(b, a)], total: sum });
    else out.push({ balls: [mark(a), strike ? mark(b) : mark(b, a), strike && b !== 10 ? mark(c, b) : mark(c)], total: sum });
    at += strike ? 1 : 2;
  }
  return out;
};
/** 現在是第幾格、第幾球；打完是 undefined */
export const where = (rolls: number[]) => {
  let at = 0;
  for (let f = 0; f < 9; f++) {
    if (at >= rolls.length) return { frame: f, ball: 0 };
    if (rolls[at] === 10) at++;
    else if (at + 1 >= rolls.length) return { frame: f, ball: 1 };
    else at += 2;
  }
  const last = rolls.slice(at);
  if (last.length < 2 || (last.length === 2 && last[0]! + last[1]! >= 10)) return { frame: 9, ball: last.length };
  return undefined;
};
export const total = (rolls: number[]) => frames(rolls).reduce((best, f) => f.total ?? best, 0);
export const throwBall = (s: State, angle: number, power: number, spin: number) => {
  const speed = 330 + power * 260;
  Object.assign(s.ball, { vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed, spin });
  Object.assign(s, { mode: 'roll', path: undefined, wait: 0, standing: s.pins.filter((p) => p.up).length });
};
const finish = (s: State): Cue[] => {
  const down = s.standing - s.pins.filter((p) => p.up).length;
  s.rolls.push(down);
  s.score = total(s.rolls);
  const now = where(s.rolls);
  const cleared = !s.pins.some((p) => p.up);
  const first = s.standing === 10;
  s.strikes = cleared && first ? s.strikes + 1 : cleared ? s.strikes : 0;
  s.talk = cleared ? (first ? (s.strikes > 1 ? `連續 ${s.strikes} 次全倒！` : '全倒！') : '補中！') : s.ball.gutter && !down ? '洗溝了' : `倒 ${down} 支`;
  Object.assign(s, { mode: 'sweep', wait: now ? 1.3 : 2 });
  return [[cleared ? 'great' : down > 6 ? 'good' : down ? 'pop' : 'bad', s.talk, 240, 200]];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, rolls: [], pins: rack(), ball: ready(), mode: 'ready', path: undefined, wait: 0, standing: 10, strikes: 0, talk: '' }),
  down(s, at) {
    if (s.mode !== 'ready') return [];
    s.path = [{ x: at.x, y: at.y }];
    s.ball.x = Math.max(LEFT + R, Math.min(RIGHT - R, at.x));
    return [];
  },
  up(s, at) {
    const path = s.path;
    s.path = undefined;
    if (s.mode !== 'ready' || !path) return [];
    const from = path[0]!;
    const [dx, dy] = [at.x - from.x, from.y - at.y];
    if (dy < 26) return [];
    /* 中間那點離直線多遠就是旋轉 */
    const middle = path[Math.floor(path.length / 2)]!;
    const bend = ((middle.x - from.x) * dy + (middle.y - from.y) * dx) / Math.hypot(dx, dy);
    throwBall(s, Math.max(-0.32, Math.min(0.32, Math.atan2(dx, dy) * 0.55)), Math.min(1, dy / 260), Math.max(-1, Math.min(1, -bend / 34)));
    return [['jump']];
  },
  space(s) {
    if (s.mode !== 'ready') return [];
    throwBall(s, 0, 0.7, 0);
    return [['jump']];
  },
  step(s, dt, random, hand) {
    if (s.mode === 'ready') {
      if (hand.keys) s.ball.x = Math.max(LEFT + R, Math.min(RIGHT - R, s.ball.x + hand.keys * 90 * dt));
      if (s.path && Math.hypot(hand.x - s.path.at(-1)!.x, hand.y - s.path.at(-1)!.y) > 4) s.path.push({ x: hand.x, y: hand.y });
      return [];
    }
    if (s.mode === 'sweep') {
      if ((s.wait -= dt) > 0) return [];
      const now = where(s.rolls);
      if (!now) {
        s.over = true;
        return [];
      }
      if (now.ball === 0 || !s.pins.some((p) => p.up)) s.pins = rack();
      else for (const p of s.pins) if (!p.up) p.gone = true;
      Object.assign(s, { mode: 'ready', ball: ready(s.ball.gutter ? 240 : Math.max(LEFT + R, Math.min(RIGHT - R, 240))) });
      return [['tap']];
    }
    return slide(s, dt, random);
  },
};
const slide = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  const b = s.ball;
  s.wait += dt;
  for (let n = 0; n < 6; n++) {
    const h = dt / 6;
    b.x += b.vx * h;
    b.y += b.vy * h;
    /* 前半段很滑，後半段才吃到旋轉 */
    if (!b.gutter && b.y < 290) b.vx += b.spin * 250 * h;
    if (!b.gutter && b.y > 20 && (b.x < LEFT || b.x > RIGHT)) {
      b.gutter = true;
      b.vx = 0;
      b.x = b.x < 240 ? LEFT - 13 : RIGHT + 13;
      cues.push(['bad']);
    }
    for (const p of s.pins) {
      if (p.gone) continue;
      if (!p.up) {
        p.x += p.vx * h;
        p.y += p.vy * h;
        p.vx *= 1 - 2.4 * h;
        p.vy *= 1 - 2.4 * h;
      }
      if (b.gutter) continue;
      const [dx, dy] = [p.x - b.x, p.y - b.y];
      const d = Math.hypot(dx, dy) || 1;
      if (d >= R + PIN) continue;
      const [ux, uy] = [dx / d, dy / d];
      const push = (b.vx - p.vx) * ux + (b.vy - p.vy) * uy;
      p.x = b.x + ux * (R + PIN);
      p.y = b.y + uy * (R + PIN);
      if (push <= 0) continue;
      if (p.up) cues.push(['pop']);
      p.up = false;
      p.vx += ux * push * 1.15;
      p.vy += uy * push * 1.15;
      b.vx -= ux * push * 0.2;
      b.vy -= uy * push * 0.2;
    }
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const [a, c] = [s.pins[i]!, s.pins[j]!];
      if (i === j || a.gone || c.gone || a.up || (!c.up && j < i)) continue;
      const [dx, dy] = [c.x - a.x, c.y - a.y];
      const d = Math.hypot(dx, dy) || 1;
      /* 倒下的瓶子比較長，掃得到隔壁 */
      if (d >= PIN * 2.15) continue;
      const [ux, uy] = [dx / d, dy / d];
      const push = (a.vx - c.vx) * ux + (a.vy - c.vy) * uy;
      if (push <= 60) continue;
      if (c.up) cues.push(['pop']);
      c.up = false;
      c.vx += ux * push * 0.68 + (random() - 0.5) * 50;
      c.vy += uy * push * 0.68;
      a.vx -= ux * push * 0.7;
      a.vy -= uy * push * 0.7;
    }
  }
  for (const p of s.pins) if (!p.up) p.a += (Math.abs(p.vx) + Math.abs(p.vy)) * dt * 0.05;
  const still = s.pins.every((p) => p.up || p.gone || Math.hypot(p.vx, p.vy) < 30);
  if ((b.y < -30 && still) || s.wait > 6) return [...cues.slice(0, 2), ...finish(s)];
  return cues.slice(0, 2);
};
