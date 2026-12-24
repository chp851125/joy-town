import { deal as dealCards, isOpen, type Place, type State } from '../../game-kit/pick-cards';
import type { Random } from '../../game-kit/random';

/** 七層金字塔，兩張加起來 13 就能消掉，K 自己就是 13 */
export const places: Place[] = [];
for (let row = 0; row < 7; row++)
  for (let i = 0; i <= row; i++) {
    const at = places.length;
    places.push({ x: 292 - row * 33 + i * 66, y: 14 + row * 44, blockers: row < 6 ? [at + row + 1, at + row + 2] : [] });
  }
/** 除了桌上的牌，翻開的牌也能配對，用這個編號代表 */
export const WASTE = 100;
/** 發牌堆可以重洗幾次 */
export const REDEALS = 2;
export interface Pyramid extends State { redeals: number }

export const create = (random: Random): Pyramid => ({ ...dealCards(places, random, false), redeals: REDEALS });
export const cardAt = (s: State, i: number) => (i === WASTE ? s.waste.at(-1) : isOpen(s, i) ? s.cards[i] : undefined) ?? undefined;
const remove = (s: State, i: number) => {
  if (i === WASTE) s.waste.pop();
  else s.cards[i] = null;
};
/** 選一張牌；湊成 13 回傳消掉的張數 */
export const choose = (s: State, i: number): number => {
  const card = cardAt(s, i);
  if (!card) return 0;
  if (card.rank === 13) {
    remove(s, i);
    s.picked = -1;
    s.score += 10;
    return 1;
  }
  const other = s.picked >= 0 && s.picked !== i ? cardAt(s, s.picked) : undefined;
  if (other && other.rank + card.rank === 13) {
    remove(s, i);
    remove(s, s.picked);
    s.picked = -1;
    s.score += 20;
    return 2;
  }
  s.picked = s.picked === i ? -1 : i;
  return 0;
};
export const draw = (s: Pyramid) => {
  s.picked = -1;
  const card = s.stock.pop();
  if (card) s.waste.push(card);
  else if (s.redeals && s.waste.length) {
    s.redeals--;
    s.stock = s.waste.splice(0).reverse();
  } else return false;
  return true;
};
export const pairs = (s: State): number[][] => {
  const open = [...s.cards.keys(), WASTE].filter((i) => cardAt(s, i));
  return open.flatMap((a, n) => (cardAt(s, a)!.rank === 13 ? [[a]] : open.slice(n + 1).filter((b) => cardAt(s, a)!.rank + cardAt(s, b)!.rank === 13).map((b) => [a, b])));
};
