import type { Basic, Cue, Side, Spot } from '../../game-kit/quick';
import { between, int, shuffle, type Random } from '../../game-kit/random';

/** 出門前找東西。房間亂成一團，時間內把清單上的東西都找出來。 */
export const names = ['鑰匙', '帽子', '雨傘', '襪子', '手機', '錢包', '眼鏡', '口紅', '水壺', '圍巾', '相機', '票'];
export interface Thing { x: number; y: number; kind: number; turn: number; size: number; found: boolean }
export interface State extends Basic { level: number; time: number; things: Thing[]; list: number[]; got: number[]; wait: number; miss: number }
export const ROOM = { x: 20, y: 60, w: 600, h: 300 };
const setup = (s: State, random: Random) => {
  s.level++;
  s.wait = 0;
  s.got = [];
  s.list = shuffle(names.map((_, i) => i), random).slice(0, Math.min(6, 3 + Math.floor(s.level / 2)));
  const others = names.map((_, i) => i).filter((i) => !s.list.includes(i));
  /* 清單上的只出現一次，其他重複的拿來遮眼 */
  const kinds = shuffle([...s.list, ...Array.from({ length: Math.min(52, 14 + s.level * 6) }, () => others[int(0, others.length - 1, random)]!)], random);
  s.things = [];
  for (const kind of kinds) {
    let at = { x: 0, y: 0 };
    let far = -1;
    for (let i = 0; i < 12; i++) {
      const c = { x: between(ROOM.x + 28, ROOM.x + ROOM.w - 28, random), y: between(ROOM.y + 28, ROOM.y + ROOM.h - 28, random) };
      const near = Math.min(999, ...s.things.map((t) => Math.hypot(t.x - c.x, t.y - c.y)));
      if (near > far) [at, far] = [c, near];
    }
    s.things.push({ ...at, kind, turn: between(-0.6, 0.6, random), size: between(0.8, 1.05, random), found: false });
  }
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, level: 0, time: 45, miss: 0 } as State;
  setup(s, random);
  return s;
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  if (!at || s.wait) return [];
  const near = s.things.filter((t) => !t.found && Math.hypot(t.x - at.x, t.y - at.y) < 28).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y));
  /* 疊在一起時，只要手指底下有要找的就算對 */
  const hit = near.find((t) => s.list.includes(t.kind)) ?? near[0];
  if (!hit) return [];
  if (!s.list.includes(hit.kind)) {
    s.time = Math.max(0, s.time - 3);
    s.miss++;
    return [['bad', '不是這個 −3 秒', at.x, at.y - 30]];
  }
  hit.found = true;
  s.got.push(hit.kind);
  s.score += 10;
  if (s.got.length < s.list.length) return [['good', names[hit.kind], at.x, at.y - 30]];
  s.wait = 1.6;
  s.score += 20;
  return [['great', '可以出門了！', 320, 200]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.wait) {
    if ((s.wait -= dt) <= 0) {
      s.time = Math.min(60, s.time + 14 + s.list.length * 2);
      setup(s, random);
    }
    return [];
  }
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  return [];
};
