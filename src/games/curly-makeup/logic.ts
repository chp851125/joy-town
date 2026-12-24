import type { Basic, Cue, Side, Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 捲捲化妝。先看照片幾秒，再照記憶畫出一樣的妝。 */
export const parts = [
  { name: '眼影', options: ['#ff9fb8', '#a9cbfa', '#b9e8a8', '#d9b8f5'] },
  { name: '腮紅', options: ['#ff8fa3', '#ffb35c', '#e79ad6', '#ffd84d'] },
  { name: '口紅', options: ['#e8304a', '#ff8a5c', '#b8559a', '#8a5a4a'] },
  { name: '髮飾', options: ['蝴蝶結', '小花', '星星', '皇冠'] },
] as const;
export const cell = (part: number, i: number) => ({ x: 388 + i * 60, y: 66 + part * 80, w: 54, h: 54 });
export const done = { x: 440, y: 400, w: 130, h: 54 };
export const ROUNDS = 6;
export interface State extends Basic { want: number[]; now: number[]; phase: 'look' | 'paint' | 'show'; t: number; round: number; right: number; row: number }
const setup = (s: State, random: Random) => {
  s.want = parts.map(() => int(0, 3, random));
  s.now = [-1, -1, -1, -1];
  Object.assign(s, { phase: 'look', t: Math.max(1.6, 4 - s.round * 0.4), row: 0 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, round: 0, right: 0 } as State;
  setup(s, random);
  return s;
};
const finish = (s: State): Cue[] => {
  s.right = s.want.filter((x, i) => x === s.now[i]).length;
  const points = s.right * 20 + (s.right === 4 ? Math.round(Math.max(0, s.t) * 2) + 20 : 0);
  s.score += points;
  s.round++;
  Object.assign(s, { phase: 'show', t: 2 });
  return [[s.right === 4 ? 'great' : s.right > 1 ? 'good' : 'bad', s.right === 4 ? `一模一樣 +${points}` : `對了 ${s.right} 個 +${points}`, 190, 90]];
};
const choose = (s: State, part: number, i: number): Cue[] => {
  s.now[part] = i;
  s.row = Math.min(3, part + 1);
  return [['tap']];
};
export const digit = (s: State, n: number): Cue[] => (s.phase === 'paint' && n < 5 ? choose(s, s.row, n - 1) : []);
export const press = (s: State, side: Side, _: Random, at?: Spot): Cue[] => {
  if (s.phase !== 'paint') return [];
  const ready = s.now.every((x) => x >= 0);
  if (!at) return !side && ready ? finish(s) : [];
  const hit = (b: { x: number; y: number; w: number; h: number }) => at.x > b.x - 3 && at.x < b.x + b.w + 3 && at.y > b.y - 6 && at.y < b.y + b.h + 6;
  if (hit(done)) return ready ? finish(s) : [['bad', '還有沒畫的', 505, 380]];
  for (let part = 0; part < 4; part++) for (let i = 0; i < 4; i++) if (hit(cell(part, i))) return choose(s, part, i);
  return [];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if ((s.t -= dt) > 0) return [];
  if (s.phase === 'look') Object.assign(s, { phase: 'paint', t: 20 });
  else if (s.phase === 'paint') return finish(s);
  else if (s.round >= ROUNDS) s.over = true;
  else setup(s, random);
  return [];
};
