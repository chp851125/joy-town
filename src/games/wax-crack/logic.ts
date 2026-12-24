import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 軟軟的捏捏外面包一層脆脆的蠟。按下去會裂，再按就掉一片，剝光之後可以盡情捏。 */
export interface Shard { shape: number[]; x: number; y: number; hits: number; vx: number; vy: number; turn: number; fall: number }
export interface State {
  score: number; over: boolean; toy: number; shards: Shard[]; squash: number; at: Spot; walked: number; free: number; combo: number; best: number; rest: number;
}
export const toys = ['肉球', '水蜜桃', '小熊', '吐司', '章魚'];
export const [CX, CY, RX, RY] = [240, 246, 176, 164];
/** 用中垂線把多邊形切成靠近 a 的那一半 */
const cut = (shape: number[], a: Spot, b: Spot) => {
  const [mx, my, nx, ny] = [(a.x + b.x) / 2, (a.y + b.y) / 2, b.x - a.x, b.y - a.y];
  const side = (i: number) => (shape[i]! - mx) * nx + (shape[i + 1]! - my) * ny;
  const out: number[] = [];
  for (let i = 0; i < shape.length; i += 2) {
    const j = (i + 2) % shape.length;
    const [p, q] = [side(i), side(j)];
    if (p <= 0) out.push(shape[i]!, shape[i + 1]!);
    if (p * q < 0) {
      const t = p / (p - q);
      out.push(shape[i]! + (shape[j]! - shape[i]!) * t, shape[i + 1]! + (shape[j + 1]! - shape[i + 1]!) * t);
    }
  }
  return out;
};
export const shatter = (random: Random, count = 46): Shard[] => {
  const seeds: Spot[] = [];
  for (let i = 0; seeds.length < count && i < 3000; i++) {
    const [a, r] = [random() * Math.PI * 2, Math.sqrt(random())];
    const at = { x: CX + Math.cos(a) * RX * r, y: CY + Math.sin(a) * RY * r };
    if (seeds.every((x) => Math.hypot(x.x - at.x, x.y - at.y) > 38 * (1 - i / 3000))) seeds.push(at);
  }
  const outline = Array.from({ length: 40 }, (_, i) => [CX + Math.cos((i / 20) * Math.PI) * RX, CY + Math.sin((i / 20) * Math.PI) * RY]).flat();
  return seeds.map((a) => ({ shape: seeds.reduce((shape, b) => (a === b ? shape : cut(shape, a, b)), outline), ...a, hits: 0, vx: 0, vy: 0, turn: 0, fall: 0 })).filter((x) => x.shape.length > 5);
};
export const left = (s: State) => s.shards.filter((x) => x.hits < 2).length;
const press = (s: State, at: Spot, random: Random, reach: number): Cue[] => {
  s.at = { x: at.x, y: at.y };
  s.squash = 1;
  let gone = 0;
  let cracked = 0;
  for (const x of s.shards) {
    if (x.hits >= 2 || Math.hypot(x.x - at.x, x.y - at.y) > reach) continue;
    if (++x.hits < 2) {
      cracked++;
      continue;
    }
    gone++;
    const a = Math.atan2(x.y - at.y, x.x - at.x);
    Object.assign(x, { vx: Math.cos(a) * (60 + random() * 160), vy: Math.sin(a) * 100 - 160 - random() * 120, turn: (random() - 0.5) * 9 });
  }
  s.combo = gone;
  s.best = Math.max(s.best, gone);
  s.score += gone * gone * 2 + cracked;
  if (gone) return [['pop'], ...(gone > 1 ? [['good', gone > 4 ? '喀啦喀啦！' : '喀啦！', at.x, at.y - 30] as Cue] : [])];
  return cracked ? [['tap']] : [];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, toy: 0, shards: shatter(random), squash: 0, at: { x: CX, y: CY }, walked: 0, free: 0, combo: 0, best: 0, rest: 0 }),
  down(s, at, random) {
    if (s.rest > 0 || ((at.x - CX) / RX) ** 2 + ((at.y - CY) / RY) ** 2 > 1.2) return [];
    s.walked = 0;
    if (left(s)) return press(s, at, random, 46);
    /* 剝光了，捏八下才換下一個 */
    s.at = { x: at.x, y: at.y };
    s.squash = 1;
    s.score += 2;
    if (++s.free < 8) return [['jump']];
    s.rest = 1;
    return [['great', '好好捏！']];
  },
  step(s, dt, random, hand) {
    s.squash = hand.hold && s.rest <= 0 ? Math.max(0.6, s.squash - dt * 3) * Number(s.squash > 0) : Math.max(0, s.squash - dt * 4);
    for (const x of s.shards)
      if (x.hits >= 2 && x.fall < 1.5) {
        x.fall += dt;
        x.vy += 900 * dt;
        x.x += x.vx * dt;
        x.y += x.vy * dt;
      }
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.toy + 1 >= toys.length) s.over = true;
      else Object.assign(s, { toy: s.toy + 1, shards: shatter(random, 46 + s.toy * 5), free: 0 });
      return [['pop']];
    }
    if (!hand.hold || !left(s)) return [];
    s.walked += Math.hypot(hand.x - hand.fromX, hand.y - hand.fromY);
    if (s.walked < 34) return [];
    s.walked = 0;
    const cues = press(s, hand, random, 34);
    return left(s) ? cues : [...cues, ['great', '剝光光！多捏幾下']];
  },
};
