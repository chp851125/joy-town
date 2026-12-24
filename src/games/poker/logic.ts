import { deck, type Card } from '../../game-kit/cards';
import type { Random } from '../../game-kit/random';

/** 五張換牌：押注、留下想要的、換一次牌，照牌型給籌碼 */
export const START = 100;
export const ROUNDS = 12;
export const BET = 10;
/** 倍數是連本金一起算 */
export const hands = [
  { name: '同花大順', pays: 100 },
  { name: '同花順', pays: 40 },
  { name: '四條', pays: 20 },
  { name: '葫蘆', pays: 9 },
  { name: '同花', pays: 6 },
  { name: '順子', pays: 4 },
  { name: '三條', pays: 3 },
  { name: '兩對', pays: 2 },
  { name: '一對（J 以上）', pays: 1 },
] as const;
export interface State { chips: number; round: number; phase: 'deal' | 'hold' | 'done'; cards: Card[]; hand: Card[]; kept: boolean[]; rank: number; gain: number }

export const create = (): State => ({ chips: START, round: 1, phase: 'deal', cards: [], hand: [], kept: [], rank: -1, gain: 0 });
/** 回傳 hands 的索引，沒有牌型是 -1 */
export const evaluate = (hand: Card[]) => {
  const ranks = hand.map((x) => x.rank).sort((a, b) => a - b);
  const counts = [...new Set(ranks)].map((x) => ranks.filter((y) => y === x).length).sort((a, b) => b - a);
  const flush = hand.every((x) => x.suit === hand[0]!.suit);
  const royal = ranks.join() === '1,10,11,12,13';
  const straight = royal || (counts.length === 5 && ranks[4]! - ranks[0]! === 4);
  if (flush && royal) return 0;
  if (flush && straight) return 1;
  if (counts[0] === 4) return 2;
  if (counts[0] === 3 && counts[1] === 2) return 3;
  if (flush) return 4;
  if (straight) return 5;
  if (counts[0] === 3) return 6;
  if (counts[0] === 2 && counts[1] === 2) return 7;
  return ranks.some((x, i) => x === ranks[i + 1] && (x === 1 || x > 10)) ? 8 : -1;
};
export const deal = (s: State, random: Random) => {
  s.cards = deck(random, 52, 4, true);
  s.hand = s.cards.splice(0, 5);
  s.kept = Array<boolean>(5).fill(false);
  s.chips -= BET;
  s.phase = 'hold';
  s.rank = -1;
  s.gain = 0;
};
export const swap = (s: State) => {
  s.hand = s.hand.map((card, i) => (s.kept[i] ? card : s.cards.pop()!));
  s.rank = evaluate(s.hand);
  s.gain = s.rank < 0 ? 0 : hands[s.rank]!.pays * BET;
  s.chips += s.gain;
  s.phase = 'done';
};
/** 新手提示：該留哪幾張 */
export const advise = (hand: Card[]) => {
  if ([0, 1, 3, 4, 5].includes(evaluate(hand))) return hand.map(() => true);
  const same = hand.map((x) => hand.filter((y) => y.rank === x.rank).length > 1);
  if (same.some(Boolean)) return same;
  for (let suit = 0; suit < 4; suit++) if (hand.filter((x) => x.suit === suit).length === 4) return hand.map((x) => x.suit === suit);
  return hand.map((x) => x.rank === 1 || x.rank > 10);
};
export const isOver = (s: State) => s.phase === 'done' && (s.round >= ROUNDS || s.chips < BET);
