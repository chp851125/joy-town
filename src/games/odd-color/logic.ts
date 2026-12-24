import type { Cue, Spot } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 找色差：一片裡面有一塊顏色不太一樣，越後面格子越多、差越少。 */
export const TIME = 45;
export interface State { score: number; over: boolean; level: number; left: number; odd: number; hue: number; sat: number; light: number; sign: number; wrong: number }
export const size = (level: number) => Math.min(9, 2 + Math.floor(Math.sqrt(level * 2.2)));
/** 亮度差幾 % */
export const gap = (level: number) => Math.max(1.6, 17 * 0.915 ** level);
const deal = (level: number, random: Random) => ({ level, odd: Math.floor(random() * size(level) ** 2), hue: Math.floor(random() * 360), sat: 45 + random() * 25, light: 58 + random() * 12, sign: random() < 0.5 ? -1 : 1 });
export const cellAt = (level: number, at: Spot) => {
  const n = size(level);
  const [x, y] = [Math.floor((at.x - 20) / (440 / n)), Math.floor((at.y - 20) / (440 / n))];
  return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, left: TIME, wrong: 0, ...deal(0, random) }),
  down(s, at, random): Cue[] {
    const i = cellAt(s.level, at);
    if (i < 0) return [];
    if (i !== s.odd) {
      s.left -= 3;
      s.wrong++;
      return [['bad', '−3 秒', at.x, at.y]];
    }
    s.score += 10 + s.level;
    s.left = Math.min(TIME, s.left + 1);
    Object.assign(s, deal(s.level + 1, random));
    return [[s.level % 10 ? 'pop' : 'great', s.level % 10 ? '' : `${s.level} 關！`, 240, 200]];
  },
  step(s, dt) {
    if ((s.left -= dt) <= 0) Object.assign(s, { left: 0, over: true });
    return [];
  },
};
