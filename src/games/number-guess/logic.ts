import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { shuffle, type Random } from '../../game-kit/random';

/** 1A2B：四個不重複的數字。A 是數字和位置都對，B 是數字對、位置不對。 */
export const chances = [10, 9, 8, 7, 7];
export interface Guess { digits: number[]; a: number; b: number }
export interface State { score: number; over: boolean; round: number; answer: number[]; list: Guess[]; typing: number[]; memo: number[]; wait: number; won: boolean; used: number[] }
export const check = (answer: number[], digits: number[]) => {
  const a = digits.filter((d, i) => answer[i] === d).length;
  return { a, b: digits.filter((d) => answer.includes(d)).length - a };
};
const deal = (round: number, random: Random) => ({ round, answer: shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], random).slice(0, 4), list: [] as Guess[], typing: [] as number[], memo: Array<number>(10).fill(0), wait: 0, won: false });
/** 第幾個按鈕是哪個數字 */
export const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
/** 筆記表的位置 */
export const memoAt = (digit: number) => ({ x: 316 + (digit % 2) * 74, y: 76 + Math.floor(digit / 2) * 62, w: 66, h: 54 });
const send = (s: State): Cue[] => {
  if (s.typing.length < 4) return [['bad', '要填滿四個數字', 160, 240]];
  const r = check(s.answer, s.typing);
  s.list.push({ digits: s.typing, ...r });
  s.typing = [];
  if (r.a === 4) {
    const won = 50 + (chances[s.round]! - s.list.length) * 15 + s.round * 20;
    s.score += won;
    s.used.push(s.list.length);
    Object.assign(s, { wait: 1.8, won: true });
    return [['great', `猜中了 +${won}`, 160, 200]];
  }
  if (s.list.length >= chances[s.round]!) {
    s.wait = 2.4;
    return [['bad', `答案是 ${s.answer.join('')}`, 200, 200]];
  }
  return [[r.a + r.b > 2 ? 'good' : 'pop', `${r.a}A${r.b}B`, 160, 200]];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, used: [], ...deal(0, random) }),
  choose(s, tool) {
    if (s.wait > 0) return [];
    if (tool === 10) s.typing.pop();
    else if (tool === 11) return send(s);
    else {
      const d = keys[tool]!;
      if (s.typing.length < 4 && !s.typing.includes(d)) s.typing.push(d);
    }
    return [];
  },
  space: (s) => (s.wait > 0 ? [] : send(s)),
  down(s, at) {
    const d = s.memo.findIndex((_, i) => {
      const r = memoAt(i);
      return at.x > r.x && at.x < r.x + r.w && at.y > r.y && at.y < r.y + r.h;
    });
    if (d < 0) return [];
    s.memo[d] = (s.memo[d]! + 1) % 3;
    return [['tap']];
  },
  step(s, dt, random) {
    if (s.wait <= 0 || (s.wait -= dt) > 0) return [];
    if (!s.won || s.round + 1 >= chances.length) s.over = true;
    else Object.assign(s, deal(s.round + 1, random));
    return [];
  },
};
