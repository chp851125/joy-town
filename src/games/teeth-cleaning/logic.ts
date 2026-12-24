import { care, either, patches, rect, type Plan, type Shape } from '../../game-kit/care';
import { pick, shuffle, type Random } from '../../game-kit/random';

/** 上排五顆、下排五顆 */
export const teeth = Array.from({ length: 10 }, (_, i) => ({ x: 68 + (i % 5) * 69, y: i < 5 ? 96 : 280, w: 65, h: 106 }));
export const mouth: Shape = either(...teeth.map((x) => rect(x.x + 2, x.y + 2, x.w - 4, x.h - 4)));
const steps = (cavities: number) => (random: Random) => {
  const order = shuffle(teeth.map((_, i) => i), random);
  return [
    { kind: 'hold' as const, tool: 0, say: '震掉牙結石', need: 0.55, things: order.slice(0, 7).map((i) => ({ x: teeth[i]!.x + 18 + random() * 30, y: i < 5 ? 112 : 370, r: 17, look: i < 5 ? 0 : 1 })) },
    { kind: 'pull' as const, tool: 1, say: '拔出卡住的菜', need: 80, things: shuffle([1, 2, 3, 4, 6, 7, 8, 9], random).slice(0, 4).map((i) => ({ x: teeth[i]!.x - 2, y: i < 5 ? 168 : 316, r: 16, look: pick([0, 1, 2], random) })) },
    { kind: 'rub' as const, tool: 2, say: '刷掉黃牙垢', color: '#ffe08a', edge: '#e8bd55', r: 24, shape: patches(random, mouth, 9, 34, 60) },
    { kind: 'cover' as const, tool: 2, say: '把牙膏刷滿', color: '#dff6ff', edge: '#a9d9ee', r: 30, shape: mouth },
    { kind: 'rub' as const, tool: 3, say: '沖掉泡泡', color: '#e9fbff', edge: '#a9d9ee', r: 34, late: true, shape: mouth },
    ...(cavities ? [{ kind: 'hold' as const, tool: 4, say: '補好蛀牙', need: 1, things: order.slice(0, cavities).map((i) => ({ x: teeth[i]!.x + 32, y: teeth[i]!.y + 52, r: 20 })) }] : []),
  ];
};
export const plan: Plan = {
  tools: ['洗牙機', '夾子', '牙刷', '水柱', '補牙棒'],
  clients: [{ name: '河馬', steps: steps(0) }, { name: '鱷魚', steps: steps(2) }, { name: '粉紅河馬', steps: steps(3) }],
  bye: '啊，涼涼的！',
};
export const rules = care(plan);
