import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';

/** 五種顏料一滴一滴加，調出跟題目一樣的顏色。題目都是真的調得出來的。 */
export type Color = [number, number, number];
export const paints: { name: string; color: Color }[] = [
  { name: '紅', color: [238, 62, 84] }, { name: '黃', color: [255, 214, 46] }, { name: '藍', color: [52, 128, 232] }, { name: '白', color: [255, 253, 246] }, { name: '黑', color: [70, 58, 74] },
];
export const [ROUNDS, MOST] = [8, 12];
/** 顏料是越混越暗的，所以用相乘的平均而不是相加 */
export const mix = (drops: number[]): Color => {
  const total = drops.reduce((a, b) => a + b, 0);
  if (!total) return [255, 255, 255];
  return [0, 1, 2].map((c) => Math.exp(drops.reduce((sum, n, i) => sum + n * Math.log(paints[i]!.color[c]!), 0) / total)) as Color;
};
export const css = (c: Color) => `rgb(${c.map(Math.round).join()})`;
/** 0 到 100，人眼對綠色比較敏感 */
export const match = (a: Color, b: Color) => {
  const mean = (a[0] + b[0]) / 2;
  const [r, g, u] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const d = Math.sqrt((2 + mean / 256) * r * r + 4 * g * g + (2 + (255 - mean) / 256) * u * u);
  return Math.max(0, Math.round(100 - d / 3.4));
};
export interface State { score: number; over: boolean; round: number; goal: Color; recipe: number[]; drops: number[]; rest: number; last: number; list: number[]; fall: number; falling: number }
const recipe = (round: number, random: Random) => {
  const out = [0, 0, 0, 0, 0];
  const main = int(0, 2, random);
  out[main] = int(1, 2, random);
  if (round > 0) out[(main + int(1, 2, random)) % 3]! += int(1, 2, random);
  if (round > 1) out[3]! += int(0, 3, random);
  if (round > 4 && random() < 0.6) out[4]! += 1;
  if (round === 0) out[3] = 1;
  return out;
};
const deal = (round: number, random: Random) => {
  const r = recipe(round, random);
  return { round, recipe: r, goal: mix(r), drops: [0, 0, 0, 0, 0], rest: 0, last: 0 };
};
export const count = (s: State) => s.drops.reduce((a, b) => a + b, 0);
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, list: [], fall: 0, falling: 0, ...deal(0, random) }),
  choose(s, tool) {
    if (s.rest > 0) return [];
    if (tool < 5) {
      if (count(s) >= MOST) return [['bad', '杯子滿了']];
      s.drops[tool]!++;
      s.falling = tool;
      s.fall = 0.3;
      return [['splash']];
    }
    if (!count(s)) return [];
    if (tool === 5) {
      s.drops = [0, 0, 0, 0, 0];
      return [['pop']];
    }
    s.last = match(mix(s.drops), s.goal);
    s.list.push(s.last);
    s.score += s.last;
    s.rest = 1.8;
    return s.last >= 96 ? [['great', '一模一樣！']] : s.last >= 85 ? [['good', '很接近']] : [['bad', '是另一種風格']];
  },
  step(s, dt, random) {
    s.fall = Math.max(0, s.fall - dt);
    if (s.rest <= 0 || (s.rest -= dt) > 0) return [];
    if (s.round + 1 >= ROUNDS) s.over = true;
    else Object.assign(s, deal(s.round + 1, random));
    return [['tap']];
  },
};
