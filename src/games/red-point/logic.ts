import { deck, isRed, type Card } from '../../game-kit/cards';
import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 撿紅點：湊成十就撿走，10、J、Q、K 撿一樣的，只有紅色算分。兩個人各十二張。 */
export const HALF = 105;
export const worth = (c: Card) => (!isRed(c) ? 0 : c.rank === 1 ? 20 : c.rank > 8 ? 10 : c.rank);
export const fits = (a: Card, b: Card) => (a.rank > 9 ? a.rank === b.rank : a.rank + b.rank === 10);
export const sumOf = (list: Card[]) => list.reduce((n, c) => n + worth(c), 0);
export interface State {
  score: number; over: boolean; deck: Card[]; table: Card[]; hands: [Card[], Card[]]; won: [Card[], Card[]];
  turn: 0 | 1; mode: 'hand' | 'match' | 'flip' | 'show'; held: Card | undefined; wait: number; shown: { card: Card; who: number; took: Card | undefined } | undefined;
}
const order = (list: Card[]) => list.sort((a, b) => a.rank - b.rank || a.suit - b.suit);
const deal = (random: Random) => {
  let cards = deck(random, 52, 4, true);
  /* 桌上一開始就湊得成十的話重洗，不然最後會剩兩張撿不走 */
  while (cards.slice(0, 4).some((a, i) => cards.slice(i + 1, 4).some((b) => fits(a, b)))) cards = deck(random, 52, 4, true);
  return { deck: cards.slice(28), table: cards.slice(0, 4), hands: [order(cards.slice(4, 16)), order(cards.slice(16, 28))] as [Card[], Card[]] };
};
export const options = (s: State, card: Card) => s.table.filter((t) => fits(card, t));
const richest = (list: Card[]) => list.reduce<Card | undefined>((a, b) => (!a || worth(b) > worth(a) ? b : a), undefined);
/** 打出一張：有得撿就撿走，沒有就留在桌上 */
export const drop = (s: State, card: Card, take = richest(options(s, card))) => {
  if (take) {
    s.table = s.table.filter((t) => t !== take);
    s.won[s.turn].push(card, take);
  } else s.table.push(card);
  s.shown = { card, who: s.turn, took: take };
  return take;
};
const cue = (s: State, card: Card, take: Card | undefined): Cue[] => {
  const n = take ? worth(card) + worth(take) : 0;
  return [[take ? (n && !s.turn ? 'good' : 'pop') : 'tap', take ? `${s.turn ? '對方 ' : ''}＋${n}` : '', 240, s.turn ? 80 : 250]];
};
/** 電腦：能撿最多分的先撿，都不能撿就丟最不值錢、也不會幫到別人的 */
export const think = (s: State) => {
  const rate = (c: Card) => {
    const take = richest(options(s, c));
    return take ? 10 + worth(c) + worth(take) : -worth(c) - (c.rank === 9 ? 6 : 0);
  };
  return s.hands[s.turn].reduce((a, b) => (rate(b) > rate(a) ? b : a));
};
const throwCard = (s: State, card: Card, take?: Card) => {
  s.hands[s.turn] = s.hands[s.turn].filter((c) => c !== card);
  const took = drop(s, card, take);
  Object.assign(s, { held: undefined, mode: 'flip', wait: 0.9 });
  s.score = sumOf(s.won[0]);
  return cue(s, card, took);
};
export const handSpot = (i: number) => ({ x: 9 + (i % 6) * 78, y: 296 + Math.floor(i / 6) * 90, w: 72, h: 84 });
export const tableSpot = (i: number) => ({ x: 9 + (i % 8) * 58.5, y: 66 + Math.floor(i / 8) * 72, w: 53, h: 66 });
const hit = (at: { x: number; y: number }, count: number, spot: typeof handSpot) =>
  Array.from({ length: count }, (_, i) => spot(i)).findIndex((b) => at.x >= b.x && at.x <= b.x + b.w && at.y >= b.y && at.y <= b.y + b.h);
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, ...deal(random), won: [[], []], turn: 0, mode: 'hand', held: undefined, wait: 0, shown: undefined }),
  down(s, at) {
    if (s.turn || (s.mode !== 'hand' && s.mode !== 'match')) return [];
    const card = s.hands[0][hit(at, s.hands[0].length, handSpot)];
    if (card) {
      const list = options(s, card);
      /* 不能撿、或撿哪張都一樣時直接打出去 */
      if (list.length < 2 || list.every((t) => worth(t) === worth(list[0]!))) return throwCard(s, card);
      Object.assign(s, { held: card, mode: 'match' });
      return [['tap']];
    }
    const take = s.table[hit(at, s.table.length, tableSpot)];
    if (!s.held || !take) return [];
    return fits(s.held, take) ? throwCard(s, s.held, take) : [['bad', '湊不成十', at.x, at.y]];
  },
  step(s, dt) {
    if (s.mode === 'hand' || s.mode === 'match') {
      if (!s.turn || (s.wait -= dt) > 0) return [];
      return throwCard(s, think(s));
    }
    if ((s.wait -= dt) > 0) return [];
    if (s.mode === 'flip') {
      const card = s.deck.pop()!;
      const took = drop(s, card);
      s.score = sumOf(s.won[0]);
      Object.assign(s, { mode: 'show', wait: 0.9 });
      return cue(s, card, took);
    }
    s.shown = undefined;
    if (!s.hands[0].length && !s.hands[1].length) s.over = true;
    Object.assign(s, { turn: 1 - s.turn, mode: 'hand', wait: 0.7 });
    return [];
  },
};
