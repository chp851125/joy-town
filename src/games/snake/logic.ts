import { steps, type Direction } from '../../game-kit/pen';
import { pick, type Random } from '../../game-kit/random';

export const [W, H] = [20, 13];
export interface State { body: number[]; way: Direction; turns: Direction[]; apple: number; bonus: number; bonusTime: number; timer: number; score: number; eaten: number; over: boolean }
const free = (s: State) => Array.from({ length: W * H }, (_, i) => i).filter((i) => !s.body.includes(i) && i !== s.apple && i !== s.bonus);
export const create = (random: Random): State => {
  const start = 6 * W + 6;
  const s: State = { body: [start, start - 1, start - 2], way: 'right', turns: [], apple: -1, bonus: -1, bonusTime: 0, timer: 0, score: 0, eaten: 0, over: false };
  s.apple = pick(free(s), random);
  return s;
};
/** 連按兩個方向都會記住；不能直接往後轉 */
export const turn = (s: State, way: Direction) => {
  const last = s.turns.at(-1) ?? s.way;
  const [a, b] = [steps[last], steps[way]];
  if (s.turns.length >= 2 || a[0] + b[0] === 0 && a[1] + b[1] === 0 || last === way) return false;
  s.turns.push(way);
  return true;
};
export const pace = (s: State) => Math.max(0.075, 0.17 - s.eaten * 0.0025);
export const step = (s: State, dt: number, random: Random): 'eat' | 'bonus' | 'crash' | undefined => {
  if (s.over) return undefined;
  if (s.bonus >= 0 && (s.bonusTime -= dt) <= 0) s.bonus = -1;
  if ((s.timer += dt) < pace(s)) return undefined;
  s.timer = 0;
  s.way = s.turns.shift() ?? s.way;
  const [dx, dy] = steps[s.way];
  const [x, y] = [(s.body[0]! % W) + dx, Math.floor(s.body[0]! / W) + dy];
  const head = y * W + x;
  if (x < 0 || y < 0 || x >= W || y >= H || s.body.slice(0, -1).includes(head)) {
    s.over = true;
    return 'crash';
  }
  s.body.unshift(head);
  if (head === s.bonus) {
    s.bonus = -1;
    s.score += 50;
    s.body.pop();
    return 'bonus';
  }
  if (head !== s.apple) {
    s.body.pop();
    return undefined;
  }
  s.eaten++;
  s.score += 10;
  const cells = free(s);
  if (!cells.length) s.over = true;
  else s.apple = pick(cells, random);
  /* 每五顆蘋果出現一顆限時星星 */
  if (s.eaten % 5 === 0 && cells.length > 1) {
    s.bonus = pick(cells.filter((i) => i !== s.apple), random);
    s.bonusTime = 6;
  }
  return 'eat';
};
