import { clamp } from '../../game-kit/pen';

/** 轉盤陶藝。泥土在轉，往裡推就變細、往外拉就變胖，捏成虛線的樣子再上色。 */
export const N = 26;
export const [CX, TOP, STEP] = [260, 84, 11];
export const [MIN, MAX] = [18, 128];
const curve = (f: (t: number) => number) => Array.from({ length: N }, (_, i) => f(i / (N - 1)));
/** t 從上到下 0 到 1，回傳半徑 */
export const goals = [
  { name: '湯碗', want: curve((t) => 120 - t ** 2.2 * 72) },
  { name: '花瓶', want: curve((t) => 46 + Math.sin(Math.max(0, t - 0.22) * 4.03) * 58 + Math.max(0, 0.2 - t) * 110) },
  { name: '葫蘆瓶', want: curve((t) => 40 + (t < 0.42 ? Math.sin((t / 0.42) * Math.PI) * 32 : Math.sin(((t - 0.42) / 0.58) * Math.PI * 0.86) * 74)) },
];
export const glazes = ['#8fd3ff', '#ffb3c8', '#a9d47a', '#ffe27a', '#c9a0f5', '#f3efe6'];
export interface State { pot: number; r: number[]; step: 'shape' | 'paint' | 'done'; glaze: number; score: number; like: number }
export const create = (pot = 0, score = 0): State => ({ pot, r: Array<number>(N).fill(82), step: 'shape', glaze: 0, score, like: 0 });
/** 跟目標有多像，0 到 1 */
export const likeness = (s: State) => {
  const { want } = goals[s.pot]!;
  const off = s.r.reduce((a, r, i) => a + Math.abs(r - want[i]!), 0) / N;
  return clamp(1 - Math.max(0, off - 2) / 34, 0, 1);
};
/** 手放在高度 y、離中心 x 的地方：把那一圈慢慢帶到手的位置，上下也會跟著一起動 */
export const press = (s: State, x: number, y: number, dt: number) => {
  if (s.step !== 'shape') return;
  const at = (y - TOP) / STEP;
  const to = clamp(Math.abs(x - CX), MIN, MAX);
  for (let i = 0; i < N; i++) {
    const w = Math.exp(-(((i - at) / 1.9) ** 2));
    if (w > 0.02) s.r[i]! += clamp((to - s.r[i]!) * w * Math.min(1, dt * 9), -3.2, 3.2);
  }
};
export const finishShape = (s: State) => {
  if (s.step !== 'shape') return;
  s.like = Math.round(likeness(s) * 100);
  s.score += s.like;
  s.step = 'paint';
};
export const bake = (s: State) => {
  if (s.step !== 'paint') return;
  s.step = 'done';
  s.score += 10;
};
