import { care, either, oval, patches, scatter, type Plan, type Shape } from '../../game-kit/care';
import type { Random } from '../../game-kit/random';

const cow: Shape = either(oval(158, 236, 84, 158), oval(322, 236, 84, 158));
const horse: Shape = (x, y) => oval(240, 226, 160, 172)(x, y);
export const shapes = [cow, cow, horse];
/** 靠近邊緣的一圈 */
const rim = (shape: Shape): Shape => (x, y) => shape(x, y) && ![[22, 0], [-22, 0], [0, 22], [0, -22]].every(([a, b]) => shape(x + a!, y + b!));
const steps = (n: number) => (random: Random) => {
  const shape = shapes[n]!;
  const inner: Shape = (x, y) => shape(x, y) && !rim(shape)(x, y);
  return [
    { kind: 'rub' as const, tool: 0, say: '沖掉泥巴', color: '#8a5f45', edge: '#6d4734', r: 34, shape },
    { kind: 'pull' as const, tool: 1, say: '夾出小石頭', need: 70, things: scatter(random, inner, 4, 70).map((at) => ({ ...at, r: 16, a: random() * 6 })) },
    { kind: 'rub' as const, tool: 2, say: '削掉過長的角質', color: '#c9a67d', edge: '#a88258', r: 17, shape: patches(random, shape, 13, 46, 74) },
    { kind: 'rub' as const, tool: 3, say: '把邊邊磨平', color: '#ead0a8', edge: '#c9a67d', r: 24, shape: rim(shape) },
    n === 2
      ? { kind: 'tap' as const, tool: 4, say: '釘上新蹄鐵', need: 3, late: true, stay: true, things: [[104, 160], [96, 238], [122, 312], [376, 160], [384, 238], [358, 312]].map(([x, y]) => ({ x: x!, y: y!, r: 18 })) }
      : { kind: 'cover' as const, tool: 5, say: '抹上護蹄膏', color: '#ffe9a8b0', r: 28, stay: true, shape },
  ];
};
export const plan: Plan = {
  tools: ['水柱', '夾子', '削刀', '磨盤', '槌子', '護蹄膏'],
  clients: [{ name: '乳牛', steps: steps(0) }, { name: '黃牛', steps: steps(1) }, { name: '馬', steps: steps(2) }],
  bye: '哞，走起來好輕！',
};
export const rules = care(plan);
