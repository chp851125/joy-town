import type { Card } from '../../game-kit/cards';
import type { Random } from '../../game-kit/random';
import { dealHands, follow, highest, lowest, order, winner, type Play } from '../../game-kit/tricks';

/** 玩家和上面的電腦一隊。先喊要吃幾墩，黑桃是王牌。 */
export const GOAL = 200;
export const MAX_ROUNDS = 6;
export interface State {
  phase: 'bid' | 'play' | 'round' | 'over';
  hands: Card[][];
  trick: Play[];
  turn: number;
  bids: number[];
  won: number[];
  /** 我們、他們 */
  totals: [number, number];
  broken: boolean;
  rounds: number;
}
export const create = (random: Random): State => ({ phase: 'bid', hands: dealHands(random), trick: [], turn: 0, bids: [], won: [0, 0, 0, 0], totals: [0, 0], broken: false, rounds: 1 });
export const nextRound = (s: State, random: Random) => Object.assign(s, { ...create(random), totals: s.totals, rounds: s.rounds + 1 });

/** 估計這手牌大概能吃幾墩 */
export const estimate = (hand: Card[]) => {
  let sum = 0;
  for (let suit = 0; suit < 4; suit++) {
    const cards = hand.filter((x) => x.suit === suit);
    if (suit === 0) sum += cards.filter((x) => order(x) >= 12).length + Math.max(0, cards.length - 3) * 0.7;
    else sum += cards.reduce((n, x) => n + (order(x) === 14 ? 0.95 : order(x) === 13 && cards.length > 1 ? 0.6 : 0), 0);
  }
  return Math.max(1, Math.round(sum));
};
export const bid = (s: State, count: number) => {
  if (s.phase !== 'bid') return;
  s.bids = [count, ...s.hands.slice(1).map(estimate)];
  s.phase = 'play';
};
export const legal = (s: State, who: number) => {
  const cards = follow(s.hands[who]!, s.trick);
  if (s.trick.length || s.broken) return cards;
  const others = cards.filter((x) => x.suit !== 0);
  return others.length ? others : cards;
};
export const think = (s: State, who: number): Card => {
  const cards = legal(s, who);
  const mate = (who + 2) % 4;
  const enough = s.won[who]! + s.won[mate]! >= s.bids[who]! + s.bids[mate]!;
  if (!s.trick.length) {
    const ace = cards.find((x) => x.rank === 1 && x.suit);
    return !enough && ace ? ace : lowest(cards);
  }
  const best = winner(s.trick, 0);
  const wins = cards.filter((card) => winner([...s.trick, { who, card }], 0).who === who);
  /* 隊友已經會吃到，或自己吃不到，就出最小的非王牌 */
  const plain = cards.filter((x) => x.suit !== 0);
  if (!wins.length || enough || (best.who === mate && s.trick.length >= 2)) return lowest(plain.length ? plain : cards);
  return s.trick.length === 3 ? lowest(wins) : highest(wins);
};
export const play = (s: State, card: Card) => {
  if (s.phase !== 'play' || s.trick.length === 4 || !legal(s, s.turn).some((x) => x.id === card.id)) return false;
  s.hands[s.turn] = s.hands[s.turn]!.filter((x) => x.id !== card.id);
  s.trick.push({ who: s.turn, card });
  if (card.suit === 0) s.broken = true;
  s.turn = (s.turn + 1) % 4;
  return true;
};
/** 達標：每墩 10 分，多吃的每墩 1 分；沒達標倒扣 */
export const teamPoints = (want: number, got: number) => (got >= want ? want * 10 + got - want : -want * 10);
export const collect = (s: State) => {
  const who = winner(s.trick, 0).who;
  s.won[who]!++;
  s.trick = [];
  s.turn = who;
  if (!s.hands[0]!.length) {
    for (const team of [0, 1] as const) s.totals[team] += teamPoints(s.bids[team]! + s.bids[team + 2]!, s.won[team]! + s.won[team + 2]!);
    s.phase = Math.max(...s.totals) >= GOAL || s.rounds >= MAX_ROUNDS ? 'over' : 'round';
  }
  return { who };
};
