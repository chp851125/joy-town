import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';
import { int, type Random } from '../../game-kit/random';

/** 洗碗。海綿刷掉醬汁，再沖水把泡泡沖乾淨。 */
export const R = 165;
export const DISHES = 6;
export const names = ['草莓果醬', '咖哩', '醬油', '抹茶', '起司', '巧克力'];
export interface Spot extends Point { r: number }
export interface State { dish: number; spots: Spot[]; sauce: Mask; foam: Mask; step: 'scrub' | 'rinse' | 'done'; score: number }
export const spots = (random: Random): Spot[] => Array.from({ length: 6 }, (_, i) => {
  const a = i * 1.05 + random() * 0.6;
  const d = i ? 60 + random() * 45 : 10;
  return { x: R + Math.cos(a) * d, y: R + Math.sin(a) * d, r: int(30, 46, random) };
});
export const create = (random: Random, dish = 0, score = 0): State => {
  const list = spots(random);
  return { dish, spots: list, score, step: 'scrub', sauce: mask(R * 2, R * 2, (x, y) => list.some((q) => Math.hypot(q.x - x, q.y - y) < q.r)), foam: mask(R * 2, R * 2, (x, y) => Math.hypot(x - R, y - R) < R - 8) };
};
export const stroke = (s: State, a: Point, b: Point): 'scrubbed' | 'clean' | '' => {
  if (s.step === 'scrub') {
    rub(s.sauce, a, b, 27);
    if (cleaned(s.sauce) < 0.96) return '';
    s.step = 'rinse';
    return 'scrubbed';
  }
  if (s.step === 'rinse') {
    rub(s.foam, a, b, 46);
    if (cleaned(s.foam) < 0.97) return '';
    s.step = 'done';
    s.score += 50;
    return 'clean';
  }
  return '';
};
