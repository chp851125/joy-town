import { int, type Random } from '../../game-kit/random';

/** 做蛋糕。訂單只給你看幾秒，記住之後憑印象做出來。 */
export const parts = [
  { name: '盤子', options: ['圓盤', '方盤', '花邊盤'] },
  { name: '蛋糕', options: ['原味', '巧克力', '抹茶', '草莓'] },
  { name: '奶油', options: ['白色', '粉紅', '藍莓', '檸檬'] },
  { name: '花樣', options: ['沒有', '波浪', '點點', '條紋'] },
  { name: '頂端', options: ['草莓', '蠟燭', '星星', '櫻桃'] },
] as const;
export type Cake = number[];
export const ROUNDS = 8;
export interface State { order: Cake; mine: Cake; part: number; phase: 'look' | 'make' | 'check'; t: number; round: number; score: number; layers: number; results: boolean[]; peeks: number; perfect: number }
export const lookTime = (round: number) => Math.max(1.6, 4.2 - round * 0.35);
const order = (random: Random) => parts.map((p) => int(0, p.options.length - 1, random));
export const create = (random: Random): State => ({ order: order(random), mine: [], part: 0, phase: 'look', t: lookTime(1), round: 1, score: 0, layers: 1, results: [], peeks: 3, perfect: 0 });
export const choose = (s: State, option: number) => {
  if (s.phase !== 'make' || option < 0 || option >= parts[s.part]!.options.length) return false;
  s.mine[s.part] = option;
  if (++s.part < parts.length) return true;
  s.results = s.order.map((x, i) => x === s.mine[i]);
  const right = s.results.filter(Boolean).length;
  const all = right === parts.length;
  if (all) s.perfect++;
  s.score += right * 10 + (all ? 50 + Math.max(0, Math.round(15 - s.t)) * 2 : 0);
  s.phase = 'check';
  s.t = 2.2;
  return true;
};
export const back = (s: State) => {
  if (s.phase !== 'make' || !s.part) return false;
  s.part--;
  s.mine.pop();
  return true;
};
export const peek = (s: State) => {
  if (s.phase !== 'make' || !s.peeks) return false;
  s.peeks--;
  s.phase = 'look';
  s.t = 1.2;
  return true;
};
/** 全部做完回傳 true */
export const step = (s: State, dt: number, random: Random) => {
  if (s.phase === 'make') {
    s.t += dt;
    return false;
  }
  if ((s.t -= dt) > 0) return false;
  if (s.phase === 'look') {
    s.phase = 'make';
    s.t = 0;
    return false;
  }
  if (s.round >= ROUNDS) return true;
  s.round++;
  Object.assign(s, { order: order(random), mine: [], part: 0, phase: 'look', t: lookTime(s.round), results: [] });
  return false;
};
