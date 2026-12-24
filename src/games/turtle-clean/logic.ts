import { care, oval, patches, scatter, type Plan } from '../../game-kit/care';
import type { Random } from '../../game-kit/random';

export const shell = oval(240, 246, 178, 160);
const inner = oval(240, 246, 156, 138);
const steps = (count: number, lines: number) => (random: Random) => [
  ...(lines ? [{ kind: 'pull' as const, tool: 0, say: '拉掉纏住的漁網', need: 110, things: scatter(random, oval(240, 246, 120, 100), lines, 80).map((at) => ({ ...at, r: 34, a: random() * 3 })) }] : []),
  { kind: 'rub' as const, tool: 1, say: '刷掉海藻', color: '#5fae62', edge: '#3f8a48', r: 22, shape: patches(random, shell, 9, 32, 56) },
  { kind: 'hold' as const, tool: 2, say: '撬開藤壺', need: 0.6, things: scatter(random, inner, count, 52).map((at) => ({ ...at, r: 15 + random() * 11, a: random() * 6 })) },
  { kind: 'rub' as const, tool: 3, say: '沖掉白色痕跡', color: '#f1ead8', edge: '#d3c7a8', r: 32, shape: patches(random, shell, 8, 26, 46) },
  { kind: 'cover' as const, tool: 4, say: '擦亮龜殼', color: '#ffffff55', r: 32, stay: true, shape: shell },
];
export const plan: Plan = {
  tools: ['夾子', '刷子', '鏟子', '水柱', '軟布'],
  clients: [{ name: '小海龜', steps: steps(7, 0) }, { name: '綠蠵龜', steps: steps(10, 2) }, { name: '龜爺爺', steps: steps(14, 3) }],
  bye: '龜殼輕了三公斤！',
};
export const rules = care(plan);
