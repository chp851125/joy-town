import { clamp } from './pen';
import type { Kit, Point } from './types';

/** 左右移動的共用操作：方向鍵、A／D，或按住畫面的左右兩邊 */
export const sides = (kit: Kit) => {
  let press = 0;
  const set = (p: Point) => void (press = p.x < 320 ? -1 : 1);
  return {
    down: set,
    move: (p: Point) => void (press && set(p)),
    up: () => void (press = 0),
    reset: () => void (press = 0),
    get: () => {
      const key = Number(kit.held.has('ArrowRight') || kit.held.has('KeyD')) - Number(kit.held.has('ArrowLeft') || kit.held.has('KeyA'));
      return clamp(key || press, -1, 1);
    },
    key: (code: string) => ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code),
  };
};
