import { int, type Random } from '../../game-kit/random';

/** 美髮店。毛的長度用 72 個角度記錄，剪刀經過的地方會剪到剪刀的位置。 */
export const N = 72;
export const styles = [
  { name: '圓圓頭', shape: () => 78 },
  { name: '花椰菜', shape: (a: number) => 76 + Math.cos(a * 7) * 9 },
  /* 上面兩團、中間凹下去、下面收尖 */
  { name: '愛心頭', shape: (a: number) => 74 + 20 * Math.max(0, -Math.sin(a)) * Math.abs(Math.cos(a)) * 2 - 14 * Math.max(0, -Math.sin(a)) ** 12 + 16 * Math.max(0, Math.sin(a)) ** 14 },
  { name: '星星頭', shape: (a: number) => 76 + 15 * Math.cos((a + Math.PI / 2) * 5) },
  { name: '方塊頭', shape: (a: number) => Math.min(96, 66 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))) },
  { name: '飛機頭', shape: (a: number) => 68 + 40 * Math.max(0, Math.cos(a + Math.PI / 2 - 0.5)) ** 3 },
] as const;
export const colors = ['#fffdf8', '#ffb3c8', '#a9d8ff', '#ffe27a', '#b9efc4', '#d5bdf8'];
export const LONG = 122;
export const ROUNDS = 5;
export const TONIC = 3;
export interface State { hair: number[]; goal: number[]; style: number; wantColor: number; color: number; round: number; time: number; score: number; tonic: number; phase: 'cut' | 'show'; result: number; order: number[] }
export const angleOf = (i: number) => (i / N) * Math.PI * 2;
const customer = (s: State, random: Random) => {
  s.style = s.order[s.round - 1]!;
  s.goal = Array.from({ length: N }, (_, i) => styles[s.style]!.shape(angleOf(i)));
  s.hair = Array.from({ length: N }, (_, i) => LONG + Math.sin(i * 1.7) * 6);
  s.wantColor = int(0, colors.length - 1, random);
  Object.assign(s, { color: 0, time: 40, tonic: TONIC, phase: 'cut', result: 0 });
};
export const create = (random: Random): State => {
  const s = { round: 1, score: 0, order: [0, 1, 2, 3, 4, 5].sort((a, b) => (a && b ? random() - 0.5 : a - b)).slice(0, ROUNDS) } as State;
  customer(s, random);
  return s;
};
const slot = (x: number, y: number) => Math.round(((Math.atan2(y, x) + Math.PI * 2) / (Math.PI * 2)) * N) % N;
/** 剪刀在 (x, y)，以頭的中心為原點；回傳剪掉多少 */
export const cut = (s: State, x: number, y: number) => {
  if (s.phase !== 'cut') return 0;
  const d = Math.hypot(x, y);
  if (d < 40) return 0;
  const at = slot(x, y);
  let sum = 0;
  for (let k = -1; k <= 1; k++) {
    const i = (at + k + N) % N;
    const long = Math.max(46, d + Math.abs(k) * 2);
    if (s.hair[i]! > long) {
      sum += s.hair[i]! - long;
      s.hair[i] = long;
    }
  }
  return sum;
};
/** 生髮水：剪太短的地方長回來 */
export const grow = (s: State) => {
  if (!s.tonic || s.phase !== 'cut') return false;
  s.tonic--;
  s.hair = s.hair.map((x) => Math.min(LONG, x + 22));
  return true;
};
/** 0 到 100 分 */
export const rate = (s: State) => {
  const off = s.hair.reduce((sum, x, i) => sum + Math.min(30, Math.max(0, Math.abs(x - s.goal[i]!) - 3)), 0) / N;
  return Math.max(0, Math.round(100 - off * 5.5) - (s.color === s.wantColor ? 0 : 20));
};
export const finish = (s: State) => {
  if (s.phase !== 'cut') return;
  s.result = rate(s);
  s.score += s.result + (s.result > 80 ? Math.floor(s.time) : 0);
  s.phase = 'show';
};
export const next = (s: State, random: Random) => {
  if (s.round >= ROUNDS) return false;
  s.round++;
  customer(s, random);
  return true;
};
export const step = (s: State, dt: number) => {
  if (s.phase === 'cut' && (s.time = Math.max(0, s.time - dt)) === 0) finish(s);
};
