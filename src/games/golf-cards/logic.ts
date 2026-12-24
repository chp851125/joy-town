import type { Place } from '../../game-kit/pick-cards';

/** 七欄、每欄五張，只能拿最下面那張 */
export const places: Place[] = Array.from({ length: 35 }, (_, i) => {
  const [column, row] = [i % 7, Math.floor(i / 7)];
  return { x: 74 + column * 72, y: 20 + row * 42, blockers: row < 4 ? [i + 7] : [] };
});
