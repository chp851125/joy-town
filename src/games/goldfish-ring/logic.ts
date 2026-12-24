import { type Basic, type Cue, type Input, type Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 圓盆撈金魚。魚沿著盆子繞圈，網子跟著魚走，圈圈轉滿就撈起來，再倒進碗裡。 */
export const POOL = { x: 238, y: 242, r: 204 };
export const BOWL = { x: 556, y: 350, r: 84 };
export const NET = 50;
export const TIME = 90;
export const prizes = [['金賞', 10], ['銀賞', 8], ['銅賞', 5]] as const;
export const kinds = [
  { name: '紅金魚', points: 10, speed: 0.42, need: 1, size: 1.25 },
  { name: '白金魚', points: 15, speed: 0.6, need: 1.1, size: 1.15 },
  { name: '小金魚', points: 25, speed: 0.78, need: 0.9, size: 0.95 },
  { name: '凸眼黑金魚', points: 40, speed: 0.34, need: 2, size: 1.6 },
];
export interface Fish { kind: number; a: number; r: number; wave: number }
export interface State extends Basic { time: number; nets: number; paper: number; fish: Fish[]; hold: Fish | undefined; on: Fish | undefined; fill: number; caught: number; down: boolean; net: { x: number; y: number }; fast: number }
const spawn = (random: Random, a = random() * Math.PI * 2): Fish => {
  const roll = random();
  return { kind: roll < 0.5 ? 0 : roll < 0.76 ? 1 : roll < 0.9 ? 2 : 3, a, r: 60 + random() * 112, wave: random() * 6 };
};
export const create = (random: Random): State => ({ score: 0, over: false, time: TIME, nets: 3, paper: 1, fish: Array.from({ length: 14 }, (_, i) => spawn(random, (i / 14) * Math.PI * 2)), hold: undefined, on: undefined, fill: 0, caught: 0, down: false, net: { x: 320, y: 200 }, fast: 0 });
export const spot = (f: Fish, time: number) => {
  const r = f.r + Math.sin(time * 1.3 + f.wave) * 9;
  return { x: POOL.x + Math.cos(f.a) * r, y: POOL.y + Math.sin(f.a) * r };
};
export const inBowl = (p: { x: number; y: number }) => Math.hypot(p.x - BOWL.x, p.y - BOWL.y) < BOWL.r + 24;
export const press = (s: State, side: Side): Cue[] => {
  /* 空白鍵也能按住 */
  void side;
  s.down = true;
  s.fill = 0;
  return [['splash']];
};
const tear = (s: State): Cue[] => {
  s.nets--;
  s.paper = 1;
  s.fill = 0;
  s.on = undefined;
  if (s.hold) s.fish.push(s.hold);
  s.hold = undefined;
  s.down = false;
  if (s.nets <= 0) s.over = true;
  return [['bad', '破掉了！', s.net.x, s.net.y - 50]];
};
export const release = (s: State, random: Random): Cue[] => {
  s.down = false;
  s.fill = 0;
  s.on = undefined;
  if (!s.hold) return [];
  const fish = s.hold;
  s.hold = undefined;
  if (inBowl(s.net)) {
    s.caught++;
    s.score += kinds[fish.kind]!.points;
    s.fish.push(spawn(random));
    return [['great', `+${kinds[fish.kind]!.points}`, BOWL.x, BOWL.y - 60]];
  }
  s.fish.push(fish);
  return [['splash', '掉回去了', s.net.x, s.net.y - 50]];
};
export const step = (s: State, dt: number, _random: Random, input: Input): Cue[] => {
  if ((s.time -= dt) <= 0) {
    s.time = 0;
    s.over = true;
  }
  for (const f of s.fish) f.a += kinds[f.kind]!.speed * dt * (110 / f.r) ** 0.5;
  /* 手指玩時網子放在手指上方一點才看得到，所以網子跟得有點慢也沒關係 */
  const [dx, dy] = [input.x - s.net.x, input.y - s.net.y];
  const go = Math.min(1, dt * 16);
  s.net.x += dx * go;
  s.net.y += dy * go;
  const speed = (Math.hypot(dx, dy) * go) / Math.max(dt, 0.001);
  s.fast += (speed - s.fast) * Math.min(1, dt * 10);
  if (!s.down) return [];
  if (s.hold) {
    /* 魚在網子上會一直扭，拿太久也會破 */
    s.paper -= dt * (0.05 + kinds[s.hold.kind]!.need * 0.04);
    return s.paper <= 0 ? tear(s) : [];
  }
  if (Math.hypot(s.net.x - POOL.x, s.net.y - POOL.y) > POOL.r + 20) return [];
  s.paper -= dt * (0.035 + Math.max(0, s.fast - 260) * 0.0006);
  if (s.paper <= 0) return tear(s);
  const near = s.fish.map((f) => ({ f, d: Math.hypot(spot(f, s.time).x - s.net.x, spot(f, s.time).y - s.net.y) })).sort((a, b) => a.d - b.d)[0];
  if (!near || near.d > NET) {
    s.on = undefined;
    s.fill = Math.max(0, s.fill - dt * 2);
    return [];
  }
  if (s.on !== near.f && near.d < NET * 0.8) s.on = near.f;
  if (!s.on) return [];
  s.fill += (dt / kinds[s.on.kind]!.need) * (near.d < NET * 0.5 ? 1.25 : 0.7);
  if (s.fill < 1) return [];
  s.hold = s.on;
  s.fish = s.fish.filter((f) => f !== s.hold);
  s.on = undefined;
  s.fill = 0;
  s.paper -= 0.12 + kinds[s.hold.kind]!.need * 0.05;
  if (s.paper <= 0) return tear(s);
  return [['good', '拿去碗裡！', s.net.x, s.net.y - 60]];
};
export const prize = (n: number) => prizes.find(([, need]) => n >= need)?.[0];
