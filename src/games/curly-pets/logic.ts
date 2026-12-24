import type { Basic, Cue, Input, Side, Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 寵物美容。洗、沖、吹、梳四個步驟，換對工具再把全身都刷過。 */
export const tools = [{ name: '泡泡', color: '#ffb3c8' }, { name: '沖水', color: '#6fc9f5' }, { name: '吹乾', color: '#ffd23f' }, { name: '梳毛', color: '#b9e8a8' }];
export const buttons = tools.map((_, i) => ({ x: 36 + i * 144, y: 394, w: 134, h: 70 }));
export const ROUND = 90;
export const CENTER = { x: 320, y: 218 };
/** 身上要處理的地方，每個記錄做到第幾步 */
export const patches = Array.from({ length: 26 }, (_, i) => {
  const ring = i < 1 ? 0 : i < 9 ? 1 : 2;
  const [count, start] = [[1, 0], [8, 1], [17, 9]][ring] as [number, number];
  const a = ((i - start) / count) * Math.PI * 2;
  return { x: CENTER.x + Math.cos(a) * ring * 56, y: CENTER.y + Math.sin(a) * ring * 46 };
});
export interface State extends Basic { time: number; tool: number; stage: number; done: number[]; pet: number; count: number; rest: number; spent: number }
const fresh = (s: State, random: Random) => {
  let pet = int(0, 4, random);
  if (pet === s.pet) pet = (pet + 1) % 5;
  Object.assign(s, { pet, stage: 0, tool: -1, done: patches.map(() => 0), rest: 0, spent: 0 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, time: ROUND, pet: -1, count: 0 } as State;
  fresh(s, random);
  return s;
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 4) return [];
  s.tool = n - 1;
  return s.tool === s.stage ? [['tap']] : [['bad', `現在要${tools[s.stage]!.name}`, 320, 360]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = at ? buttons.findIndex((b) => at.x > b.x && at.x < b.x + b.w && at.y > b.y - 6) : -1;
  return i < 0 || s.rest ? [] : digit(s, i + 1);
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) {
    s.over = true;
    return [];
  }
  if (s.rest) {
    if ((s.rest -= dt) <= 0) fresh(s, random);
    return [];
  }
  s.spent += dt;
  if (!input.hold || s.tool !== s.stage || input.y > 385) return [];
  patches.forEach((q, i) => {
    if (s.done[i] === s.stage && Math.hypot(q.x - input.x, q.y - input.y) < 42) s.done[i]!++;
  });
  if (s.done.some((x) => x <= s.stage)) return [];
  if (++s.stage < 4) return [['good', `接著${tools[s.stage]!.name}`, 320, 60]];
  s.stage = 3;
  s.rest = 1.4;
  s.count++;
  const points = 50 + Math.max(0, Math.round((22 - s.spent) * 3));
  s.score += points;
  return [['great', `香噴噴 +${points}`, 320, 80]];
};
