import { deck, isRed, type Card } from '../../game-kit/cards';
import type { Piles, Rules } from '../../game-kit/patience';

/** 0 到 3 暫放格，4 到 7 收牌區，8 到 15 八個欄位 */
const follows = (above: Card, below: Card) => isRed(above) !== isRed(below) && above.rank === below.rank + 1;

/** 空格越多，一次能搬的牌越多 */
export const capacity = (piles: Piles, to: number) => {
  const cells = piles.slice(0, 4).filter((x) => !x.length).length;
  const columns = piles.filter((x, i) => i >= 8 && i !== to && !x.length).length;
  return (cells + 1) * 2 ** columns;
};

export const rules: Rules = {
  targets: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1, 2, 3],
  goals: [4, 5, 6, 7],
  deal(random) {
    const cards = deck(random, 52, 4, true);
    return [[], [], [], [], [], [], [], [], ...Array.from({ length: 8 }, (_, i) => cards.filter((_card, j) => j % 8 === i))];
  },
  canPick(piles, from, index) {
    if (from >= 4 && from < 8) return false;
    return piles[from]!.slice(index).every((card, i, run) => !i || follows(run[i - 1]!, card));
  },
  canDrop(piles, cards, _, to) {
    const card = cards[0]!;
    const top = piles[to]!.at(-1);
    if (to < 4) return !top && cards.length === 1;
    if (to < 8) return cards.length === 1 && (top ? top.suit === card.suit && top.rank === card.rank - 1 : card.rank === 1);
    return cards.length <= capacity(piles, to) && (!top || follows(top, card));
  },
  isWon: (piles) => piles.slice(4, 8).every((x) => x.length === 13),
};
