import { between, int, pick, shuffle, type Random } from '../../game-kit/random';

/** 找不同。每一關的圖都是隨機排的，右邊那張偷偷改了五個地方。座標是單張圖裡的 0–300 × 0–360。 */
export const [W, H] = [300, 360];
export const DIFFS = 5;
export const KINDS = 10;
export const COLORS = 6;
export interface Item { x: number; y: number; kind: number; color: number; size: number; flip: boolean; hidden: boolean }
export interface State { left: Item[]; right: Item[]; diffs: number[]; found: number[]; level: number; time: number; score: number; hints: number }
export const create = (random: Random, level = 1, score = 0, hints = 3): State => {
  const count = Math.min(20, 11 + level);
  const cells = shuffle(Array.from({ length: 20 }, (_, i) => i), random).slice(0, count);
  const left = cells.map((c): Item => ({ x: 38 + (c % 4) * 75 + between(-9, 9, random), y: 40 + Math.floor(c / 4) * 70 + between(-8, 8, random), kind: int(0, KINDS - 1, random), color: int(0, COLORS - 1, random), size: between(0.85, 1.1, random), flip: false, hidden: false }));
  const right = left.map((x) => ({ ...x }));
  const diffs = shuffle([...left.keys()], random).slice(0, DIFFS);
  for (const i of diffs) {
    const item = right[i]!;
    const way = pick(['color', 'kind', 'size', 'hidden', 'flip'] as const, random);
    if (way === 'color') item.color = (item.color + int(1, COLORS - 1, random)) % COLORS;
    if (way === 'kind') item.kind = (item.kind + int(1, KINDS - 1, random)) % KINDS;
    if (way === 'size') item.size *= 0.6;
    if (way === 'hidden') item.hidden = true;
    if (way === 'flip') item.flip = true;
  }
  return { left, right, diffs, found: [], level, time: Math.max(30, 75 - level * 4), score, hints };
};
/** 回傳找到的編號，點錯扣五秒回傳 -1，點到已經找過的回傳 -2 */
export const guess = (s: State, x: number, y: number) => {
  const near = s.diffs.filter((i) => Math.hypot(s.left[i]!.x - x, s.left[i]!.y - y) < 36).sort((a, b) => Math.hypot(s.left[a]!.x - x, s.left[a]!.y - y) - Math.hypot(s.left[b]!.x - x, s.left[b]!.y - y))[0];
  if (near === undefined) {
    s.time = Math.max(0, s.time - 5);
    return -1;
  }
  if (s.found.includes(near)) return -2;
  s.found.push(near);
  s.score += 20;
  return near;
};
export const isClear = (s: State) => s.found.length === s.diffs.length;
