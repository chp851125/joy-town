import { shuffle, type Random } from '../../game-kit/random';

/** 座標以半張牌為單位，所以上層可以疊在兩張中間。kind：0–8 萬、9–17 筒、18–26 條、27–33 字牌。 */
export interface Tile { x: number; y: number; z: number; kind: number; gone: boolean }
const layers: [number, number, number, number][][] = [
  /* 每一列是 [起點 x, y, 張數, 層] */
  [[4, 0, 8, 0], [2, 2, 10, 0], [0, 4, 12, 0], [0, 6, 12, 0], [2, 8, 10, 0], [4, 10, 8, 0]],
  [[6, 2, 6, 1], [4, 4, 8, 1], [4, 6, 8, 1], [6, 8, 6, 1]],
  [[8, 4, 4, 2], [8, 6, 4, 2]],
];
export const spots = layers.flat().flatMap(([x, y, count, z]) => Array.from({ length: count }, (_, i) => ({ x: x + i * 2, y, z })));

/** 左邊或右邊空著、上面沒有牌壓著，才能拿 */
export const isFree = (tiles: Tile[], tile: Tile) => {
  if (tile.gone) return false;
  let [left, right] = [false, false];
  for (const o of tiles) {
    if (o.gone || o === tile || Math.abs(o.y - tile.y) > 1) continue;
    if (o.z === tile.z + 1 && Math.abs(o.x - tile.x) < 2) return false;
    if (o.z === tile.z && o.x === tile.x - 2) left = true;
    if (o.z === tile.z && o.x === tile.x + 2) right = true;
  }
  return !(left && right);
};
/** 從牌堆倒著拆，每次拆的兩張配成一對，這樣一定解得開 */
const assign = (tiles: Tile[], kinds: number[], random: Random) => {
  for (let attempt = 0; attempt < 200; attempt++) {
    const rest = tiles.map((x) => ({ ...x }));
    const pool = shuffle(kinds, random);
    while (pool.length) {
      const free = shuffle(rest.filter((x) => isFree(rest, x)), random);
      if (free.length < 2) break;
      const kind = pool.pop()!;
      for (const x of free.slice(0, 2)) {
        x.gone = true;
        tiles[rest.indexOf(x)]!.kind = kind;
      }
    }
    if (!pool.length) return true;
  }
  return false;
};
export const create = (random: Random): Tile[] => {
  const tiles = spots.map((x) => ({ ...x, kind: 0, gone: false }));
  const pairs = tiles.length / 2;
  assign(tiles, Array.from({ length: pairs }, (_, i) => i % 34), random);
  return tiles;
};
/** 剩下的牌重新洗，仍然保證解得開 */
export const reshuffle = (tiles: Tile[], random: Random) => {
  const rest = tiles.filter((x) => !x.gone);
  const kinds = rest.map((x) => x.kind).sort((a, b) => a - b).filter((_, i) => i % 2 === 0);
  return assign(rest, kinds, random);
};
export const pairs = (tiles: Tile[]): [Tile, Tile][] => {
  const free = tiles.filter((x) => isFree(tiles, x));
  return free.flatMap((a, i) => free.slice(i + 1).filter((b) => b.kind === a.kind).map((b): [Tile, Tile] => [a, b]));
};
export const take = (tiles: Tile[], a: Tile, b: Tile) => {
  if (a === b || a.kind !== b.kind || !isFree(tiles, a) || !isFree(tiles, b)) return false;
  a.gone = b.gone = true;
  return true;
};
