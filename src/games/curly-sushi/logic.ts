import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, pick, type Random } from '../../game-kit/random';

/** 迴轉壽司。看三位客人想吃什麼，從轉過去的盤子裡點給他們。 */
export const menu = ['鮭魚', '玉子燒', '鮪魚', '蝦子', '海苔捲', '鮭魚卵'];
export const ROUND = 90;
export const BELT = 330;
export interface Plate { x: number; kind: number; id: number }
export interface Guest { who: number; want: number[]; patience: number; full: number }
export interface State extends Basic { hearts: number; time: number; plates: Plate[]; guests: (Guest | null)[]; speed: number; ids: number; next: number; served: number }
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, time: ROUND, plates: [], guests: [null, null, null], speed: 95, ids: 0, next: 0.2, served: 0 };
  for (let x = 60; x < 740; x += 105) s.plates.push({ x, kind: int(0, 5, random), id: s.ids++ });
  return s;
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const plate = at && s.plates.find((q) => Math.abs(q.x - at.x) < 46 && Math.abs(BELT - at.y) < 48);
  if (!plate) return [];
  /* 同樣的先給等最久的 */
  const guest = s.guests.filter((g): g is Guest => !!g && g.want.includes(plate.kind)).sort((a, b) => a.patience / a.full - b.patience / b.full)[0];
  if (!guest) {
    hurt(s);
    return [['bad', '沒有人點這個', plate.x, BELT - 50]];
  }
  s.plates = s.plates.filter((q) => q !== plate);
  guest.want.splice(guest.want.indexOf(plate.kind), 1);
  guest.patience = Math.min(guest.full, guest.patience + 3);
  s.score += 10;
  if (guest.want.length) return [['good', '+10', plate.x, BELT - 50]];
  const tip = Math.round((guest.patience / guest.full) * 20);
  s.score += tip;
  s.served++;
  s.guests[s.guests.indexOf(guest)] = null;
  s.next = Math.min(s.next, 0.8);
  return [['great', `吃飽了 +${10 + tip}`, plate.x, BELT - 50]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  s.speed = 95 + (ROUND - s.time) * 1.1;
  for (const q of s.plates) q.x += s.speed * dt;
  s.plates = s.plates.filter((q) => q.x < 700);
  const first = Math.min(...s.plates.map((q) => q.x), 700);
  if (first > 45) {
    /* 有一半機率轉出有人要的，才不會一直等 */
    const wanted = s.guests.flatMap((g) => g?.want ?? []);
    s.plates.push({ x: first - 105, kind: wanted.length && random() < 0.5 ? pick(wanted, random) : int(0, 5, random), id: s.ids++ });
  }
  s.guests.forEach((g, i) => {
    if (!g || (g.patience -= dt) > 0) return;
    s.guests[i] = null;
    hurt(s);
    cues.push(['bad', '不等了', 110 + i * 210, 160]);
  });
  if ((s.next -= dt) <= 0) {
    const seat = s.guests.indexOf(null);
    s.next = 2.4;
    if (seat >= 0) {
      const count = int(1, s.time > 65 ? 2 : 3, random);
      const full = 13 + count * 4 - (ROUND - s.time) / 18;
      s.guests[seat] = { who: int(0, 4, random), want: Array.from({ length: count }, () => int(0, 5, random)), patience: full, full };
    }
  }
  return cues;
};
