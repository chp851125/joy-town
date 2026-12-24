import { flood } from '../../game-kit/grid';
import { int, pick, shuffle, type Random } from '../../game-kit/random';

/** 塞車上公車。乘客擠成一團，走得出來的才能上車；顏色不對的先到長椅等，長椅坐滿就塞住了。 */
export const [COLS, SEATS, BENCH] = [7, 3, 4];
export const levels = [
  { buses: 4, kinds: 3, rows: 2, walls: 0, gates: 0 }, { buses: 6, kinds: 3, rows: 3, walls: 1, gates: 2 }, { buses: 7, kinds: 4, rows: 4, walls: 1, gates: 3 },
  { buses: 8, kinds: 4, rows: 4, walls: 0, gates: 4 }, { buses: 9, kinds: 5, rows: 5, walls: 3, gates: 4 }, { buses: 9, kinds: 5, rows: 5, walls: 3, gates: 5 },
];
/** 格子裡是 -1 沒人、-2 花盆、0 以上是哪種動物 */
export interface State { level: number; rows: number; grid: number[]; buses: number[]; seated: number; bench: number[]; left: number; answer: number[] }
const canLeave = (grid: number[], i: number, rows: number) => {
  if (grid[i]! < 0) return false;
  if (i < COLS) return true;
  const outside = Array.from({ length: COLS }, (_, x) => x).filter((x) => grid[x] === -1);
  const free = flood(outside, COLS, rows, (k) => grid[k] === -1);
  return [i - COLS, i + COLS, i % COLS ? i - 1 : -1, i % COLS < COLS - 1 ? i + 1 : -1].some((k) => k >= 0 && free.has(k));
};
export const free = (s: State) => s.grid.flatMap((k, i) => (k >= 0 && canLeave(s.grid, i, s.rows) ? [i] : []));
/** 新的車來了，長椅上同一種的先上 */
const board = (s: State) => {
  let gone = 0;
  for (;;) {
    while (s.seated < SEATS && s.bench.includes(s.buses[0]!)) {
      s.bench.splice(s.bench.indexOf(s.buses[0]!), 1);
      s.seated++;
    }
    if (s.seated < SEATS || !s.buses.length) return gone;
    s.buses.shift();
    s.seated = 0;
    gone++;
  }
};
export const isWon = (s: State) => !s.buses.length;
export const isLost = (s: State) => !isWon(s) && s.bench.length >= BENCH && !free(s).some((i) => s.grid[i] === s.buses[0]);
export const tap = (s: State, i: number): { bench: boolean; gone: number } | undefined => {
  if (s.grid[i] === undefined || !canLeave(s.grid, i, s.rows)) return undefined;
  const kind = s.grid[i]!;
  const bench = kind !== s.buses[0];
  if (bench && s.bench.length >= BENCH) return undefined;
  s.grid[i] = -1;
  if (bench) s.bench.push(kind);
  else s.seated++;
  return { bench, gone: board(s) };
};
export const copy = (s: State): State => ({ ...s, grid: [...s.grid], buses: [...s.buses], bench: [...s.bench], answer: s.answer });
const attempt = (level: number, random: Random): State => {
  const { buses: count, kinds, rows, walls, gates } = levels[level]!;
  const buses = shuffle(Array.from({ length: count }, (_, i) => i % kinds), random);
  /* 先排一種過得了關的上車順序，再把乘客放回走得出來的位子 */
  const need = buses.map(() => SEATS);
  const order: number[] = [];
  let bench = 0;
  for (let now = 0; now < count; ) {
    if (!need[now]) {
      now++;
      if (now < count) bench -= SEATS - need[now]!;
      continue;
    }
    const later = [now + 1, now + 2].filter((b) => b < count && need[b] && buses[b] !== buses[now]);
    const b = bench < 3 && later.length && random() < 0.42 ? pick(later, random) : now;
    need[b]!--;
    if (b !== now) bench++;
    order.push(buses[b]!);
  }
  const cells = Array.from({ length: COLS * rows }, (_, i) => i);
  /* gates 是擋住出口的花盆，越多越難出來 */
  const pots = [...shuffle(cells.slice(0, COLS), random).slice(0, gates), ...shuffle(cells.slice(COLS), random).slice(0, walls)];
  const taken = shuffle(cells.filter((i) => !pots.includes(i)), random).slice(0, order.length);
  const grid = cells.map((i) => (pots.includes(i) ? -2 : taken.includes(i) ? 0 : -1));
  const kindsAt: number[] = [...grid];
  const answer: number[] = [];
  for (const kind of order) {
    const open = cells.filter((i) => canLeave(grid, i, rows));
    if (!open.length) break;
    const i = open[int(0, open.length - 1, random)]!;
    grid[i] = -1;
    kindsAt[i] = kind;
    answer.push(i);
  }
  return { level, rows, grid: kindsAt, buses, seated: 0, bench: [], left: 0, answer };
};
export const works = (start: State) => {
  const s = copy(start);
  return s.answer.length === levels[s.level]!.buses * SEATS && s.answer.every((i) => tap(s, i)) && isWon(s);
};
export const create = (level: number, random: Random): State => {
  for (;;) {
    const s = attempt(level, random);
    if (works(s)) return s;
  }
};
