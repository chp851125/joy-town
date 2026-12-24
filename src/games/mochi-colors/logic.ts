import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 麻糬配色。左右兩個洞跳出不同口味，選出混在一起的顏色。 */
export const parents = [{ name: '草莓', color: '#ff6b7d' }, { name: '檸檬', color: '#ffdb4d' }, { name: '藍莓', color: '#5b8df0' }, { name: '牛奶', color: '#fffdf8' }];
export const kids = [
  { mix: [0, 1], color: '#ff9f45' }, { mix: [0, 2], color: '#a06fd6' }, { mix: [1, 2], color: '#6cc46a' },
  { mix: [0, 3], color: '#ffb8c4' }, { mix: [2, 3], color: '#a9cbfa' }, { mix: [1, 3], color: '#fff0a8' },
];
export const spots = kids.map((_, i) => ({ x: 95 + i * 90, y: 400 }));
export interface State extends Basic { hearts: number; pair: number[]; answer: number; order: number[]; t: number; limit: number; rest: number; picked: number; streak: number }
const deal = (s: State, random: Random) => {
  let next = int(0, 5, random);
  if (next === s.answer) next = (next + 1) % 6;
  s.answer = next;
  s.pair = shuffle(kids[next]!.mix, random);
  s.limit = Math.max(1.3, 4.6 - s.streak * 0.11);
  Object.assign(s, { t: 0, rest: 0, picked: -1 });
  /* 後面會換位置，不能只記位置 */
  if (s.streak >= 10 && s.streak % 5 === 0) s.order = shuffle(s.order, random);
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, pair: [0, 1], answer: -1, order: [0, 1, 2, 3, 4, 5], t: 0, limit: 4, rest: 0, picked: -1, streak: 0 };
  deal(s, random);
  return s;
};
export const digit = (s: State, n: number): Cue[] => {
  if (s.rest || n > 6) return [];
  s.picked = s.order[n - 1]!;
  s.rest = 0.55;
  const at = spots[n - 1]!;
  if (s.picked === s.answer) {
    s.score += 10 + Math.round((1 - s.t / s.limit) * 10);
    s.streak++;
    return [['good', '配對成功', at.x, at.y - 60]];
  }
  hurt(s);
  return [['bad', '不像', at.x, at.y - 60]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = at ? spots.findIndex((q) => Math.abs(q.x - at.x) < 45 && Math.abs(q.y - at.y) < 60) : -1;
  return i < 0 ? [] : digit(s, i + 1);
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.rest) {
    if ((s.rest -= dt) <= 0) deal(s, random);
    return [];
  }
  if ((s.t += dt) < s.limit) return [];
  s.rest = 0.55;
  hurt(s);
  return [['bad', '等太久了', 320, 200]];
};
