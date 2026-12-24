import { deck } from '../../game-kit/cards';
import type { Rules } from '../../game-kit/patience';

/** 0 到 9 十個欄位，10 發牌堆，11 收好的整串 */
export const spider = (suits: 1 | 2 | 4): Rules => ({
  targets: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  goals: [11],
  deal(random) {
    const cards = deck(random, 104, suits);
    const columns = Array.from({ length: 10 }, (_, i) => {
      const pile = cards.splice(0, i < 4 ? 6 : 5);
      pile.at(-1)!.up = true;
      return pile;
    });
    return [...columns, cards, []];
  },
  canPick: (piles, from, index) =>
    from < 10 && piles[from]!.slice(index).every((card, i, run) => card.up && (!i || (run[i - 1]!.suit === card.suit && run[i - 1]!.rank === card.rank + 1))),
  canDrop: (piles, cards, _, to) => to < 10 && (!piles[to]!.length || piles[to]!.at(-1)!.rank === cards[0]!.rank + 1),
  tap(piles, pile) {
    if (pile !== 10 || !piles[10]!.length) return false;
    for (let i = 0; i < 10; i++) {
      const card = piles[10]!.pop();
      if (card) piles[i]!.push({ ...card, up: true });
    }
    return true;
  },
  /** K 到 A 同花色排好就收走 */
  settle(piles) {
    for (const pile of piles.slice(0, 10)) {
      const run = pile.slice(-13);
      if (run.length === 13 && run.every((card, i) => card.up && card.rank === 13 - i && card.suit === run[0]!.suit)) piles[11]!.push(...pile.splice(-13));
      if (pile.length) pile.at(-1)!.up = true;
    }
  },
  isWon: (piles) => piles[11]!.length === 104,
});
