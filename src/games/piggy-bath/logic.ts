import { care, either, oval, patches, scatter, type Plan } from '../../game-kit/care';
import type { Random } from '../../game-kit/random';

export const body = either(oval(240, 276, 172, 146), oval(240, 176, 112, 96));
/** 泥巴不會蓋到臉 */
const face = oval(240, 188, 92, 58);
const steps = (burrs: number) => (random: Random) => [
  { kind: 'pull' as const, tool: 0, say: '拿掉黏在身上的刺球', need: 80, things: scatter(random, oval(240, 300, 130, 90), burrs, 60).map((at) => ({ ...at, r: 17, a: random() * 6 })) },
  { kind: 'rub' as const, tool: 1, say: '沖掉泥巴', color: '#8a5f45', edge: '#6d4734', r: 30, shape: patches(random, (x, y) => body(x, y) && !face(x, y), 13, 34, 62) },
  { kind: 'cover' as const, tool: 2, say: '全身抹滿泡泡', color: '#fff4fb', edge: '#f3bcd6', r: 30, shape: body },
  { kind: 'rub' as const, tool: 1, say: '把泡泡沖乾淨', color: '#e9fbff', edge: '#a9d9ee', r: 36, late: true, shape: body },
  { kind: 'rub' as const, tool: 3, say: '擦乾水滴', color: '#8fd8f5', edge: '#5cb8e0', r: 28, late: true, shape: either(...scatter(random, body, 16, 46).map((at) => oval(at.x, at.y, 12, 16))) },
  { kind: 'tap' as const, tool: 4, say: '拍上爽身粉', need: 2, late: true, stay: true, things: [[150, 300], [240, 350], [330, 300]].map(([x, y]) => ({ x: x!, y: y!, r: 34 })) },
];
export const plan: Plan = {
  tools: ['夾子', '水管', '肥皂', '毛巾', '粉撲'],
  clients: [{ name: '小豬', steps: steps(3) }, { name: '花花豬', steps: steps(5) }, { name: '黑毛豬', steps: steps(6) }],
  bye: '香香的，想再滾一次！',
};
export const rules = care(plan);
