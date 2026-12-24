import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 中餐館配醬。每天的搭配表看幾秒就收起來，出菜時要配對醬料。 */
export const dishes = ['水餃', '春捲', '肉圓', '烤鴨', '小籠包', '蘿蔔糕', '炸蝦', '燙青菜'];
export const sauces = [{ name: '醬油', color: '#6b4334' }, { name: '甜辣醬', color: '#ff6b5c' }, { name: '薑絲醋', color: '#e8c56a' }, { name: '蒜泥', color: '#fff4d6' }];
export const buttons = sauces.map((_, i) => ({ x: 36 + i * 144, y: 384, w: 134, h: 78 }));
export interface State extends Basic { hearts: number; day: number; pairs: number[]; menu: number[]; phase: 'learn' | 'serve' | 'rest'; t: number; limit: number; now: number; left: number; peek: number; picked: number }
const open = (s: State, random: Random) => {
  s.day++;
  s.menu = shuffle([0, 1, 2, 3, 4, 5, 6, 7], random).slice(0, Math.min(8, 2 + s.day));
  s.pairs = dishes.map(() => int(0, 3, random));
  Object.assign(s, { phase: 'learn', t: 3 + s.menu.length * 0.9, left: 5 + s.day * 2, picked: -1 });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, hearts: 3, day: 0, now: 0, limit: 4, peek: 2 } as State;
  open(s, random);
  return s;
};
const nextDish = (s: State, random: Random) => {
  let next = s.menu[int(0, s.menu.length - 1, random)]!;
  if (next === s.now) next = s.menu[(s.menu.indexOf(next) + 1) % s.menu.length]!;
  s.now = next;
  s.limit = Math.max(1.9, 4.6 - s.day * 0.4);
  Object.assign(s, { phase: 'serve', t: s.limit, picked: -1 });
};
export const digit = (s: State, n: number, random: Random): Cue[] => {
  if (s.phase === 'learn') {
    nextDish(s, random);
    return [['tap']];
  }
  if (n > 4 || s.phase !== 'serve') return [];
  s.picked = n - 1;
  s.phase = 'rest';
  const ok = s.pairs[s.now] === s.picked;
  const quick = Math.round((s.t / s.limit) * 10);
  s.t = ok ? 0.45 : 1.3;
  s.left--;
  if (!ok) {
    hurt(s);
    return [['bad', `應該配${sauces[s.pairs[s.now]!]!.name}`, 320, 150]];
  }
  s.score += 10 + quick;
  return [['good', `+${10 + quick}`, 320, 150]];
};
export const press = (s: State, _: Side, random: Random, at?: Spot): Cue[] => {
  if (s.phase === 'learn') return digit(s, 0, random);
  const i = at ? buttons.findIndex((b) => at.x > b.x && at.x < b.x + b.w && at.y > b.y - 6) : -1;
  return i < 0 ? [] : digit(s, i + 1, random);
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if ((s.t -= dt) > 0) return [];
  if (s.phase === 'learn') nextDish(s, random);
  else if (s.phase === 'rest') {
    if (s.left > 0) nextDish(s, random);
    else {
      s.score += 30;
      open(s, random);
      return [['great', `第 ${s.day} 天開張`, 320, 60]];
    }
  } else {
    s.phase = 'rest';
    s.t = 1.3;
    s.left--;
    hurt(s);
    return [['bad', '菜涼了', 320, 150]];
  }
  return [];
};
