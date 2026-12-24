import { inside } from '../../game-kit/pen';
import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { type Random } from '../../game-kit/random';

/** 炸雞排。拍扁、裹粉、下鍋炸到金黃，再照客人說的撒粉、決定要不要切。 */
export const steps = ['拍扁', '裹粉', '油炸', '調味'] as const;
export const spices = ['胡椒', '辣粉', '海苔粉', '梅粉'];
export const TIME = 100;
export interface State extends Basic { hearts: number; time: number; phase: 0 | 1 | 2 | 3; flat: number; coat: number[]; fry: number; dip: boolean; spice: number[]; cut: boolean; want: { spice: number[]; cut: boolean }; left: number; max: number; made: number; thump: number; taste: number; show: number }
/** 炸好的範圍，太久會焦 */
export const FRY = { from: 3.4, best: 4.6, to: 6 };
export const MEAT = { x: 220, y: 262, r: 100 };
export const spiceAt = (i: number) => ({ x: 420 + (i % 2) * 104, y: 210 + Math.floor(i / 2) * 78, w: 96, h: 70 });
export const CUT = { x: 420, y: 366, w: 200, h: 44 };
export const SERVE = { x: 420, y: 420, w: 200, h: 48 };
export const crumbs = Array.from({ length: 12 }, (_, i) => ({ x: Math.cos(i * 2.4) * (24 + i * 5.6), y: Math.sin(i * 2.4) * (20 + i * 4.2) }));
const order = (s: State, random: Random) => {
  const spice = [0, 1, 2, 3].filter(() => random() < 0.45);
  s.want = { spice: spice.length ? spice : [Math.floor(random() * 4)], cut: random() < 0.5 };
  s.max = s.left = 25 - Math.min(8, s.made);
  Object.assign(s, { phase: 0, flat: 0, coat: [], fry: 0, dip: false, spice: [], cut: false, show: 0 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, hearts: 3, time: TIME, made: 0, thump: 0, taste: 0 } as unknown as State;
  order(s, random);
  return s;
};
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
export const press = (s: State, side: Side, random: Random, at?: Spot): Cue[] => {
  void random;
  if (s.show > 0) return [];
  const onMeat = !at || Math.hypot(at.x - MEAT.x, at.y - MEAT.y) < 150;
  if (s.phase === 0) {
    if (!onMeat) return [];
    s.flat = Math.min(1, s.flat + 0.17);
    s.thump = 0.12;
    if (s.flat >= 1) s.phase = 1;
    return [[s.flat >= 1 ? 'good' : 'tap', s.flat >= 1 ? '夠扁了，裹粉' : '砰', MEAT.x, 150]];
  }
  if (s.phase === 1) return rub(s, at ?? { x: MEAT.x + side * 40, y: MEAT.y });
  if (s.phase === 2) {
    if (!onMeat) return [];
    s.phase = 3;
    s.taste = s.fry < FRY.from ? 0.2 : s.fry < FRY.to ? 1 - Math.abs(s.fry - FRY.best) * 0.22 : 0.15;
    return [[s.taste > 0.7 ? 'great' : 'bad', s.taste > 0.9 ? '金黃酥脆！' : s.taste > 0.7 ? '炸得不錯' : s.fry < FRY.from ? '還有點生' : '炸太久了', MEAT.x, 130]];
  }
  if (!at) return serve(s);
  const i = spices.findIndex((_, n) => inside(spiceAt(n), at));
  if (i >= 0) {
    s.spice = s.spice.includes(i) ? s.spice.filter((x) => x !== i) : [...s.spice, i];
    return [['pop']];
  }
  if (inside(CUT, at)) {
    s.cut = !s.cut;
    return [['tap']];
  }
  return inside(SERVE, at) ? serve(s) : [];
};
/** 裹粉：在肉上抹過去，抹到的地方就沾上粉 */
export const rub = (s: State, at: Spot): Cue[] => {
  if (s.phase !== 1) return [];
  const before = s.coat.length;
  crumbs.forEach((q, i) => !s.coat.includes(i) && Math.hypot(at.x - MEAT.x - q.x, at.y - MEAT.y - q.y) < 34 && s.coat.push(i));
  if (s.coat.length < crumbs.length) return s.coat.length > before ? [['tap']] : [];
  s.phase = 2;
  s.fry = 0;
  return [['splash', '下鍋！', MEAT.x, 130]];
};
const serve = (s: State): Cue[] => {
  if (s.phase !== 3) return [];
  const right = same(s.spice, s.want.spice) && s.cut === s.want.cut;
  s.show = 0.9;
  if (!right || s.taste < 0.5) {
    hurt(s);
    return [['bad', right ? '這塊不能賣…' : '跟他說的不一樣', 510, 120]];
  }
  const pay = 40 + Math.round(s.taste * 30) + Math.round((s.left / s.max) * 20);
  s.score += pay;
  s.made++;
  return [['great', `+${pay}`, 510, 120]];
};
export const step = (s: State, dt: number, random: Random, input: { x: number; y: number; hold: boolean }): Cue[] => {
  s.thump = Math.max(0, s.thump - dt);
  if ((s.time -= dt) <= 0) {
    s.time = 0;
    s.over = true;
    return [];
  }
  if (s.show > 0) {
    if ((s.show -= dt) <= 0) order(s, random);
    return [];
  }
  if (s.phase === 2) s.fry += dt;
  if ((s.left -= dt) <= 0) {
    hurt(s);
    s.show = 0.7;
    return [['bad', '客人先走了', 510, 120]];
  }
  return s.phase === 1 && input.hold ? rub(s, input) : [];
};
