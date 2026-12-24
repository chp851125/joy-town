import { inside } from '../../game-kit/pen';
import { type Basic, type Cue, type Input, type Side, type Spot } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 棉花糖。選糖色，按住讓它捲大，到紅線就放開，再裝上客人要的耳朵和表情。 */
export const sugars = [['草莓', '#ffc0d4'], ['蘇打', '#b7e3ff'], ['檸檬', '#fff0a0'], ['葡萄', '#dcc6fa']] as const;
export const ears = ['兔耳', '熊耳', '貓耳'];
export const faces = ['微笑', '發呆', '驚訝'];
export const GUESTS = 6;
export interface Want { sugar: number; ear: number; face: number }
export interface State extends Basic { guest: number; want: Want; phase: 'sugar' | 'spin' | 'deco' | 'show'; sugar: number; size: number; goal: number; ear: number; face: number; t: number; mark: number; time: number; stars: number }
export const sugarAt = (i: number) => ({ x: 24 + i * 76, y: 396, w: 68, h: 68 });
export const partAt = (i: number) => ({ x: 352 + (i % 3) * 92, y: 262 + Math.floor(i / 3) * 74, w: 84, h: 64 });
export const DONE = { x: 352, y: 412, w: 268, h: 52 };
export const MACHINE = { x: 170, y: 250 };
const next = (s: State, random: Random) => {
  s.guest++;
  const [sugar, ear, face] = [Math.floor(random() * 4), Math.floor(random() * 3), Math.floor(random() * 3)];
  Object.assign(s, { want: { sugar, ear, face }, phase: 'sugar', sugar: -1, size: 0, goal: 0.62 + random() * 0.3, ear: -1, face: -1, t: 0, time: 26 - s.guest * 1.5 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, guest: 0, mark: 0, stars: 0 } as State;
  next(s, random);
  return s;
};
const finish = (s: State, late = false): Cue[] => {
  const w = s.want;
  const near = Math.max(0, 1 - Math.abs(s.size - s.goal) / 0.3);
  s.mark = Math.round(near * 40) + (s.sugar === w.sugar ? 25 : 0) + (s.ear === w.ear ? 15 : 0) + (s.face === w.face ? 15 : 0) + (late ? 0 : Math.round(Math.min(5, s.time / 2)));
  s.score += s.mark;
  if (s.mark > 84) s.stars++;
  s.phase = 'show';
  s.t = 0;
  return [[s.mark > 84 ? 'great' : s.mark > 55 ? 'good' : 'bad', s.mark > 84 ? '就是這個！' : s.mark > 55 ? '還不錯' : '不太像…', 484, 180]];
};
export const press = (s: State, _side: Side, _random: Random, at?: Spot): Cue[] => {
  if (!at) return s.phase === 'sugar' && s.sugar >= 0 ? ((s.phase = 'spin'), [['tap']]) : [];
  if (s.phase === 'sugar') {
    const i = sugars.findIndex((_, n) => inside(sugarAt(n), at));
    if (i >= 0) s.sugar = i;
    else if (s.sugar >= 0 && Math.hypot(at.x - MACHINE.x, at.y - MACHINE.y) < 160) s.phase = 'spin';
    else if (Math.hypot(at.x - MACHINE.x, at.y - MACHINE.y) < 160) return [['bad', '先選糖', MACHINE.x, 200]];
    return [['tap']];
  }
  if (s.phase !== 'deco') return [];
  const i = [0, 1, 2, 3, 4, 5].findIndex((n) => inside(partAt(n), at));
  if (i >= 0) {
    if (i < 3) s.ear = i;
    else s.face = i - 3;
    return [['pop']];
  }
  return inside(DONE, at) ? finish(s) : [];
};
export const release = (s: State): Cue[] => {
  if (s.phase !== 'spin') return [];
  if (s.size < 0.25) {
    s.phase = 'sugar';
    s.size = 0;
    return [['bad', '太小了，再捲一次', MACHINE.x, 150]];
  }
  s.phase = 'deco';
  const off = Math.abs(s.size - s.goal);
  return [[off < 0.05 ? 'great' : 'good', off < 0.05 ? '大小剛好！' : s.size > s.goal ? '有點大' : '有點小', MACHINE.x, 90]];
};
export const step = (s: State, dt: number, random: Random, _input: Input): Cue[] => {
  s.t += dt;
  if (s.phase === 'show') {
    if (s.t < 1.4) return [];
    if (s.guest >= GUESTS) s.over = true;
    else next(s, random);
    return [];
  }
  if (s.phase === 'spin') {
    s.size += dt * (0.3 + s.guest * 0.03);
    if (s.size > 1.15) return release(s);
  }
  if ((s.time -= dt) <= 0) return finish(s, true);
  return [];
};
