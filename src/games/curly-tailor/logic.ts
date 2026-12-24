import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 捲捲裁縫店。照單子選款式、布料、花樣，再踩縫紉機，針走到線上時停。 */
export const rows = [
  { name: '款式', options: ['上衣', '裙子', '洋裝', '褲子'] },
  { name: '布料', options: ['#ff9fb8', '#8fc7ff', '#ffe27a', '#b9e8a8'] },
  { name: '花樣', options: ['素色', '點點', '條紋', '格子'] },
] as const;
export const cell = (row: number, i: number) => ({ x: 326 + i * 76, y: 72 + row * 88, w: 70, h: 62 });
export const sew = { x: 326, y: 342, w: 298, h: 46 };
export interface State extends Basic { hearts: number; time: number; want: number[]; now: number[]; phase: 'pick' | 'sew' | 'show'; needle: number; stitches: number[]; t: number; who: number; made: number; patience: number; full: number }
export const ROUND = 100;
const order = (s: State, random: Random) => {
  s.want = rows.map(() => int(0, 3, random));
  s.now = [-1, -1, -1];
  s.full = Math.max(9, 18 - s.made * 0.6);
  Object.assign(s, { phase: 'pick', needle: 0, stitches: [], who: int(0, 4, random), patience: s.full, t: 0 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, hearts: 3, time: ROUND, made: 0 } as State;
  order(s, random);
  return s;
};
/** 針來回走，0 到 1；正中間最好 */
export const needleAt = (s: State) => 0.5 + Math.sin(s.needle) / 2;
const stitch = (s: State): Cue[] => {
  const off = Math.abs(needleAt(s) - 0.5) * 2;
  s.stitches.push(off < 0.2 ? 10 : off < 0.5 ? 6 : 2);
  if (s.stitches.length < 3) return [[off < 0.5 ? 'good' : 'tap', off < 0.2 ? '直的！' : off < 0.5 ? '還行' : '歪了', 475, 330]];
  const points = 20 + s.stitches.reduce((a, b) => a + b, 0) + Math.round((s.patience / s.full) * 10);
  s.score += points;
  s.made++;
  Object.assign(s, { phase: 'show', t: 1.1 });
  return [['great', `完成 +${points}`, 160, 100]];
};
export const digit = (s: State, n: number): Cue[] => {
  if (s.phase !== 'pick' || n > 4) return [];
  const row = s.now.indexOf(-1);
  return row < 0 ? [] : choose(s, row, n - 1);
};
const choose = (s: State, row: number, i: number): Cue[] => {
  s.now[row] = i;
  if (s.now.includes(-1)) return [['tap']];
  const wrong = s.now.findIndex((x, r) => x !== s.want[r]);
  if (wrong < 0) {
    s.phase = 'sew';
    return [['good']];
  }
  s.now[wrong] = -1;
  s.patience -= 3;
  return [['bad', `${rows[wrong]!.name}不對`, 475, 60]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  if (s.phase === 'sew') return !at || at.x > 300 ? stitch(s) : [];
  if (s.phase !== 'pick' || !at) return [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const b = cell(row, i);
    if (at.x > b.x - 3 && at.x < b.x + b.w + 3 && at.y > b.y - 4 && at.y < b.y + b.h + 4) return choose(s, row, i);
  }
  return [];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) {
    s.over = true;
    return [];
  }
  if (s.phase === 'show') {
    if ((s.t -= dt) <= 0) order(s, random);
    return [];
  }
  if (s.phase === 'sew') s.needle += dt * Math.min(6, 3 + s.made * 0.22);
  if ((s.patience -= dt) > 0) return [];
  hurt(s);
  order(s, random);
  return [['bad', '客人先走了', 160, 100]];
};
