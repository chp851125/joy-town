import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';

/** 一顆骰子，大富翁也用這個 */
const dots: Record<number, number[][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
export const die = (p: Pen, x: number, y: number, n: number, size = 32, turn = 0, fill = '#fff') => p.at(x, y, () => {
  p.box(-size, -size, size * 2, size * 2, size * 0.42, fill, 3.5);
  for (const [dx, dy] of dots[n]!) p.ball(dx! * size * 0.5, dy! * size * 0.5, size * (n === 1 ? 0.26 : 0.17), n === 1 || n === 4 ? '#ff5d73' : O, 0);
}, 1, turn);
