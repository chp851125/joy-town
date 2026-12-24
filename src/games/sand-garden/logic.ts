import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';

/** 枯山水。用耙子畫線、擺石頭，沒有對錯，覺得好看就收工。 */
export const [X, Y, W, H] = [30, 24, 470, 432];
export const rakes = [18, 34] as const;
export const things = ['石頭', '青苔', '小橋', '燈籠'] as const;
export interface State { sand: Mask; items: { x: number; y: number; kind: number }[]; rake: number; strokes: number }
export const create = (): State => ({ sand: mask(W, H), items: [], rake: 1, strokes: 0 });
export const draw = (s: State, a: Point, b: Point) => rub(s.sand, a, b, rakes[s.rake]!);
export const place = (s: State, kind: number, at: Point) => {
  if (at.x < 24 || at.y < 24 || at.x > W - 24 || at.y > H - 24 || s.items.length >= 14) return false;
  s.items.push({ ...at, kind });
  return true;
};
export const pickUp = (s: State, at: Point) => {
  const i = s.items.findLastIndex((q) => Math.hypot(q.x - at.x, q.y - at.y) < 32);
  return i < 0 ? undefined : s.items.splice(i, 1)[0];
};
export const score = (s: State) => Math.round(cleaned(s.sand) * 100) + s.items.length * 5 + new Set(s.items.map((q) => q.kind)).size * 10;
