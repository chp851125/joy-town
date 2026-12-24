import type { Random } from '../../game-kit/random';

/** 圍格子：輪流畫一條邊，補上第四邊的人拿到那一格，而且可以再畫一條。 */
export const N = 5;
/** 橫線 N×(N+1) 條，接著直線 (N+1)×N 條 */
export const HS = N * (N + 1);
export const EDGES = HS * 2;
export interface State { edges: number[]; boxes: number[]; turn: 1 | -1; last: number }
export const create = (): State => ({ edges: Array<number>(EDGES).fill(0), boxes: Array<number>(N * N).fill(0), turn: 1, last: -1 });
export const sides = (b: number) => {
  const [x, y] = [b % N, Math.floor(b / N)];
  return [b, b + N, HS + y * (N + 1) + x, HS + y * (N + 1) + x + 1];
};
export const touching = Array.from({ length: EDGES }, (_, e) => Array.from({ length: N * N }, (_, b) => b).filter((b) => sides(b).includes(e)));
const filled = (edges: number[], b: number) => sides(b).filter((e) => edges[e]).length;
export const play = (s: State, e: number) => {
  if (e < 0 || s.edges[e]) return -1;
  s.edges[e] = s.turn;
  s.last = e;
  const won = touching[e]!.filter((b) => filled(s.edges, b) === 4);
  for (const b of won) s.boxes[b] = s.turn;
  if (!won.length) s.turn = s.turn === 1 ? -1 : 1;
  return won.length;
};
export const isOver = (s: State) => s.edges.every(Boolean);
export const count = (s: State, who: number) => s.boxes.filter((b) => b === who).length;
/** 畫了這條之後，對方一口氣可以拿走幾格 */
export const gift = (edges: number[], e: number) => {
  const copy = [...edges];
  copy[e] = 1;
  let n = 0;
  for (let again = true; again; ) {
    again = false;
    for (let b = 0; b < N * N; b++) if (filled(copy, b) === 3) {
      copy[sides(b).find((x) => !copy[x])!] = 1;
      n++;
      again = true;
    }
  }
  return n;
};
export const think = (s: State, level: number, random: Random) => {
  const free = s.edges.flatMap((x, i) => (x ? [] : [i]));
  const any = (list: number[]) => list[Math.floor(random() * list.length)]!;
  const take = free.filter((e) => touching[e]!.some((b) => filled(s.edges, b) === 3));
  if (take.length && random() > [0.25, 0, 0][level]!) return any(take);
  if (random() < [0.45, 0.08, 0][level]!) return any(free);
  const safe = free.filter((e) => touching[e]!.every((b) => filled(s.edges, b) < 2));
  if (safe.length) return any(safe);
  if (level < 2) return any(free);
  return free.reduce((a, b) => (gift(s.edges, b) < gift(s.edges, a) ? b : a));
};
