import { between, shuffle, type Random } from '../../game-kit/random';

/** 收拾房間。把散落的東西放回影子的位置，放對會自己吸過去。 */
export const rooms = [{ name: '點心櫃', count: 10 }, { name: '餐桌', count: 14 }, { name: '儲藏室', count: 18 }];
export interface Item { kind: number; x: number; y: number; a: number; home: { x: number; y: number }; done: boolean }
export interface State { room: number; items: Item[]; score: number; moves: number }
export const homes = (count: number) => Array.from({ length: count }, (_, i) => {
  const rows = Math.ceil(count / 6);
  const row = Math.floor(i / 6);
  const n = Math.min(6, count - row * 6);
  return { x: 320 + ((i % 6) - (n - 1) / 2) * 88, y: 66 + row * (rows > 2 ? 82 : 92) };
});
export const create = (random: Random, room = 0, score = 0): State => {
  const { count } = rooms[room]!;
  const kinds = shuffle(Array.from({ length: 16 }, (_, i) => i), random);
  const list = shuffle(Array.from({ length: count }, (_, i) => kinds[i % 16]!), random);
  /* 地上的東西分格子撒，不會全疊在一起 */
  const spots = shuffle(Array.from({ length: 18 }, (_, i) => i), random);
  return { room, score, moves: 0, items: homes(count).map((home, i) => ({ kind: list[i]!, home, x: 70 + (spots[i]! % 9) * 62 + between(-14, 14, random), y: 358 + Math.floor(spots[i]! / 9) * 62 + between(-12, 12, random), a: between(-1.2, 1.2, random), done: false })) };
};
export const itemAt = (s: State, x: number, y: number) => s.items.filter((q) => !q.done && Math.hypot(q.x - x, q.y - y) < 36).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
/** 一樣的東西放在哪個同款影子都可以 */
export const drop = (s: State, item: Item) => {
  s.moves++;
  const slot = s.items.find((q) => q.kind === item.kind && !s.items.some((o) => o.done && o.home === q.home) && Math.hypot(q.home.x - item.x, q.home.y - item.y) < 46);
  if (!slot) return false;
  [slot.home, item.home] = [item.home, slot.home];
  Object.assign(item, { ...item.home, a: 0, done: true });
  s.score += 10;
  return true;
};
export const isClear = (s: State) => s.items.every((q) => q.done);
