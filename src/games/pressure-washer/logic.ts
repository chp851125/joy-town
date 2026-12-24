import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';

/** 高壓水槍。寬噴頭快但只沖得掉灰塵，窄噴頭才沖得掉黏黏的污漬。 */
export const SCENES = ['澡堂門口', '點心車', '招牌', '大木桶'];
export const GOAL = 0.985;
export const nozzles = { wide: 34, narrow: 17 } as const;
export type Nozzle = keyof typeof nozzles;
export const inScene: ((x: number, y: number) => boolean)[] = [
  () => true,
  (x, y) => (x > 90 && x < 550 && y > 150 && y < 370) || (x > 60 && x < 580 && y > 60 && y <= 150),
  (x, y) => ((x - 320) / 262) ** 2 + ((y - 230) / 172) ** 2 < 1,
  (x, y) => y > 96 && y < 410 && Math.abs(x - 320) < 215 - (y - 96) * 0.16,
];
/** 黏黏的污漬，每個場景固定幾塊 */
export const stains: Point[][] = [
  [{ x: 130, y: 120 }, { x: 460, y: 180 }, { x: 300, y: 370 }],
  [{ x: 180, y: 260 }, { x: 430, y: 300 }, { x: 330, y: 105 }],
  [{ x: 180, y: 230 }, { x: 330, y: 320 }, { x: 450, y: 180 }],
  [{ x: 230, y: 180 }, { x: 400, y: 250 }, { x: 290, y: 350 }],
];
export const STAIN = 38;
export interface State { scene: number; dust: Mask; goo: Mask; score: number }
const open = (scene: number) => ({ scene, dust: mask(640, 480, inScene[scene]!), goo: mask(640, 480, (x, y) => inScene[scene]!(x, y) && stains[scene]!.some((q) => Math.hypot(q.x - x, q.y - y) < STAIN)) });
export const create = (): State => ({ ...open(0), score: 0 });
export const spray = (s: State, a: Point, b: Point, nozzle: Nozzle) => {
  const r = nozzles[nozzle];
  const n = rub(s.dust, a, b, r) + (nozzle === 'narrow' ? rub(s.goo, a, b, r) : 0);
  return n;
};
export const progress = (s: State) => (cleaned(s.dust) * s.dust.total + cleaned(s.goo) * s.goo.total) / (s.dust.total + s.goo.total);
export const isClear = (s: State) => cleaned(s.dust) >= GOAL && cleaned(s.goo) >= 0.95;
export const next = (s: State) => {
  s.score += 100;
  if (s.scene + 1 >= SCENES.length) return false;
  Object.assign(s, open(s.scene + 1));
  return true;
};
