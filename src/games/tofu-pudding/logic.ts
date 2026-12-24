import { inside } from '../../game-kit/pen';
import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 豆花攤。熟客第一次會說要什麼，之後只說「老樣子」，要記住每個人的口味。 */
export const tops = ['花生', '紅豆', '粉圓', '芋圓', '綠豆', '仙草'];
export const FACES = 6;
export interface Guest { who: number; say: boolean; left: number; max: number }
export interface State extends Basic { hearts: number; taste: number[][]; met: number; seen: number[]; guest: Guest | undefined; bowl: number[]; served: number; wait: number; last: number; reveal: number }
export const topAt = (i: number) => ({ x: 24 + (i % 3) * 112, y: 304 + Math.floor(i / 3) * 84, w: 104, h: 76 });
export const SERVE = { x: 372, y: 416, w: 244, h: 52 };
export const CLEAR = { x: 372, y: 356, w: 244, h: 50 };
const call = (s: State, random: Random) => {
  /* 認識的人越多越難，新客人慢慢加進來 */
  const fresh = s.met < FACES && (s.met === 0 || (s.served % 3 === 2 && s.seen.length >= s.met));
  let who = s.met;
  if (fresh) s.met++;
  else {
    const rest = Array.from({ length: s.met }, (_, i) => i).filter((i) => i !== s.last || s.met === 1);
    who = rest[int(0, rest.length - 1, random)]!;
  }
  const max = Math.max(7, 14 - s.served * 0.25);
  s.guest = { who, say: !s.seen.includes(who), left: max, max };
  s.bowl = [];
  s.last = who;
};
export const create = (random: Random): State => {
  const all = new Set<string>();
  const taste: number[][] = [];
  while (taste.length < FACES) {
    const mix = shuffle([0, 1, 2, 3, 4, 5], random).slice(0, taste.length < 2 ? 2 : int(2, 3, random)).sort();
    if (all.has(mix.join())) continue;
    all.add(mix.join());
    taste.push(mix);
  }
  const s: State = { score: 0, over: false, hearts: 3, taste, met: 0, seen: [], guest: undefined, bowl: [], served: 0, wait: 0, last: -1, reveal: -1 };
  call(s, random);
  return s;
};
const serve = (s: State): Cue[] => {
  const g = s.guest;
  if (!g || !s.bowl.length) return [['bad', '碗還是空的', 494, 260]];
  const want = s.taste[g.who]!;
  const ok = want.length === s.bowl.length && want.every((x) => s.bowl.includes(x));
  s.wait = ok ? 0.8 : 2;
  s.reveal = ok ? -1 : g.who;
  if (!s.seen.includes(g.who)) s.seen.push(g.who);
  s.guest = undefined;
  if (!ok) {
    hurt(s);
    return [['bad', '不是這個味道', 200, 60]];
  }
  s.served++;
  const pay = (g.say ? 10 : 20) + Math.round((g.left / g.max) * 10);
  s.score += pay;
  return [['great', `+${pay}`, 200, 60]];
};
export const press = (s: State, _side: Side, _random: Random, at?: Spot): Cue[] => {
  if (!s.guest) return [];
  if (!at) return serve(s);
  const i = tops.findIndex((_, n) => inside(topAt(n), at));
  if (i >= 0) return add(s, i);
  if (inside(CLEAR, at)) {
    s.bowl = [];
    return [['pop']];
  }
  return inside(SERVE, at) ? serve(s) : [];
};
const add = (s: State, i: number): Cue[] => {
  s.bowl = s.bowl.includes(i) ? s.bowl.filter((x) => x !== i) : [...s.bowl, i];
  return [['tap']];
};
export const digit = (s: State, n: number): Cue[] => (s.guest && n <= tops.length ? add(s, n - 1) : []);
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (!s.guest) {
    if ((s.wait -= dt) <= 0) {
      s.reveal = -1;
      call(s, random);
    }
    return [];
  }
  if ((s.guest.left -= dt) > 0) return [];
  if (!s.seen.includes(s.guest.who)) s.seen.push(s.guest.who);
  s.reveal = s.guest.who;
  s.guest = undefined;
  s.wait = 2;
  hurt(s);
  return [['bad', '等太久了', 200, 60]];
};
