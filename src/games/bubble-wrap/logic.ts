import { shuffle, type Random } from '../../game-kit/random';

/** 泡泡紙。交錯排列，三張戳完就下班；有幾顆裡面藏了東西。 */
export const SHEETS = 3;
export const R = 23;
export interface Bubble { x: number; y: number; popped: boolean; gift: boolean; tilt: number }
export interface State { sheet: number; bubbles: Bubble[]; popped: number; gifts: number; score: number }
export const sheet = (random: Random): Bubble[] => {
  const list: Bubble[] = [];
  for (let row = 0; row < 9; row++) for (let i = 0; i < (row % 2 ? 11 : 12); i++) list.push({ x: 45 + i * 50 + (row % 2) * 25, y: 52 + row * 45, popped: false, gift: false, tilt: random() * 6 });
  for (const b of shuffle([...list], random).slice(0, 6)) b.gift = true;
  return list;
};
export const create = (random: Random): State => ({ sheet: 1, bubbles: sheet(random), popped: 0, gifts: 0, score: 0 });
export const pop = (s: State, x: number, y: number, reach = R + 3): Bubble | undefined => {
  const b = s.bubbles.find((q) => !q.popped && Math.hypot(q.x - x, q.y - y) < reach);
  if (!b) return undefined;
  b.popped = true;
  s.popped++;
  s.score += b.gift ? 10 : 1;
  s.gifts += Number(b.gift);
  return b;
};
export const isClear = (s: State) => s.bubbles.every((b) => b.popped);
export const next = (s: State, random: Random) => {
  if (s.sheet >= SHEETS) return false;
  s.sheet++;
  s.bubbles = sheet(random);
  return true;
};
