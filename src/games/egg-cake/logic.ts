import { inside } from '../../game-kit/pen';
import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 雞蛋糕。按住倒麵糊到線、選內餡、冒煙時翻面，再裝成客人要的那一袋。 */
export const flavors = ['原味', '紅豆', '巧克力', '起司'];
export const shapes = ['小熊', '小魚', '汽車', '星星'];
export const TIME = 100;
export const SIDE = 2.8;
export const GRACE = 4;
export interface Mold { shape: number; fill: number; flavor: number; stage: 0 | 1 | 2 | 3; t: number }
export interface Order { flavor: number; count: number; left: number; max: number }
export interface State extends Basic { hearts: number; time: number; molds: Mold[]; pour: number; flavor: number; orders: (Order | undefined)[]; next: number; bag: number[]; sold: number }
export const moldAt = (i: number) => ({ x: 90 + (i % 4) * 112, y: 236 + Math.floor(i / 2 / 2) * 116 });
export const flavorAt = (i: number) => ({ x: 494, y: 178 + i * 72, w: 130, h: 64 });
const arrive = (s: State, random: Random) => {
  const i = s.orders.findIndex((x) => !x);
  if (i < 0) return;
  const late = 1 - s.time / TIME;
  const count = int(1, 2 + Math.round(late * 2), random);
  const max = 24 + count * 4 - late * 6;
  s.orders[i] = { flavor: int(0, 3, random), count, left: max, max };
  s.next = 9 - late * 3;
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, time: TIME, molds: Array.from({ length: 8 }, (_, i) => ({ shape: i % 4, fill: 0, flavor: 0, stage: 0, t: 0 })), pour: -1, flavor: 0, orders: [undefined, undefined, undefined], next: 0, bag: [0, 0, 0, 0], sold: 0 };
  arrive(s, random);
  return s;
};
const clear = (m: Mold) => Object.assign(m, { fill: 0, stage: 0, t: 0 });
/** 起鍋時：量對了才好吃，太少或太多賣不出去 */
export const good = (m: Mold) => m.fill > 0.62 && m.fill < 1.02;
const tapMold = (s: State, i: number): Cue[] => {
  const m = s.molds[i]!;
  const { x, y } = moldAt(i);
  if (m.stage === 0) {
    m.flavor = s.flavor;
    s.pour = i;
    return [['tap']];
  }
  if (m.t > SIDE + GRACE) {
    clear(m);
    return [['bad', '烤焦了', x, y - 30]];
  }
  if (m.t < SIDE) return [['bad', '還沒熟', x, y - 30]];
  if (m.stage === 1) {
    m.stage = 2;
    m.t = 0;
    return [['tap', '翻面', x, y - 30]];
  }
  const { flavor } = m;
  clear(m);
  s.bag[flavor]!++;
  return [['good', flavors[flavor]!, x, y - 30]];
};
export const press = (s: State, _side: Side, _random: Random, at?: Spot): Cue[] => {
  if (!at) return [];
  const f = flavors.findIndex((_, i) => inside(flavorAt(i), at));
  if (f >= 0) {
    s.flavor = f;
    return [['pop']];
  }
  const i = s.molds.findIndex((_, n) => Math.abs(moldAt(n).x - at.x) < 54 && Math.abs(moldAt(n).y - at.y) < 54);
  return i >= 0 ? tapMold(s, i) : [];
};
export const release = (s: State): Cue[] => {
  if (s.pour < 0) return [];
  const m = s.molds[s.pour]!;
  const { x, y } = moldAt(s.pour);
  s.pour = -1;
  if (good(m)) {
    m.stage = 1;
    m.t = 0;
    return [['good', m.fill > 0.78 && m.fill < 0.94 ? '剛剛好' : '', x, y - 30]];
  }
  const text = m.fill > 1 ? '滿出來了' : '太少了';
  clear(m);
  return [['bad', text, x, y - 30]];
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 4) return [];
  s.flavor = n - 1;
  return [['pop']];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  if ((s.time -= dt) <= 0) {
    s.time = 0;
    s.over = true;
  }
  if (s.pour >= 0) {
    const m = s.molds[s.pour]!;
    m.fill += dt * 1.15;
    if (m.fill > 1.2) cues.push(...release(s));
  }
  for (const m of s.molds) if (m.stage) m.t += dt;
  if ((s.next -= dt) <= 0) arrive(s, random);
  s.orders.forEach((o, i) => {
    if (!o) return;
    const x = 116 + i * 204;
    /* 夠了就自動裝袋交出去 */
    if (s.bag[o.flavor]! >= o.count) {
      s.bag[o.flavor]! -= o.count;
      const pay = o.count * 15 + Math.round((o.left / o.max) * 15);
      s.score += pay;
      s.sold++;
      s.orders[i] = undefined;
      cues.push(['great', `+${pay}`, x, 90]);
    } else if ((o.left -= dt) <= 0) {
      s.orders[i] = undefined;
      hurt(s);
      cues.push(['bad', '不等了！', x, 90]);
    }
  });
  return cues;
};
