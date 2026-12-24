import type { Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 一刀切一半。用畫的切下去，比兩邊面積差多少。後面幾題要切成一比二。 */
export interface Shape { name: string; points: number[]; fill: string }
const round = (n: number, f: (a: number) => number, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + turn;
  const r = f(a - turn);
  return [Math.cos(a) * r, Math.sin(a) * r];
}).flat();
export const shapes: Shape[] = [
  { name: '吐司', fill: '#ffe0a8', points: [-100, -40, -118, -70, -100, -104, -60, -116, 60, -116, 100, -104, 118, -70, 100, -40, 100, 110, -100, 110] },
  { name: '披薩', fill: '#ffcf6a', points: round(48, () => 128) },
  { name: '御飯糰', fill: '#fffdf4', points: [0, -124, 22, -116, 122, 76, 116, 100, 96, 108, -96, 108, -116, 100, -122, 76, -22, -116] },
  { name: '西洋梨', fill: '#c9e07a', points: round(60, (a) => 92 + 34 * Math.sin(a) + 12 * Math.cos(a * 2), 0) },
  { name: '愛心餅乾', fill: '#ff9fb0', points: Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return [16 * Math.sin(a) ** 3 * 8, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 8 - 12]; }).flat() },
  { name: '缺一角的起司', fill: '#ffd84f', points: [-120, -80, 40, -80, 40, -10, 120, -10, 120, 90, -120, 90] },
  { name: '紅蘿蔔', fill: '#ff9f4a', points: [-60, -110, 0, -124, 60, -110, 66, -76, 34, 40, 10, 116, -10, 116, -34, 40, -66, -76] },
  { name: '星星糖', fill: '#ffe27a', points: Array.from({ length: 10 }, (_, i) => { const [a, r] = [-Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? 66 : 132]; return [Math.cos(a) * r, Math.sin(a) * r]; }).flat() },
  { name: '貓咪饅頭', fill: '#fff6e6', points: [-108, -30, -104, -112, -52, -78, 0, -86, 52, -78, 104, -112, 108, -30, 112, 30, 84, 78, 34, 100, -34, 100, -84, 78, -112, 30] },
  { name: '捏壞的麻糬', fill: '#f2d9ff', points: round(60, (a) => 96 + 20 * Math.sin(a * 2 + 1) + 15 * Math.cos(a * 3)) },
];
export const ROUNDS = 10;
export const area = (p: number[]) => {
  let sum = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    sum += p[i]! * p[j + 1]! - p[j]! * p[i + 1]!;
  }
  return Math.abs(sum) / 2;
};
/** 線的一邊留下來的多邊形。凹的形狀會多出面積零的細邊，不影響面積 */
export const clip = (p: number[], a: Spot, b: Spot, keep: 1 | -1) => {
  const side = (x: number, y: number) => ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) * keep;
  const out: number[] = [];
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const [x1, y1, x2, y2] = [p[i]!, p[i + 1]!, p[j]!, p[j + 1]!];
    const [s1, s2] = [side(x1, y1), side(x2, y2)];
    if (s1 >= 0) out.push(x1, y1);
    if (s1 >= 0 !== s2 >= 0) {
      const k = s1 / (s1 - s2);
      out.push(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k);
    }
  }
  return out;
};
export interface State {
  score: number; over: boolean; round: number; order: number[]; points: number[]; from: Spot | undefined; cut: { a: Spot; b: Spot; one: number; off: number } | undefined; wait: number; perfect: number; best: number; total: number;
}
/** 小塊應該佔多少 */
export const target = (round: number) => (round < 7 ? 0.5 : 1 / 3);
const deal = (round: number, order: number[], random: Random) => {
  const turn = round < 2 ? 0 : (random() - 0.5) * 2.4;
  const size = 1 + random() * 0.15;
  const p = shapes[order[round]!]!.points;
  const points: number[] = [];
  for (let i = 0; i < p.length; i += 2) points.push(240 + (p[i]! * Math.cos(turn) - p[i + 1]! * Math.sin(turn)) * size, 240 + (p[i]! * Math.sin(turn) + p[i + 1]! * Math.cos(turn)) * size);
  return { round, points, from: undefined, cut: undefined, wait: 0 };
};
export const cut = (s: State, a: Spot, b: Spot) => {
  const all = area(s.points);
  const one = area(clip(s.points, a, b, 1)) / all;
  if (one < 0.02 || one > 0.98) return undefined;
  const off = Math.abs(Math.min(one, 1 - one) - target(s.round)) * 100;
  s.cut = { a, b, one, off };
  return off;
};
export const rules: TrayRules<State> = {
  create(random) {
    const order = shapes.map((_, i) => i);
    /* 前兩題固定簡單的，後面打散 */
    for (let i = order.length - 1; i > 2; i--) {
      const j = 2 + Math.floor(random() * (i - 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return { score: 0, over: false, order, perfect: 0, best: 99, total: 0, ...deal(0, order, random) };
  },
  down(s, at) {
    if (!s.cut) s.from = at;
    return [];
  },
  up(s, at) {
    const from = s.from;
    s.from = undefined;
    if (!from || s.cut || Math.hypot(at.x - from.x, at.y - from.y) < 40) return [];
    const off = cut(s, from, at);
    if (off === undefined) return [['bad', '沒切到', at.x, at.y]];
    const won = Math.max(0, Math.round(100 - off * 9));
    s.score += won;
    s.total += off;
    s.best = Math.min(s.best, off);
    s.wait = 2.3;
    if (off < 0.5) s.perfect++;
    return [[off < 1 ? 'great' : off < 4 ? 'good' : 'pop', off < 0.5 ? '神之一刀！' : off < 1.5 ? '太準了' : off < 4 ? '不錯' : off < 9 ? '差一點' : '有人會吵架', 240, 70]];
  },
  step(s, dt, random) {
    if (!s.cut || (s.wait -= dt) > 0) return [];
    if (s.round + 1 >= ROUNDS) s.over = true;
    else Object.assign(s, deal(s.round + 1, s.order, random));
    return [];
  },
};
