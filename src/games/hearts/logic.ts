import type { Card } from '../../game-kit/cards';
import type { Random } from '../../game-kit/random';
import { dealHands, follow, highest, lowest, order, sortHand, winner, type Play } from '../../game-kit/tricks';

/** 有人到這個分數就結束，分數最低的人贏 */
export const LIMIT = 50;
export interface State {
  phase: 'pass' | 'play' | 'round' | 'over';
  hands: Card[][];
  trick: Play[];
  turn: number;
  /** 紅心出現過了，才能拿紅心帶頭 */
  broken: boolean;
  points: number[];
  totals: number[];
  chosen: number[];
  rounds: number;
}
export const isQueen = (card: Card) => card.suit === 0 && card.rank === 12;
export const worth = (card: Card) => (card.suit === 1 ? 1 : isQueen(card) ? 13 : 0);
const isStart = (card: Card) => card.suit === 2 && card.rank === 2;

export const create = (random: Random): State => ({ phase: 'pass', hands: dealHands(random), trick: [], turn: 0, broken: false, points: [0, 0, 0, 0], totals: [0, 0, 0, 0], chosen: [], rounds: 1 });
export const nextRound = (s: State, random: Random) => Object.assign(s, { ...create(random), totals: s.totals, rounds: s.rounds + 1 });

export const legal = (s: State, who: number): Card[] => {
  const hand = s.hands[who]!;
  const start = hand.find(isStart);
  if (start) return [start];
  let cards = follow(hand, s.trick);
  if (!s.trick.length && !s.broken) cards = cards.filter((x) => x.suit !== 1);
  /* 第一墩不能丟分數牌，除非手上只有分數牌 */
  if (hand.length === 13) cards = cards.filter((x) => !worth(x) || x.suit === s.trick[0]?.card.suit);
  return cards.length ? cards : follow(hand, s.trick);
};
/** 傳牌時電腦最想丟掉的三張 */
const unwanted = (hand: Card[]) => [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, 3);
const danger = (card: Card) => (isQueen(card) ? 40 : card.suit === 0 && order(card) > 12 ? 30 : order(card) + (card.suit === 1 ? 6 : 0));

/** 每人把三張牌傳給左邊 */
export const pass = (s: State) => {
  if (s.phase !== 'pass' || s.chosen.length !== 3) return false;
  const gifts = s.hands.map((hand, i) => (i ? unwanted(hand) : hand.filter((x) => s.chosen.includes(x.id))));
  s.hands = s.hands.map((hand, i) => sortHand([...hand.filter((x) => !gifts[i]!.includes(x)), ...gifts[(i + 3) % 4]!]));
  s.phase = 'play';
  s.turn = s.hands.findIndex((hand) => hand.some(isStart));
  return true;
};
export const think = (s: State, who: number): Card => {
  const cards = legal(s, who);
  if (!s.trick.length) return lowest(cards);
  const suit = s.trick[0]!.card.suit;
  if (cards[0]!.suit !== suit) return cards.reduce((a, b) => (danger(b) > danger(a) ? b : a));
  const top = order(winner(s.trick).card);
  const under = cards.filter((x) => order(x) < top);
  if (under.length) return under.find(isQueen) ?? highest(under);
  /* 躲不掉時，最後一家用最大的吃，其他人出最小的賭一把 */
  const safe = cards.filter((x) => !isQueen(x));
  if (!safe.length) return cards[0]!;
  return s.trick.length === 3 ? highest(safe) : lowest(safe);
};
export const play = (s: State, card: Card) => {
  if (s.phase !== 'play' || s.trick.length === 4 || !legal(s, s.turn).some((x) => x.id === card.id)) return false;
  s.hands[s.turn] = s.hands[s.turn]!.filter((x) => x.id !== card.id);
  s.trick.push({ who: s.turn, card });
  if (card.suit === 1) s.broken = true;
  s.turn = (s.turn + 1) % 4;
  return true;
};
/** 四張都出了，結算這一墩 */
export const collect = (s: State) => {
  const who = winner(s.trick).who;
  const gain = s.trick.reduce((sum, x) => sum + worth(x.card), 0);
  s.points[who]! += gain;
  s.trick = [];
  s.turn = who;
  if (!s.hands[0]!.length) {
    /* 全拿 26 分就反過來，其他人各加 26 */
    const moon = s.points.indexOf(26);
    if (moon >= 0) s.points = s.points.map((_, i) => (i === moon ? 0 : 26));
    s.totals = s.totals.map((x, i) => x + s.points[i]!);
    s.phase = s.totals.some((x) => x >= LIMIT) ? 'over' : 'round';
  }
  return { who, gain };
};
export const place = (s: State) => 1 + s.totals.filter((x) => x < s.totals[0]!).length;
export const finalScore = (s: State) => Math.max(0, 100 - s.totals[0]!) + [100, 50, 20, 0][place(s) - 1]!;
