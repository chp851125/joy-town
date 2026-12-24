import { inside } from '../../game-kit/pen';
import { type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 自助餐夾菜。用眼睛估重量，夾得越接近預算越好，超過就要自己貼錢。 */
export const dishes = [
  { name: '滷雞腿', kind: 0, grams: 170, price: 26 }, { name: '炸魚排', kind: 0, grams: 120, price: 25 }, { name: '滷豆腐', kind: 0, grams: 110, price: 16 }, { name: '荷包蛋', kind: 0, grams: 50, price: 20 },
  { name: '炒高麗菜', kind: 1, grams: 80, price: 16 }, { name: '燙青菜', kind: 1, grams: 75, price: 15 }, { name: '紅蘿蔔炒蛋', kind: 1, grams: 90, price: 18 }, { name: '涼拌黃瓜', kind: 1, grams: 60, price: 18 },
  { name: '花椰菜', kind: 1, grams: 70, price: 19 }, { name: '炒玉米', kind: 1, grams: 85, price: 17 }, { name: '茄子', kind: 1, grams: 80, price: 18 }, { name: '海帶', kind: 1, grams: 65, price: 14 },
];
export const RICE = 10;
export const ROUNDS = 5;
export interface Bit { dish: number; x: number; y: number }
export interface State extends Basic { round: number; budget: number; menu: number[]; plate: Bit[]; time: number; phase: 'pick' | 'pay'; t: number; bill: number; points: number; ate: number }
export const dishAt = (i: number) => ({ x: 14 + (i % 4) * 154, y: 60 + Math.floor(i / 4) * 86, w: 150, h: 80 });
export const PAY = { x: 452, y: 408, w: 172, h: 58 };
export const PLATE = { x: 230, y: 376 };
/** 一百公克的價錢 × 重量，四捨五入 */
export const cost = (dish: number) => (dishes[dish]!.price * dishes[dish]!.grams) / 100;
export const total = (s: State) => (s.plate.length ? RICE : 0) + Math.round(s.plate.reduce((a, b) => a + cost(b.dish), 0));
const open = (s: State, random: Random) => {
  s.round++;
  s.budget = int(14, 24, random) * 5;
  s.menu = [...shuffle([0, 1, 2, 3], random).slice(0, 3), ...shuffle([4, 5, 6, 7, 8, 9, 10, 11], random).slice(0, 5)];
  Object.assign(s, { plate: [], time: 34 - s.round * 2, phase: 'pick', t: 0, bill: 0, points: 0 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, round: 0, ate: 0 } as unknown as State;
  open(s, random);
  return s;
};
const pay = (s: State): Cue[] => {
  s.phase = 'pay';
  s.t = 0;
  s.bill = total(s);
  const off = s.budget - s.bill;
  const main = s.plate.some((b) => dishes[b.dish]!.kind === 0);
  const greens = new Set(s.plate.filter((b) => dishes[b.dish]!.kind === 1).map((b) => b.dish)).size;
  s.points = off < 0 ? Math.max(0, 20 + off) : Math.max(10, 70 - off * 2) + (main ? 10 : 0) + Math.min(2, greens) * 10;
  if (!s.plate.length) s.points = 0;
  s.score += s.points;
  if (off >= 0 && off <= 5) s.ate++;
  return [[off < 0 || !s.plate.length ? 'bad' : off <= 5 ? 'great' : 'good', off < 0 ? `超過 ${-off} 元` : off === 0 ? '一毛不差！' : `還剩 ${off} 元`, 540, 330]];
};
export const press = (s: State, _side: Side, random: Random, at?: Spot): Cue[] => {
  if (s.phase === 'pay') return [];
  if (!at) return s.plate.length ? pay(s) : [];
  if (inside(PAY, at)) return s.plate.length ? pay(s) : [['bad', '先夾菜', 538, 390]];
  const i = s.menu.findIndex((_, n) => inside(dishAt(n), at));
  if (i >= 0) return add(s, i, random);
  /* 點盤子上的菜可以放回去 */
  const on = s.plate.findLastIndex((b) => Math.hypot(at.x - PLATE.x - b.x, at.y - PLATE.y - b.y) < 34);
  if (on < 0) return [];
  s.plate.splice(on, 1);
  return [['pop']];
};
const add = (s: State, i: number, random: Random): Cue[] => {
  if (s.plate.length >= 10) return [['bad', '盤子滿了', PLATE.x, PLATE.y - 40]];
  const n = s.plate.length;
  s.plate.push({ dish: s.menu[i]!, x: Math.cos(n * 2.4) * (n ? 46 + n * 8 : 0) * 1.25, y: Math.sin(n * 2.4) * (n ? 30 + n * 3 : 0) + (random() - 0.5) * 6 });
  return [['tap']];
};
export const digit = (s: State, n: number, random: Random): Cue[] => (s.phase === 'pick' && n <= 8 ? add(s, n - 1, random) : []);
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.phase === 'pay') {
    if ((s.t += dt) < 2.8) return [];
    if (s.round >= ROUNDS) s.over = true;
    else open(s, random);
    return [];
  }
  return (s.time -= dt) <= 0 ? pay(s) : [];
};
