import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 九顆球不分號碼，先打進五顆的贏。打進就能繼續打，白球掉袋換對方。 */
export const TABLE = { x: 24, y: 56, w: 432, h: 226 };
export const [BALL, POCKET] = [9, 16];
const { x: X, y: Y, w: W, h: H } = TABLE;
export const pockets: Spot[] = [[X, Y], [X + W / 2, Y - 5], [X + W, Y], [X, Y + H], [X + W / 2, Y + H + 5], [X + W, Y + H]].map(([x, y]) => ({ x: x!, y: y! }));
export interface Ball { x: number; y: number; vx: number; vy: number; id: number; in: boolean; sink: number }
export interface State {
  score: number; over: boolean; stage: number; balls: Ball[]; turn: 'me' | 'foe'; mode: 'aim' | 'roll' | 'rest'; pull: Spot | undefined; mine: number; yours: number; potted: number; think: number; wait: number; won: boolean; best: number; run: number; plan: { a: number; power: number } | undefined; scratch: boolean;
}
export const foes = [{ name: '小豬', noise: 0.075, guest: 4 }, { name: '棕熊', noise: 0.034, guest: 2 }, { name: '兔老大', noise: 0.012, guest: 1 }];
export const [WIN, MOST] = [5, 900];
const rack = (random: Random): Ball[] => {
  const at = (id: number, x: number, y: number): Ball => ({ id, x: x + (random() - 0.5) * 0.6, y: y + (random() - 0.5) * 0.6, vx: 0, vy: 0, in: false, sink: 0 });
  const cy = Y + H / 2;
  const spots = [[0, 0], [1, -0.5], [1, 0.5], [2, -1], [2, 0], [2, 1], [3, -0.5], [3, 0.5], [4, 0]];
  return [at(0, X + 104, cy), ...spots.map(([dx, dy], i) => at(i + 1, X + 300 + dx! * BALL * 1.76, cy + dy! * BALL * 2.04))];
};
export const moving = (s: State) => s.balls.some((b) => !b.in && Math.hypot(b.vx, b.vy) > 0);
export const cue = (s: State) => s.balls[0]!;
export const shoot = (s: State, a: number, power: number) => {
  const c = cue(s);
  c.vx = Math.cos(a) * power * MOST;
  c.vy = Math.sin(a) * power * MOST;
  Object.assign(s, { mode: 'roll', potted: 0, scratch: false, pull: undefined, plan: undefined });
};
/** 拉桿：從白球往後拉，越遠越用力 */
export const aim = (s: State, at: Spot) => {
  const c = cue(s);
  const [dx, dy] = [s.pull!.x - at.x, s.pull!.y - at.y];
  return { a: Math.atan2(dy, dx), power: Math.max(0, Math.min(1, (Math.hypot(dx, dy) - 8) / 130)), x: c.x, y: c.y };
};
/** 沿著方向第一個會撞到什麼 */
export const trace = (balls: Ball[], x: number, y: number, a: number, skip = 0) => {
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  let far = 1e9;
  let hit: Ball | undefined;
  for (const b of balls) {
    if (b.in || b.id === skip) continue;
    const [dx, dy] = [b.x - x, b.y - y];
    const along = dx * ux + dy * uy;
    const off = Math.abs(dx * uy - dy * ux);
    if (along <= 0 || off >= BALL * 2) continue;
    const d = along - Math.sqrt(4 * BALL * BALL - off * off);
    if (d < far) (far = d), (hit = b);
  }
  const edge = Math.min(ux > 0 ? (X + W - BALL - x) / ux : ux < 0 ? (X + BALL - x) / ux : 1e9, uy > 0 ? (Y + H - BALL - y) / uy : uy < 0 ? (Y + BALL - y) / uy : 1e9);
  return far < edge ? { d: far, ball: hit } : { d: edge, ball: undefined };
};
/** 電腦：每顆球配每個袋口都算一次，挑角度最小、路上沒擋到的 */
export const plan = (s: State, noise: number, random: Random) => {
  const c = cue(s);
  let best = { value: -1e9, a: random() * 6.28, power: 0.5 };
  for (const b of s.balls.slice(1)) {
    if (b.in) continue;
    for (const p of pockets) {
      const out = Math.atan2(p.y - b.y, p.x - b.x);
      const long = Math.hypot(p.x - b.x, p.y - b.y);
      const ghost = { x: b.x - Math.cos(out) * BALL * 2, y: b.y - Math.sin(out) * BALL * 2 };
      const a = Math.atan2(ghost.y - c.y, ghost.x - c.x);
      const near = Math.hypot(ghost.x - c.x, ghost.y - c.y);
      const bend = Math.abs(Math.atan2(Math.sin(out - a), Math.cos(out - a)));
      if (bend > 1.25) continue;
      const first = trace(s.balls, c.x, c.y, a);
      const after = trace(s.balls.filter((x) => x !== b), b.x, b.y, out);
      const blocked = Number(first.ball !== b) + Number(!!after.ball && after.d < long);
      const value = -bend * 160 - long * 0.5 - near * 0.3 - blocked * 500 + random() * 20;
      if (value > best.value) best = { value, a, power: Math.min(1, 0.3 + (near + long / Math.max(0.35, Math.cos(bend))) / 850) };
    }
  }
  return { a: best.a + (random() + random() + random() - 1.5) * noise * 1.4, power: best.power };
};
/** 推進一小步，回傳聲音 */
export const roll = (s: State, dt: number): Cue[] => {
  const cues: Cue[] = [];
  const parts = 8;
  const h = dt / parts;
  for (let n = 0; n < parts; n++) {
    for (const b of s.balls) {
      if (b.in) continue;
      b.x += b.vx * h;
      b.y += b.vy * h;
      const pocket = pockets.find((p) => Math.hypot(p.x - b.x, p.y - b.y) < POCKET);
      if (pocket) {
        Object.assign(b, { in: true, sink: 1, vx: 0, vy: 0, x: pocket.x, y: pocket.y });
        if (b.id) s.potted++;
        else s.scratch = true;
        cues.push([b.id ? 'good' : 'bad', b.id ? '進袋' : '白球掉袋', b.x, b.y + (b.y > 150 ? -30 : 40)]);
        continue;
      }
      const [mouthX, mouthY] = [Math.min(b.x - X, X + W - b.x, Math.abs(b.x - X - W / 2)) < POCKET * 0.95, Math.min(b.y - Y, Y + H - b.y) < POCKET * 0.95];
      if (!mouthX && (b.y < Y + BALL || b.y > Y + H - BALL)) {
        b.y = Math.max(Y + BALL, Math.min(Y + H - BALL, b.y));
        b.vy *= -0.82;
        if (Math.abs(b.vy) > 60) cues.push(['tap']);
      }
      if (!mouthY && (b.x < X + BALL || b.x > X + W - BALL)) {
        b.x = Math.max(X + BALL, Math.min(X + W - BALL, b.x));
        b.vx *= -0.82;
        if (Math.abs(b.vx) > 60) cues.push(['tap']);
      }
      /* 在袋口邊邊也不能跑出桌外 */
      b.x = Math.max(X - 4, Math.min(X + W + 4, b.x));
      b.y = Math.max(Y - 6, Math.min(Y + H + 6, b.y));
      const v = Math.hypot(b.vx, b.vy);
      const next = Math.max(0, v - (72 + v * 0.42) * h);
      const k = v ? next / v : 0;
      b.vx *= k;
      b.vy *= k;
    }
    for (let i = 0; i < s.balls.length; i++) for (let j = i + 1; j < s.balls.length; j++) {
      const [a, b] = [s.balls[i]!, s.balls[j]!];
      if (a.in || b.in) continue;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= BALL * 2) continue;
      const [ux, uy] = [dx / d, dy / d];
      const gap = (BALL * 2 - d) / 2;
      (a.x -= ux * gap), (a.y -= uy * gap), (b.x += ux * gap), (b.y += uy * gap);
      const push = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy;
      if (push <= 0) continue;
      const f = push * 0.97;
      (a.vx -= f * ux), (a.vy -= f * uy), (b.vx += f * ux), (b.vy += f * uy);
      if (push > 40) cues.push(['pop']);
    }
  }
  return cues;
};
const respot = (s: State) => {
  const c = cue(s);
  for (let n = 0; n < 40; n++) {
    Object.assign(c, { in: false, sink: 0, vx: 0, vy: 0, x: X + 104 + (n % 5) * 12, y: Y + H / 2 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 10 });
    if (c.y > Y + 20 && c.y < Y + H - 20 && s.balls.every((b) => b === c || b.in || Math.hypot(b.x - c.x, b.y - c.y) > BALL * 2.2)) return;
  }
};
const deal = (stage: number, random: Random) => ({ stage, balls: rack(random), turn: 'me' as const, mode: 'aim' as const, pull: undefined, mine: 0, yours: 0, potted: 0, think: 0, wait: 0, run: 0, plan: undefined, scratch: false, won: false });
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, best: 0, ...deal(0, random) }),
  down(s, at) {
    if (s.mode === 'aim' && s.turn === 'me') s.pull = { x: at.x, y: at.y };
    return [];
  },
  up(s, at) {
    if (!s.pull) return [];
    const { a, power } = aim(s, at);
    s.pull = undefined;
    if (power < 0.03) return [];
    shoot(s, a, power);
    return [['tap']];
  },
  step(s, dt, random) {
    for (const b of s.balls) b.sink = Math.max(0, b.sink - dt * 4);
    if (s.mode === 'rest') {
      if ((s.wait -= dt) > 0) return [];
      if (!s.won || s.stage + 1 >= foes.length) {
        s.over = true;
        return [];
      }
      Object.assign(s, deal(s.stage + 1, random));
      return [['good', `下一位：${foes[s.stage]!.name}`]];
    }
    if (s.mode === 'aim') {
      if (s.turn === 'me') return [];
      s.plan ??= plan(s, foes[s.stage]!.noise, random);
      if ((s.think += dt) < 1.1) return [];
      s.think = 0;
      shoot(s, s.plan.a, s.plan.power);
      return [['tap']];
    }
    const cues = roll(s, dt).slice(0, 3);
    if (moving(s)) return cues;
    /* 球都停了，算這一桿 */
    const mine = s.turn === 'me';
    if (mine) {
      s.mine += s.potted;
      s.run = s.potted && !s.scratch ? s.run + s.potted : 0;
      s.best = Math.max(s.best, s.run);
      s.score += s.potted * 20 + (s.potted > 1 ? 20 : 0) + (s.run > 1 ? s.run * 5 : 0);
    } else s.yours += s.potted;
    if (s.scratch) respot(s);
    if (!s.potted || s.scratch) {
      s.turn = mine ? 'foe' : 'me';
      s.run = 0;
    }
    s.mode = 'aim';
    s.think = 0;
    if (s.mine < WIN && s.yours < WIN) return cues;
    s.won = s.mine >= WIN;
    s.mode = 'rest';
    s.wait = 1.8;
    if (s.won) s.score += 100 + (s.stage + 1) * 50;
    return [...cues, s.won ? ['great', `贏了${foes[s.stage]!.name}！`] : ['bad', `${foes[s.stage]!.name}先進五顆`]];
  },
};
