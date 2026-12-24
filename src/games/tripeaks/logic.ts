import type { Place } from '../../game-kit/pick-cards';

/** 三座山：3、6、9、10 張，下面的壓住上面的 */
export const places: Place[] = [];
const [W, STEP] = [56, 60];
for (let i = 0; i < 3; i++) places.push({ x: 112 + i * STEP * 3, y: 20, blockers: [3 + i * 2, 4 + i * 2] });
for (let i = 0; i < 6; i++) {
  const peak = Math.floor(i / 2);
  places.push({ x: 82 + peak * STEP * 3 + (i % 2) * STEP, y: 72, blockers: [9 + peak * 3 + (i % 2), 10 + peak * 3 + (i % 2)] });
}
for (let i = 0; i < 9; i++) places.push({ x: 52 + i * STEP, y: 124, blockers: [18 + i, 19 + i] });
for (let i = 0; i < 10; i++) places.push({ x: 22 + i * STEP, y: 176, blockers: [] });
export const CARD = W;
