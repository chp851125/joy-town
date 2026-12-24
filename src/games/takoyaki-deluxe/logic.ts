import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { inside } from '../../game-kit/pen';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 全配章魚燒。烤好的先裝盒，照單子加料，一盒一盒交給客人。 */
export const SIDE = 2.6;
export const GRACE = 4.5;
export const toppings = ['醬汁', '美乃滋', '海苔', '柴魚', '煉乳'];
export interface Hole { stage: 'empty' | 'batter' | 'first' | 'second' | 'burnt'; t: number }
export interface Order { id: number; count: number; need: number[]; left: number; max: number }
export interface State extends Basic { hearts: number; time: number; holes: Hole[]; orders: (Order | undefined)[]; box: number; nice: number; tops: number[]; next: number; made: number; served: number }
export const holeAt = (i: number) => ({ x: 70 + (i % 3) * 106, y: 224 + Math.floor(i / 3) * 98 });
export const topAt = (i: number) => ({ x: 350 + (i % 3) * 94, y: 285 + Math.floor(i / 3) * 62, w: 86, h: 54 });
/** 第六格是整盒重裝 */
export const REDO = topAt(5);
export const SERVE = { x: 350, y: 411, w: 274, h: 58 };
export const BOX = 6;

const arrive = (s: State, random: Random) => {
  const free = s.orders.findIndex((x) => !x);
  if (free < 0) return;
  const late = 1 - s.time / 100;
  const count = int(2, 3 + Math.round(late * 2), random);
  const max = 26 + count * 3 - late * 6;
  s.orders[free] = { id: s.made++, count, need: shuffle([0, 1, 2, 3, 4], random).slice(0, int(1, 2 + Math.round(late * 1.4), random)).sort(), left: max, max };
  s.next = 10 - late * 3;
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, time: 100, holes: Array.from({ length: 9 }, () => ({ stage: 'empty', t: 0 })), orders: [undefined, undefined, undefined], box: 0, nice: 0, tops: [], next: 0, made: 0, served: 0 };
  arrive(s, random);
  return s;
};
export const isReady = (h: Hole) => (h.stage === 'first' || h.stage === 'second') && h.t >= SIDE;
const cook = (s: State, i: number): Cue[] => {
  const h = s.holes[i]!;
  const { x, y } = holeAt(i);
  const to = (stage: Hole['stage']) => Object.assign(h, { stage, t: 0 });
  if (h.stage === 'empty') to('batter');
  else if (h.stage === 'batter') to('first');
  else if (h.stage === 'burnt') to('empty');
  else if (!isReady(h)) return [['bad', '還沒熟', x, y - 30]];
  else if (h.stage === 'first') to('second');
  else {
    if (s.box >= BOX) return [['bad', '盒子滿了', x, y - 30]];
    const nice = h.t < SIDE + 2;
    s.box++;
    s.nice += Number(nice);
    to('empty');
    return [['good', nice ? '剛剛好' : '', x, y - 30]];
  }
  return [['tap']];
};
export const fits = (s: State, o: Order) => o.count === s.box && o.need.length === s.tops.length && o.need.every((x) => s.tops.includes(x));
const redo = (s: State) => Object.assign(s, { box: 0, nice: 0, tops: [] });
const serve = (s: State): Cue[] => {
  if (!s.box) return [['bad', '盒子還是空的', 487, 250]];
  const at = s.orders.findIndex((o) => o && fits(s, o));
  if (at < 0) return [['bad', '跟單子不一樣', 487, 250]];
  const o = s.orders[at]!;
  const pay = o.count * 10 + o.need.length * 5 + s.nice * 3 + Math.round((o.left / o.max) * 15);
  s.score += pay;
  s.served++;
  s.orders[at] = undefined;
  redo(s);
  return [['great', `+${pay}`, 113 + at * 207, 110]];
};
export const press = (s: State, _side: Side, _random: Random, at?: Spot): Cue[] => {
  if (!at) return serve(s);
  const hole = s.holes.findIndex((_, i) => Math.hypot(at.x - holeAt(i).x, at.y - holeAt(i).y) < 49);
  if (hole >= 0) return cook(s, hole);
  if (inside(SERVE, at)) return serve(s);
  if (inside(REDO, at)) {
    redo(s);
    return [['pop']];
  }
  const top = toppings.findIndex((_, i) => inside(topAt(i), at));
  if (top < 0) return [];
  if (!s.box) return [['bad', '先裝章魚燒', 487, 250]];
  s.tops = s.tops.includes(top) ? s.tops.filter((x) => x !== top) : [...s.tops, top];
  return [['tap']];
};
export const digit = (s: State, n: number): Cue[] => cook(s, n - 1);
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  if ((s.time -= dt) <= 0) {
    s.time = 0;
    s.over = true;
  }
  s.holes.forEach((h, i) => {
    if (h.stage !== 'first' && h.stage !== 'second') return;
    if ((h.t += dt) < SIDE + GRACE) return;
    Object.assign(h, { stage: 'burnt', t: 0 });
    cues.push(['bad', '焦了', holeAt(i).x, holeAt(i).y - 30]);
  });
  if ((s.next -= dt) <= 0) arrive(s, random);
  s.orders.forEach((o, i) => {
    if (!o || (o.left -= dt) > 0) return;
    s.orders[i] = undefined;
    hurt(s);
    cues.push(['bad', '不等了！', 113 + i * 207, 110]);
  });
  return cues;
};
