import { int, shuffle, type Random } from '../../game-kit/random';

/** 四邊對數字。邊的順序是上、右、下、左；位置前 n² 個在棋盤上，其餘在盒子裡。 */
export type Tile = [number, number, number, number];
export interface State { n: number; tiles: Tile[]; /** 每個位置放哪一片，-1 是空的 */ slots: number[]; level: number; time: number; moves: number }
export const levels = [{ n: 2, kinds: 6 }, { n: 3, kinds: 9 }, { n: 3, kinds: 6 }, { n: 4, kinds: 9 }] as const;
export const create = (random: Random, level = 0): State => {
  const { n, kinds } = levels[level]!;
  const number = () => int(1, kinds, random);
  const tiles: Tile[] = [];
  for (let i = 0; i < n * n; i++) tiles.push([i < n ? number() : tiles[i - n]![2], number(), number(), i % n ? tiles[i - 1]![1] : number()]);
  return { n, tiles, slots: [...Array<number>(n * n).fill(-1), ...shuffle([...tiles.keys()], random)], level, time: 0, moves: 0 };
};
/** 這片放在棋盤這格，跟旁邊合不合 */
export const fits = (s: State, tile: number, slot: number) => {
  const size = s.n * s.n;
  if (slot >= size) return true;
  const me = s.tiles[tile]!;
  const near = [slot >= s.n ? slot - s.n : -1, slot % s.n < s.n - 1 ? slot + 1 : -1, slot + s.n < size ? slot + s.n : -1, slot % s.n ? slot - 1 : -1];
  return near.every((at, side) => {
    const other = at < 0 ? -1 : s.slots[at]!;
    return other < 0 || other === tile || s.tiles[other]![(side + 2) % 4] === me[side];
  });
};
export const move = (s: State, from: number, to: number) => {
  const tile = s.slots[from]!;
  if (tile < 0 || s.slots[to] !== -1 || from === to || !fits(s, tile, to)) return false;
  s.slots[to] = tile;
  s.slots[from] = -1;
  s.moves++;
  return true;
};
export const isDone = (s: State) => s.slots.slice(0, s.n * s.n).every((x) => x >= 0);
export const reward = (s: State) => (s.level + 1) * 100 + Math.max(0, 180 - Math.floor(s.time));
