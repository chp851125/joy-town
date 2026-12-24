import { deck, type Card } from './cards';
import type { Random } from './random';

/** 金字塔、三峰、高爾夫共用：桌上的牌要等壓住它的都拿走，才能點 */
export interface Place { x: number; y: number; /** 壓在上面的牌 */ blockers: number[] }
export interface State {
  places: Place[];
  /** 拿走後是 null */
  cards: (Card | null)[];
  stock: Card[];
  waste: Card[];
  picked: number;
  streak: number;
  score: number;
}
export const deal = (places: Place[], random: Random, open: boolean): State => {
  const cards = deck(random, 52, 4, true);
  const table = cards.splice(0, places.length);
  return { places, cards: table, stock: cards, waste: open ? [cards.pop()!] : [], picked: -1, streak: 0, score: 0 };
};
export const isOpen = (s: State, i: number) => Boolean(s.cards[i]) && s.places[i]!.blockers.every((b) => !s.cards[b]);
export const left = (s: State) => s.cards.filter(Boolean).length;
export const draw = (s: State) => {
  const card = s.stock.pop();
  if (!card) return false;
  s.waste.push(card);
  s.streak = 0;
  s.picked = -1;
  return true;
};

/** 點數差一就能接，A 和 K 也算相鄰 */
export const isNext = (a: number, b: number) => [1, 12].includes(Math.abs(a - b));
export const chain = (s: State, i: number) => {
  if (!isOpen(s, i) || !isNext(s.cards[i]!.rank, s.waste.at(-1)!.rank)) return 0;
  s.waste.push(s.cards[i]!);
  s.cards[i] = null;
  s.streak++;
  const points = s.streak * 10;
  s.score += points;
  return points;
};
export const chainMoves = (s: State) => s.cards.flatMap((card, i) => (card && isOpen(s, i) && isNext(card.rank, s.waste.at(-1)!.rank) ? [i] : []));
