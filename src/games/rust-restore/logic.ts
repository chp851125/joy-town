import { care, either, oval, rect, scatter, type Plan, type Shape } from '../../game-kit/care';
import type { Random } from '../../game-kit/random';

/** 平底鍋、玩具車、茶壺 */
export const shapes: Shape[] = [
  either(oval(200, 270, 150, 150), (x, y) => Math.abs(x + y - 470) < 28 && x > 290 && x < 440 && y > 30),
  either(rect(50, 200, 380, 130), rect(130, 110, 210, 100)),
  either(oval(230, 270, 140, 130), (x, y) => x > 340 && x < 440 && Math.abs(y - (300 - (x - 340) * 1.2)) < 28),
];
const bolts = [[[120, 200], [280, 200], [120, 340], [280, 340]], [[80, 230], [400, 230], [150, 140], [320, 140]], [[150, 220], [310, 220], [160, 330], [300, 330]]];
export const paints = ['#ff7f6b', '#5cb8f2', '#7ddc9a'];
const steps = (n: number) => (random: Random) => {
  const shape = shapes[n]!;
  const screws = bolts[n]!.map(([x, y]) => ({ x: x!, y: y!, r: 18, a: random() * 3 }));
  return [
    { kind: 'turn' as const, tool: 0, say: '把舊螺絲轉下來', need: 1.4, things: screws.map((x) => ({ ...x, look: 1 })) },
    { kind: 'rub' as const, tool: 1, say: '噴掉鐵鏽', color: '#b5683c', edge: '#8a4a2a', r: 24, shape },
    { kind: 'tap' as const, tool: 2, say: '敲平凹痕', need: 4, things: scatter(random, (x, y) => shape(x, y) && y > 190 && shape(x - 30, y) && shape(x + 30, y), 3, 80).map((at) => ({ ...at, r: 26 })) },
    { kind: 'cover' as const, tool: 3, say: '刷上新漆', color: paints[n]!, r: 26, stay: true, shape },
    { kind: 'turn' as const, tool: 0, say: '鎖上新螺絲', need: 1.4, late: true, things: screws },
  ];
};
export const plan: Plan = {
  tools: ['起子', '噴砂槍', '槌子', '油漆刷'],
  clients: [{ name: '平底鍋', steps: steps(0) }, { name: '玩具車', steps: steps(1) }, { name: '老茶壺', steps: steps(2) }],
  bye: '跟新的一樣！',
};
export const rules = care(plan);
