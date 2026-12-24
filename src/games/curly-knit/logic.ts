import type { Basic, Cue, Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 織毛線。照著圖一針一針織，左邊白線、右邊彩線；織錯那一針會鬆掉要重來。 */
export const charts = [
  { name: '愛心圍巾', color: '#ff7f96', rows: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'] },
  { name: '小魚毛帽', color: '#6fc9f5', rows: ['..###..#', '.#####.#', '########', '.#####.#', '..###..#'] },
  { name: '貓咪手套', color: '#ffa95c', rows: ['#.....#', '##...##', '#######', '#.###.#', '#######', '.#####.'] },
  { name: '聖誕樹毛衣', color: '#5fc48a', rows: ['...#...', '..###..', '.#####.', '..###..', '.#####.', '#######', '...#...'] },
  { name: '星星毯子', color: '#c9a0f5', rows: ['....#....', '....#....', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.'] },
  { name: '蘿蔔襪子', color: '#ff8f5a', rows: ['..#.#..', '...#...', '.#####.', '.#####.', '..###..', '..###..', '...#...'] },
];
export const TIME = 80;
export interface State extends Basic { time: number; chart: number; at: number; combo: number; best: number; made: number; knots: number; wait: number; side: Side; swing: number; order: number }
export const create = (random: Random): State => ({ score: 0, over: false, time: TIME, chart: Math.floor(random() * 2), at: 0, combo: 0, best: 0, made: 0, knots: 0, wait: 0, side: 0, swing: 0, order: 0 });
/** 第 n 針在圖上的位置：由下往上，一排往左一排往右 */
export const place = (chart: number, n: number) => {
  const { rows } = charts[chart]!;
  const w = rows[0]!.length;
  const line = Math.floor(n / w);
  return { x: line % 2 ? w - 1 - (n % w) : n % w, y: rows.length - 1 - line, w, h: rows.length };
};
export const want = (s: State): Side => {
  const { x, y } = place(s.chart, s.at);
  return charts[s.chart]!.rows[y]![x] === '#' ? 1 : -1;
};
export const step = (s: State, dt: number): Cue[] => {
  s.swing = Math.max(0, s.swing - dt);
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if (s.wait <= 0 || (s.wait -= dt) > 0) return [];
  if (s.at >= place(s.chart, 0).w * place(s.chart, 0).h) {
    s.chart = (s.chart + 1) % charts.length;
    s.at = 0;
  }
  return [];
};
export const press = (s: State, side: Side): Cue[] => {
  if (!side || s.wait > 0) return [];
  s.side = side;
  s.swing = 0.1;
  if (want(s) !== side) {
    s.combo = 0;
    s.knots++;
    s.wait = 0.5;
    s.at = Math.max(0, s.at - 2);
    return [['bad', '打結了', 320, 100]];
  }
  s.at++;
  s.combo++;
  s.best = Math.max(s.best, s.combo);
  s.score++;
  const { w, h } = place(s.chart, 0);
  if (s.at < w * h) return s.combo % 25 ? [['tap']] : [['good', `連續 ${s.combo} 針`, 320, 100]];
  s.made++;
  s.score += 25;
  s.wait = 0.9;
  return [['great', `${charts[s.chart]!.name}完成 +25`, 320, 100]];
};
