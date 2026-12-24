import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { shuffle, type Random } from '../../game-kit/random';

/** 貨架整理：把同樣的三個放在同一格就賣掉，前排清空後排會補上來。 */
export const [COLS, ROWS, SW, SH, LEFT, TOP] = [3, 4, 152, 110, 12, 20];
export interface Shelf { front: number[]; back: number[][]; pop: number }
export interface State { score: number; over: boolean; level: number; shelves: Shelf[]; grab: { shelf: number; slot: number } | undefined; time: number; tools: [number, number]; streak: number; since: number; rest: number; won: boolean; sold: number }
export const LEVELS = [{ kinds: 6, sets: 10, time: 120 }, { kinds: 9, sets: 16, time: 200 }, { kinds: 12, sets: 22, time: 280 }, { kinds: 15, sets: 28, time: 350 }];
export const remain = (s: State) => s.shelves.reduce((sum, x) => sum + [...x.front, ...x.back.flat()].filter((i) => i >= 0).length, 0);
export const place = (list: number[], random: Random): Shelf[] => {
  const shelves: Shelf[] = Array.from({ length: COLS * ROWS }, () => ({ front: [-1, -1, -1], back: [], pop: 0 }));
  /* 前排留五個空位可以周轉 */
  const slots = shuffle(shelves.flatMap((_, i) => [0, 1, 2].map((k) => [i, k] as const)), random);
  const front = Math.min(list.length, slots.length - 5);
  list.slice(0, front).forEach((kind, n) => (shelves[slots[n]![0]]!.front[slots[n]![1]] = kind));
  const rest = list.slice(front);
  for (let at = 0; rest.length; at = (at + 1) % shelves.length) shelves[at]!.back.push([...rest.splice(0, 3), -1, -1].slice(0, 3));
  /* 一開始就湊成三個的話，跟隔壁換一個 */
  shelves.forEach((x, i) => {
    if (x.front[0]! < 0 || !x.front.every((k) => k === x.front[0])) return;
    const other = shelves.find((o, j) => j !== i && o.front.some((k) => k >= 0 && k !== x.front[0]))!;
    const slot = other.front.findIndex((k) => k >= 0 && k !== x.front[0]);
    [x.front[0], other.front[slot]] = [other.front[slot]!, x.front[0]!];
  });
  return shelves;
};
const deal = (level: number, random: Random) => {
  const { kinds, sets, time } = LEVELS[level]!;
  const list = shuffle(Array.from({ length: sets * 3 }, (_, i) => Math.floor(i / 3) % kinds), random);
  return { level, shelves: place(list, random), grab: undefined, time, rest: 0, won: false, streak: 0, since: 9 };
};
export const center = (shelf: number, slot: number) => ({ x: LEFT + (shelf % COLS) * SW + 28 + slot * 48, y: TOP + Math.floor(shelf / COLS) * (SH + 4) + 62 });
const find = (at: Spot) => {
  const [x, y] = [Math.floor((at.x - LEFT) / SW), Math.floor((at.y - TOP) / (SH + 4))];
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return undefined;
  return { shelf: y * COLS + x, slot: Math.max(0, Math.min(2, Math.floor((at.x - LEFT - x * SW - 4) / 48))) };
};
/** 前排空了就換後排 */
const refill = (x: Shelf) => {
  while (x.back.length && x.front.every((k) => k < 0)) x.front = x.back.shift()!;
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, tools: [2, 2], sold: 0, ...deal(0, random) }),
  down(s, at) {
    const f = find(at);
    if (s.rest > 0 || !f) return [];
    const x = s.shelves[f.shelf]!;
    if (x.front[f.slot]! < 0) f.slot = [0, 1, 2].filter((k) => x.front[k]! >= 0).sort((a, b) => Math.abs(a - f.slot) - Math.abs(b - f.slot))[0] ?? -1;
    if (f.slot < 0 || x.pop > 0) return [];
    s.grab = f;
    return [['tap']];
  },
  up(s, at) {
    const from = s.grab;
    s.grab = undefined;
    const to = find(at);
    if (!from || !to || to.shelf === from.shelf) return [];
    const [a, b] = [s.shelves[from.shelf]!, s.shelves[to.shelf]!];
    if (b.pop > 0) return [];
    const slot = b.front[to.slot]! < 0 ? to.slot : b.front.findIndex((k) => k < 0);
    if (slot < 0) return [['bad', '這格滿了', at.x, at.y - 20]];
    b.front[slot] = a.front[from.slot]!;
    a.front[from.slot] = -1;
    refill(a);
    if (!b.front.every((k) => k === b.front[0])) return [['pop']];
    b.pop = 0.35;
    s.streak = s.since < 5 ? s.streak + 1 : 1;
    s.since = 0;
    s.sold++;
    s.score += 10 + s.streak * 5;
    const c = center(to.shelf, 1);
    return [[s.streak > 2 ? 'great' : 'good', s.streak > 1 ? `連賣 ${s.streak}` : '賣掉了', c.x, c.y - 30]];
  },
  choose(s, tool, random) {
    if (s.rest > 0 || !s.tools[tool as 0]) return [];
    s.tools[tool as 0]--;
    if (tool === 1) {
      s.time += 30;
      return [['good', '多 30 秒']];
    }
    const list = shuffle(s.shelves.flatMap((x) => [...(x.pop > 0 ? [] : x.front), ...x.back.flat()]).filter((k) => k >= 0), random);
    /* 相同的排近一點，洗完一定比原本好拿 */
    s.shelves = place(list, random);
    return [['pop', '重新上架']];
  },
  step(s, dt, random) {
    s.since += dt;
    const cues: Cue[] = [];
    for (const x of s.shelves) if (x.pop > 0 && (x.pop -= dt) <= 0) {
      x.front = [-1, -1, -1];
      refill(x);
    }
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return cues;
      if (!s.won || s.level + 1 >= LEVELS.length) s.over = true;
      else Object.assign(s, deal(s.level + 1, random));
      return cues;
    }
    if (!remain(s)) {
      Object.assign(s, { won: true, rest: 1.8 });
      s.score += 50 + Math.round(s.time);
      return [...cues, ['great', '全部賣完！']];
    }
    if ((s.time -= dt) > 0) return cues;
    s.time = 0;
    s.rest = 1.2;
    return [...cues, ['over', '打烊時間到']];
  },
};
