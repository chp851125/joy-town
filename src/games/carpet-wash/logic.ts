import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';

/** 洗地毯。沖濕、刷出泡泡、沖掉、刮乾，一步一步看顏色跑出來。 */
export const [W, H, X, Y] = [500, 330, 70, 66];
export const carpets = ['花園地毯', '貓咪地毯', '格子地毯'];
export const steps = [
  { name: '沖濕', tip: '先把整張沖濕', r: 52 },
  { name: '刷泡泡', tip: '來回刷，刷到都是泡泡', r: 38 },
  { name: '沖乾淨', tip: '把髒水沖掉', r: 46 },
  { name: '刮乾', tip: '用刮刀把水推掉', r: 44 },
];
export interface State { carpet: number; step: number; left: Mask; score: number }
export const create = (carpet = 0, score = 0): State => ({ carpet, step: 0, left: mask(W, H, undefined, 10), score });
/** 座標從地毯左上角算起。這一步做完回傳 true。 */
export const stroke = (s: State, a: Point, b: Point) => {
  const now = steps[s.step];
  if (!now) return false;
  rub(s.left, a, b, now.r);
  if (cleaned(s.left) < 0.97) return false;
  s.step++;
  s.score += 25;
  if (s.step < steps.length) s.left = mask(W, H, undefined, 10);
  return true;
};
export const isClean = (s: State) => s.step >= steps.length;
export const percent = (s: State) => (isClean(s) ? 100 : Math.floor((s.step + cleaned(s.left)) * 25));
