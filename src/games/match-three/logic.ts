import { int, type Random } from '../../game-kit/random';

/** 三消。四個連在一起變炸彈，五個變彩虹。 */
export const N = 8;
export const KINDS = 6;
export const ROUND = 90;
export interface Gem { kind: number; power: '' | 'bomb' | 'rainbow'; /** 還要往下掉幾格，畫面用 */ drop: number }
/** 過關模式：在步數內收集到指定的水果，還要把冰敲掉 */
export interface Goal { level: number; moves: number; want: number[]; ice: number[] }
export interface Level { moves: number; want: [kind: number, count: number][]; ice: number }
export const levels: Level[] = [
  { moves: 16, want: [[0, 12]], ice: 0 }, { moves: 22, want: [[1, 14], [2, 14]], ice: 0 }, { moves: 21, want: [[3, 16]], ice: 6 },
  { moves: 20, want: [[4, 18], [5, 18]], ice: 0 }, { moves: 22, want: [[0, 16]], ice: 12 }, { moves: 22, want: [[1, 16], [3, 16], [5, 16]], ice: 0 },
  { moves: 32, want: [[2, 22]], ice: 16 }, { moves: 25, want: [[0, 20], [4, 20]], ice: 14 }, { moves: 26, want: [[1, 18], [2, 18], [3, 18]], ice: 12 },
  { moves: 28, want: [[5, 26]], ice: 24 }, { moves: 28, want: [[0, 22], [3, 22]], ice: 22 }, { moves: 32, want: [[1, 20], [2, 20], [4, 20]], ice: 24 },
];
export interface State { gems: (Gem | null)[]; time: number; score: number; chain: number; best: number; /** 過關模式才有 */ goal?: Goal }
const gem = (random: Random, drop = 0): Gem => ({ kind: int(0, KINDS - 1, random), power: '', drop });
export const create = (random: Random): State => {
  const s: State = { gems: [], time: ROUND, score: 0, chain: 0, best: 0 };
  do s.gems = Array.from({ length: N * N }, () => gem(random));
  while (runs(s).length || !moves(s).length);
  return s;
};
export const openLevel = (level: number, score: number, random: Random): State => {
  const s = create(random);
  const { moves: count, want, ice } = levels[level]!;
  /* 冰從下面往上鋪，左右對稱 */
  const order = Array.from({ length: N * N }, (_, i) => i).sort((a, b) => Math.floor(b / N) - Math.floor(a / N) || Math.abs((a % N) - 3.5) - Math.abs((b % N) - 3.5));
  const list = order.filter((i) => Math.floor(i / N) > 2).slice(0, ice);
  s.score = score;
  s.goal = { level, moves: count, want: Array.from({ length: KINDS }, (_, k) => want.find(([kind]) => kind === k)?.[1] ?? 0), ice: Array.from({ length: N * N }, (_, i) => Number(list.includes(i))) };
  return s;
};
export const isWon = (s: State) => Boolean(s.goal && s.goal.want.every((x) => x <= 0) && !s.goal.ice.some(Boolean));
export const isLost = (s: State) => Boolean(s.goal && s.goal.moves <= 0 && !isWon(s));
export const runs = (s: State) => {
  const out: number[][] = [];
  for (const [step, line] of [[1, N], [N, 1]] as const)
    for (let row = 0; row < N; row++) {
      let run: number[] = [];
      for (let i = 0; i <= N; i++) {
        const at = row * line + i * step;
        const g = i < N ? s.gems[at] : undefined;
        if (g && g.power !== 'rainbow' && run.length && s.gems[run[0]!]!.kind === g.kind) run.push(at);
        else {
          if (run.length >= 3) out.push(run);
          run = g && g.power !== 'rainbow' ? [at] : [];
        }
      }
    }
  return out;
};
export const near = (a: number, b: number) => (Math.abs(a - b) === N || (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N)));
const swap = (s: State, a: number, b: number) => ([s.gems[a], s.gems[b]] = [s.gems[b]!, s.gems[a]!]);
const blast = (s: State, cells: Set<number>) => {
  for (const at of cells) {
    if (s.gems[at]?.power !== 'bomb') continue;
    const [x, y] = [at % N, Math.floor(at / N)];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N) cells.add((y + dy) * N + x + dx);
  }
};
const remove = (s: State, cells: Set<number>, keep = new Map<number, Gem>()) => {
  blast(s, cells);
  s.chain++;
  s.best = Math.max(s.best, s.chain);
  s.score += cells.size * 5 * s.chain;
  if (s.goal) for (const at of cells) {
    /* 旁邊消掉也會把冰敲掉 */
    for (const i of [at, at - N, at + N, at - 1, at + 1]) if (i === at || (s.goal.ice[i] && near(at, i))) s.goal.ice[i] = 0;
    const g = s.gems[at];
    if (g && g.power !== 'rainbow') s.goal.want[g.kind] = Math.max(0, s.goal.want[g.kind]! - 1);
  }
  for (const at of cells) s.gems[at] = keep.get(at) ?? null;
  return [...cells];
};
/** 交換兩顆；不能消就不換 */
export const play = (s: State, a: number, b: number): number[] | undefined => {
  if (!near(a, b) || !s.gems[a] || !s.gems[b] || !s.time || (s.goal && s.goal.moves <= 0)) return undefined;
  s.chain = 0;
  const [ga, gb] = [s.gems[a]!, s.gems[b]!];
  if (ga.power === 'rainbow' || gb.power === 'rainbow') {
    if (s.goal) s.goal.moves--;
    const both = ga.power === gb.power;
    const kind = ga.power === 'rainbow' ? gb.kind : ga.kind;
    return remove(s, new Set([a, b, ...s.gems.flatMap((g, i) => (g && (both || g.kind === kind) ? [i] : []))]));
  }
  swap(s, a, b);
  if (runs(s).length) {
    if (s.goal) s.goal.moves--;
    return clear(s, [a, b]);
  }
  swap(s, a, b);
  return undefined;
};
/** 消掉目前所有連線，沒有就回傳 undefined */
export const clear = (s: State, moved: number[] = []): number[] | undefined => {
  const list = runs(s);
  if (!list.length) return undefined;
  const keep = new Map<number, Gem>();
  for (const run of list) if (run.length > 3) {
    const at = run.find((i) => moved.includes(i)) ?? run[1]!;
    if (!s.gems[at]!.power) keep.set(at, { kind: s.gems[at]!.kind, power: run.length > 4 ? 'rainbow' : 'bomb', drop: 0 });
  }
  return remove(s, new Set(list.flat()), keep);
};
export const fall = (s: State, random: Random) => {
  for (let x = 0; x < N; x++) {
    let gap = 0;
    for (let y = N - 1; y >= 0; y--) {
      const g = s.gems[y * N + x];
      if (!g) gap++;
      else if (gap) {
        g.drop = gap;
        s.gems[(y + gap) * N + x] = g;
        s.gems[y * N + x] = null;
      }
    }
    for (let y = 0; y < gap; y++) s.gems[y * N + x] = gem(random, gap);
  }
};
export const moves = (s: State) => {
  const out: [number, number][] = [];
  for (let a = 0; a < N * N; a++) for (const b of [a + 1, a + N]) {
    if (b >= N * N || !near(a, b)) continue;
    if (s.gems[a]?.power === 'rainbow' || s.gems[b]?.power === 'rainbow') {
      out.push([a, b]);
      continue;
    }
    swap(s, a, b);
    if (runs(s).length) out.push([a, b]);
    swap(s, a, b);
  }
  return out;
};
export const remix = (s: State, random: Random) => {
  do s.gems = Array.from({ length: N * N }, () => gem(random, N));
  while (runs(s).length || !moves(s).length);
};
