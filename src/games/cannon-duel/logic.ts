import { clamp } from '../../game-kit/pen';
import type { Cue, Spot } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 隔山丟布丁：輪流往對面丟，山會被炸出洞，風每回合都不一樣。每關對手越丟越準。 */
export const G = 260;
export const MAX = 420;
export const FULL = 100;
export interface Ball { x: number; y: number; vx: number; vy: number }
export interface State {
  score: number; over: boolean; level: number; ground: number[]; x: [number, number]; hp: [number, number]; turn: 0 | 1; wind: number; ball: Ball | undefined; aim: { vx: number; vy: number }; pull: Spot | undefined;
  trail: Spot[]; old: Spot[]; wait: number; boom: { x: number; y: number; t: number } | undefined; error: number; shots: number;
}
export const height = (ground: number[], x: number) => ground[Math.round(clamp(x, 0, 480))]!;
const wind = (random: Random) => Math.round((random() - 0.5) * 90);
const deal = (level: number, random: Random) => {
  const [peak, at, wave] = [110 + random() * 120, 210 + random() * 60, random() * 6];
  const ground = Array.from({ length: 481 }, (_, x) => 400 - peak * Math.exp(-(((x - at) / 78) ** 2)) + Math.sin(x / 34 + wave) * 9);
  const x: [number, number] = [50 + random() * 30, 402 + random() * 30];
  for (const c of x) {
    const flat = height(ground, c);
    for (let i = Math.round(c) - 22; i <= c + 22; i++) ground[i] = flat;
  }
  return { level, ground, x, hp: [FULL, FULL] as [number, number], turn: 0 as const, wind: wind(random), ball: undefined, pull: undefined, trail: [], old: [], wait: 0, boom: undefined, error: 1, shots: 0 };
};
export const muzzle = (s: State, who: 0 | 1) => ({ x: s.x[who], y: height(s.ground, s.x[who]) - 24 });
/** 飛到落地為止，回傳落點 */
export const land = (s: State, from: Spot, v: { vx: number; vy: number }) => {
  const b = { ...from, ...v };
  for (let t = 0; t < 8; t += 1 / 60) {
    b.vx += s.wind / 60;
    b.vy += G / 60;
    b.x += b.vx / 60;
    b.y += b.vy / 60;
    if (b.x < -60 || b.x > 540) break;
    if (b.x >= 0 && b.x <= 480 && b.y >= height(s.ground, b.x)) break;
  }
  return b;
};
const shoot = (s: State, v: { vx: number; vy: number }) => {
  s.ball = { ...muzzle(s, s.turn), ...v };
  if (!s.turn) s.trail = [];
  s.shots++;
};
const explode = (s: State, x: number, y: number): Cue[] => {
  s.boom = { x, y, t: 0 };
  s.ball = undefined;
  for (let i = Math.max(0, Math.ceil(x - 32)); i <= Math.min(480, x + 32); i++) s.ground[i] = Math.min(468, Math.max(s.ground[i]!, y + Math.sqrt(1024 - (i - x) ** 2) * 0.7));
  const out: Cue[] = [['splash']];
  for (const who of [0, 1] as const) {
    const m = muzzle(s, who);
    const hurt = Math.round(clamp(62 - Math.max(0, Math.hypot(m.x - x, (m.y + 14 - y) * 0.7) - 14) * 1.15, 0, 55));
    if (hurt < 4) continue;
    s.hp[who] = Math.max(0, s.hp[who] - hurt);
    out.push([who ? 'great' : 'bad', `−${hurt}`, m.x, m.y - 30]);
    if (who) s.score += hurt;
  }
  s.wait = 1.1;
  return out;
};
/** 電腦：試一把找最準的，再依關卡手抖；同一關越丟越準 */
export const think = (s: State, random: Random) => {
  const from = muzzle(s, 1);
  let best = { vx: -200, vy: -200, far: 1e9 };
  for (let a = 0.6; a < 1.4; a += 0.08) for (let v = 180; v <= MAX; v += 10) {
    const aim = { vx: -Math.cos(a) * v, vy: -Math.sin(a) * v };
    const far = Math.abs(land(s, from, aim).x - s.x[0]);
    if (far < best.far) best = { ...aim, far };
  }
  const miss = 1 + (random() - 0.5) * 0.42 * s.error * Math.max(0.35, 1 - s.level * 0.13);
  s.error *= 0.86;
  return { vx: best.vx * miss, vy: best.vy * miss };
};
const aimFrom = (from: Spot, at: Spot) => {
  const [dx, dy] = [(from.x - at.x) * 3, (from.y - at.y) * 3];
  const k = Math.min(1, MAX / (Math.hypot(dx, dy) || 1));
  return { vx: dx * k, vy: dy * k };
};
const ready = (s: State) => !s.turn && !s.ball && s.wait <= 0;
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, aim: { vx: 200, vy: -230 }, ...deal(0, random) }),
  down(s, at) {
    if (ready(s)) s.pull = at;
    return [];
  },
  up(s) {
    if (!s.pull || !ready(s)) return [];
    s.pull = undefined;
    if (Math.hypot(s.aim.vx, s.aim.vy) < 70) return [];
    shoot(s, s.aim);
    return [['jump']];
  },
  space(s) {
    if (!ready(s)) return [];
    shoot(s, s.aim);
    return [['jump']];
  },
  step(s, dt, random, hand) {
    if (s.boom && (s.boom.t += dt) > 0.6) s.boom = undefined;
    if (ready(s)) {
      if (s.pull) s.aim = aimFrom(s.pull, hand);
      const [a, v] = [Math.atan2(s.aim.vy, s.aim.vx) + hand.keys * dt * 0.8, clamp(Math.hypot(s.aim.vx, s.aim.vy) - hand.tilt * dt * 120, 60, MAX)];
      if (hand.keys || hand.tilt) s.aim = { vx: Math.cos(a) * v, vy: Math.sin(a) * v };
      return [];
    }
    const b = s.ball;
    if (b) {
      b.vx += s.wind * dt;
      b.vy += G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (!s.turn) s.trail.push({ x: b.x, y: b.y });
      const foe = muzzle(s, s.turn ? 0 : 1);
      if (Math.hypot(b.x - foe.x, b.y - foe.y - 8) < 22) return explode(s, b.x, b.y);
      if (b.x < -60 || b.x > 540) {
        Object.assign(s, { ball: undefined, wait: 0.6 });
        return [['bad', '飛出去了', clamp(b.x, 60, 420), 120]];
      }
      return b.x >= 0 && b.x <= 480 && b.y >= height(s.ground, b.x) ? explode(s, b.x, b.y) : [];
    }
    if ((s.wait -= dt) > 0) return [];
    if (s.hp[0] <= 0) {
      s.over = true;
      return [];
    }
    if (s.hp[1] <= 0) {
      s.score += 50 + s.hp[0];
      if (s.level >= 5) s.over = true;
      else Object.assign(s, deal(s.level + 1, random));
      return [['great', '過關！', 240, 160]];
    }
    if (s.turn && s.shots % 2 === 0) {
      Object.assign(s, { turn: 0, wind: wind(random), old: s.trail });
      return [];
    }
    if (!s.turn) {
      Object.assign(s, { turn: 1, wait: 0.8 });
      return [];
    }
    shoot(s, think(s, random));
    return [['jump']];
  },
};
