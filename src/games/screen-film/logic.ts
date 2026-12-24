import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';
import { between, type Random } from '../../game-kit/random';

/** 貼手機膜。擦灰塵、對準邊框、把氣泡推到邊邊，三步都做好才不會有一粒灰卡在裡面。 */
export const [W, H, X, Y] = [220, 380, 210, 48];
export const PHONES = 3;
export interface Bubble { x: number; y: number; r: number }
export interface State { phone: number; step: 'dust' | 'align' | 'push' | 'done'; dust: Mask; specks: Point[]; film: { x: number; y: number }; bubbles: Bubble[]; miss: number; score: number }
export const create = (random: Random, phone = 0, score = 0): State => ({
  phone, score, step: 'dust', dust: mask(W, H, undefined, 10), miss: 0,
  specks: Array.from({ length: 26 }, () => ({ x: between(12, W - 12, random), y: between(12, H - 12, random) })),
  film: { x: random() < 0.5 ? -170 : 170, y: between(-20, 30, random) },
  bubbles: Array.from({ length: 11 + phone * 3 }, () => ({ x: between(34, W - 34, random), y: between(40, H - 40, random), r: between(8, 17, random) })),
});
export const wipe = (s: State, a: Point, b: Point) => {
  if (s.step !== 'dust') return false;
  rub(s.dust, a, b, 30);
  if (cleaned(s.dust) < 0.97) return false;
  s.step = 'align';
  return true;
};
/** 放開時的位置就是貼上的位置，差太多要撕起來重貼 */
export const stick = (s: State) => {
  if (s.step !== 'align') return undefined;
  const off = Math.hypot(s.film.x, s.film.y);
  if (off > 14) return undefined;
  s.miss = off;
  s.step = 'push';
  return off;
};
/** 刮卡壓過去，氣泡會被推著走，推出邊界就不見了；回傳推掉幾個 */
export const push = (s: State, a: Point, b: Point) => {
  if (s.step !== 'push') return 0;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const long = Math.hypot(dx, dy);
  if (!long) return 0;
  for (const q of s.bubbles) {
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / long ** 2));
    const near = Math.hypot(q.x - a.x - dx * t, q.y - a.y - dy * t);
    if (near > 32 + q.r) continue;
    q.x += dx * (1 - t * 0.5) * 0.95;
    q.y += dy * (1 - t * 0.5) * 0.95;
    q.r = Math.max(5, q.r - long * 0.006);
  }
  const before = s.bubbles.length;
  s.bubbles = s.bubbles.filter((q) => q.x > 4 && q.x < W - 4 && q.y > 4 && q.y < H - 4);
  const gone = before - s.bubbles.length;
  s.score += gone * 3;
  if (!s.bubbles.length) {
    s.step = 'done';
    s.score += 60 + Math.round(Math.max(0, 40 - s.miss * 3));
  }
  return gone;
};
