import { deck, type Card } from './cards';
import type { Random } from './random';

/** 傷心小棧和黑桃王共用的吃墩規則。0 是玩家，1、2、3 依序是左、上、右的電腦。 */
export interface Play { who: number; card: Card }
export const sortHand = (hand: Card[]) => hand.sort((a, b) => a.suit - b.suit || order(a) - order(b));
/** A 最大 */
export const order = (card: Card) => (card.rank === 1 ? 14 : card.rank);
export const dealHands = (random: Random) => {
  const cards = deck(random, 52, 4, true);
  return [0, 1, 2, 3].map((i) => sortHand(cards.slice(i * 13, i * 13 + 13)));
};
export const follow = (hand: Card[], trick: Play[]) => {
  const same = trick.length ? hand.filter((x) => x.suit === trick[0]!.card.suit) : [];
  return same.length ? same : hand;
};
/** trump 是王牌花色，沒有就傳 -1 */
export const winner = (trick: Play[], trump = -1) =>
  trick.reduce((best, x) => {
    const beats = x.card.suit === best.card.suit ? order(x.card) > order(best.card) : x.card.suit === trump;
    return beats ? x : best;
  });
export const lowest = (cards: Card[]) => cards.reduce((a, b) => (order(b) < order(a) ? b : a));
export const highest = (cards: Card[]) => cards.reduce((a, b) => (order(b) > order(a) ? b : a));
