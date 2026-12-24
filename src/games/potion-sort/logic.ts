import { shuffle, type Random } from '../../game-kit/random';

/** 藥水分類。一次倒最上面同色的那一段，倒到每瓶都只剩一種顏色。 */
export const FULL = 4;
export const levels = [3, 4, 5, 6, 7, 8, 9, 10];
export type Tubes = number[][];
export interface State { level: number; tubes: Tubes; start: Tubes; past: Tubes[]; moves: number; extra: boolean; score: number }
export const top = (t: number[]) => {
  let n = 1;
  while (n < t.length && t[t.length - 1 - n] === t.at(-1)) n++;
  return t.length ? n : 0;
};
/** 倒得過去幾格，0 是不能倒 */
export const room = (tubes: Tubes, from: number, to: number) => {
  const [a, b] = [tubes[from]!, tubes[to]!];
  if (from === to || !a.length || b.length === FULL || (b.length && b.at(-1) !== a.at(-1))) return 0;
  return Math.min(top(a), FULL - b.length);
};
export const isFull = (t: number[]) => t.length === FULL && top(t) === FULL;
export const isDone = (tubes: Tubes) => tubes.every((t) => !t.length || isFull(t));
const pour = (tubes: Tubes, from: number, to: number) => {
  const n = room(tubes, from, to);
  return tubes.map((t, i) => (i === from ? t.slice(0, t.length - n) : i === to ? [...t, ...tubes[from]!.slice(tubes[from]!.length - n)] : t));
};
/** 有用的倒法：不把整瓶同色的搬去空瓶 */
export const useful = (tubes: Tubes) => {
  const list: [number, number][] = [];
  const empty = tubes.findIndex((t) => !t.length);
  tubes.forEach((a, from) => {
    if (!a.length || isFull(a)) return;
    tubes.forEach((b, to) => {
      if (!room(tubes, from, to) || (!b.length && (to !== empty || top(a) === a.length))) return;
      list.push([from, to]);
    });
  });
  /* 倒進有顏色的瓶子優先 */
  return list.sort((x, y) => Number(!tubes[x[1]]!.length) - Number(!tubes[y[1]]!.length));
};
/** 找一種解法；試太多次就當作解不開 */
export const solve = (tubes: Tubes, limit = 6000) => {
  const seen = new Set<string>();
  const path: [number, number][] = [];
  const go = (now: Tubes): boolean => {
    if (isDone(now)) return true;
    const key = now.map(String).sort().join('|');
    if (seen.has(key) || seen.size > limit) return false;
    seen.add(key);
    for (const m of useful(now)) {
      path.push(m);
      if (go(pour(now, ...m))) return true;
      path.pop();
    }
    return false;
  };
  return go(tubes) ? path : undefined;
};
export const deal = (level: number, random: Random): Tubes => {
  const colors = levels[level]!;
  for (;;) {
    const all = shuffle(Array.from({ length: colors * FULL }, (_, i) => i % colors), random);
    const tubes = [...Array.from({ length: colors }, (_, i) => all.slice(i * FULL, (i + 1) * FULL)), [], []];
    if (!tubes.some(isFull) && solve(tubes)) return tubes;
  }
};
export const open = (level: number, score: number, random: Random): State => {
  const tubes = deal(level, random);
  return { level, tubes, start: tubes, past: [], moves: 0, extra: false, score };
};
export const move = (s: State, from: number, to: number) => {
  if (!room(s.tubes, from, to)) return false;
  s.past.push(s.tubes);
  s.tubes = pour(s.tubes, from, to);
  s.moves++;
  return true;
};
export const undo = (s: State) => {
  const back = s.past.pop();
  if (back) s.tubes = back;
  return Boolean(back);
};
export const restart = (s: State) => {
  s.past = [];
  s.tubes = s.extra ? [...s.start, []] : s.start;
};
/** 每關可以多借一個空瓶，分數少一點 */
export const addTube = (s: State) => {
  if (s.extra) return false;
  s.extra = true;
  s.tubes = [...s.tubes, []];
  s.past = [];
  return true;
};
export const isStuck = (s: State) => !isDone(s.tubes) && !useful(s.tubes).length;
export const finish = (s: State) => {
  const gain = 50 + levels[s.level]! * 10 - (s.extra ? 30 : 0);
  s.score += gain;
  return gain;
};
