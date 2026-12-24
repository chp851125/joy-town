import { hurt, type Basic, type Cue } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 空中飛人。鞦韆盪到右邊、下一個盪到左邊時跳過去。 */
export const [LENGTH, GAP, TOP] = [180, 330, 70] as const;
export interface Swing { speed: number; phase: number; size: number }
export interface State extends Basic { hearts: number; me: Swing; next: Swing; after: Swing; fly: number; missed: boolean; move: number; from: number; rest: number }
export const angle = (w: Swing) => Math.sin(w.phase) * w.size;
export const hand = (w: Swing, x: number) => ({ x: x + Math.sin(angle(w)) * LENGTH, y: TOP + Math.cos(angle(w)) * LENGTH });
/** 一快一慢輪流，兩個鞦韆才一定會碰頭 */
const make = (count: number, random: Random): Swing => ({ speed: (count % 2 ? 2.6 : 1.9) + between(0, 0.2, random) + Math.min(1.4, count * 0.04), phase: between(0, 6, random), size: between(0.72, 0.9, random) });
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, me: make(0, random), next: make(1, random), after: make(2, random), fly: 0, missed: false, move: 0, from: 0, rest: 0 });
export const distance = (s: State) => hand(s.next, GAP).x - hand(s.me, 0).x;
/** 跳得到的距離，越後面越短 */
export const reach = (s: State) => Math.max(122, 168 - s.score * 1.4);
export const press = (s: State): Cue[] => {
  if (s.fly || s.move) return [];
  s.missed = distance(s) > reach(s);
  s.fly = 0.32;
  s.from = hand(s.me, 0).x;
  return [['jump']];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (!s.fly || !s.missed) for (const w of [s.me, s.next, s.after]) w.phase += w.speed * dt * (s.fly ? 0.15 : 1);
  s.move = Math.max(0, s.move - dt * 3);
  if (!s.fly || (s.fly -= dt) > 0) return [];
  s.fly = 0;
  if (s.missed) {
    s.missed = false;
    hurt(s);
    return [['bad', '沒抓到', 320, 330]];
  }
  s.score++;
  Object.assign(s, { me: s.next, next: s.after, after: make(s.score, random), move: 1 });
  return [['good', '+1', 320, 180]];
};
