import { deck, isRed } from '../../game-kit/cards';
import type { Rules } from '../../game-kit/patience';

/** 0 發牌堆，1 翻開的牌，2 到 5 收牌區，6 到 12 七個欄位 */
export const rules: Rules = {
  targets: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  goals: [2, 3, 4, 5],
  deal(random) {
    const cards = deck(random);
    const columns = Array.from({ length: 7 }, (_, i) => {
      const pile = cards.splice(0, i + 1);
      pile.at(-1)!.up = true;
      return pile;
    });
    return [cards, [], [], [], [], [], ...columns];
  },
  canPick: (piles, from, index) => (from === 0 ? false : from < 6 ? index === piles[from]!.length - 1 : piles[from]![index]!.up),
  canDrop(piles, cards, _, to) {
    const card = cards[0]!;
    const top = piles[to]!.at(-1);
    if (to < 2) return false;
    if (to < 6) return cards.length === 1 && (top ? top.suit === card.suit && top.rank === card.rank - 1 : card.rank === 1);
    return top ? top.up && isRed(top) !== isRed(card) && top.rank === card.rank + 1 : card.rank === 13;
  },
  tap(piles, pile) {
    if (pile !== 0) return false;
    const card = piles[0]!.pop();
    if (card) piles[1]!.push({ ...card, up: true });
    else if (piles[1]!.length) piles[0] = piles[1]!.splice(0).reverse().map((x) => ({ ...x, up: false }));
    else return false;
    return true;
  },
  settle(piles) {
    for (const pile of piles.slice(6)) if (pile.length) pile.at(-1)!.up = true;
  },
  isWon: (piles) => piles.slice(2, 6).every((x) => x.length === 13),
};
