import { deck, type Card } from '../../game-kit/cards';
import type { Random } from '../../game-kit/random';

/**
 * 大老二（台灣玩法）。梅花 3 先出，2 最大，花色是黑桃、紅心、方塊、梅花。
 * 單張、一對、順子、葫蘆、鐵支、同花順；五張的要同一種才能比，鐵支和同花順可以壓任何牌。
 */
export type Kind = 'single' | 'pair' | 'straight' | 'house' | 'four' | 'flush';
export const kindName: Record<Kind, string> = { single: '單張', pair: '一對', straight: '順子', house: '葫蘆', four: '鐵支', flush: '同花順' };
export interface Combo { kind: Kind; cards: Card[]; power: number }
export const ROUNDS = 3;
/** 3 最小、2 最大 */
export const rankOf = (c: Card) => (c.rank + 10) % 13;
export const suitOf = (c: Card) => [3, 2, 0, 1][c.suit]!;
export const powerOf = (c: Card) => rankOf(c) * 4 + suitOf(c);
export const sort = (cards: Card[]) => [...cards].sort((a, b) => powerOf(a) - powerOf(b));
/** 順子：A2345 最小、23456 最大，其他看最大的那張；JQKA2 不算 */
const runs = [[1, 2, 3, 4, 5], ...Array.from({ length: 7 }, (_, i) => [3, 4, 5, 6, 7].map((x) => x + i)), [10, 11, 12, 13, 1], [2, 3, 4, 5, 6]];
export const read = (cards: Card[]): Combo | undefined => {
  const list = sort(cards);
  const big = list.at(-1);
  if (!big) return undefined;
  if (list.length === 1) return { kind: 'single', cards: list, power: powerOf(big) };
  if (list.length === 2) return list[0]!.rank === big.rank ? { kind: 'pair', cards: list, power: powerOf(big) } : undefined;
  if (list.length !== 5) return undefined;
  const groups = [...Map.groupBy(list, (c) => c.rank).values()].sort((a, b) => b.length - a.length);
  if (groups.length === 2) return { kind: groups[0]!.length === 4 ? 'four' : 'house', cards: list, power: rankOf(groups[0]![0]!) };
  if (groups.length !== 5) return undefined;
  const run = runs.findIndex((r) => r.every((x) => list.some((c) => c.rank === x)));
  if (run < 0) return undefined;
  const top = list.find((c) => c.rank === (run === 9 ? 2 : run ? runs[run]![4] : 5))!;
  const same = list.every((c) => c.suit === big.suit);
  return { kind: same ? 'flush' : 'straight', cards: list, power: run * 4 + suitOf(top) };
};
const bomb = (c: Combo) => (c.kind === 'flush' ? 2 : c.kind === 'four' ? 1 : 0);
export const canBeat = (a: Combo, b: Combo | undefined) => {
  if (!b) return true;
  if (bomb(a) !== bomb(b)) return bomb(a) > bomb(b);
  return a.kind === b.kind && a.power > b.power;
};
/** 手上湊得出來的牌型 */
export const combos = (hand: Card[]): Combo[] => {
  const cards = sort(hand);
  const groups = Map.groupBy(cards, (c) => c.rank);
  const found: Card[][] = cards.map((c) => [c]);
  const lists = [...groups.values()];
  for (const g of lists) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) found.push([g[i]!, g[j]!]);
  for (const g of lists) {
    if (g.length > 2) for (const h of lists) if (h !== g && h.length > 1) found.push([...g.slice(0, 3), ...h.slice(0, 2)]);
    if (g.length === 4) for (const c of cards) if (c.rank !== g[0]!.rank) found.push([...g, c]);
  }
  for (const run of runs) {
    const need = run.map((x) => groups.get(x));
    if (need.some((g) => !g)) continue;
    found.push(need.map((g) => g![0]!), need.map((g) => g!.at(-1)!));
    for (let suit = 0; suit < 4; suit++) {
      const same = need.map((g) => g!.find((c) => c.suit === suit));
      if (same.every(Boolean)) found.push(same as Card[]);
    }
  }
  return found.map(read).filter((x): x is Combo => Boolean(x));
};
export interface State {
  hands: Card[][]; turn: number; /** 桌上要壓過的牌 */ last: Combo | undefined; lastBy: number;
  /** 每個人最後做了什麼：出牌或 pass */ shown: (Combo | 'pass' | undefined)[];
  round: number; points: number[]; gains: number[]; first: boolean; phase: 'play' | 'round' | 'over';
}
const deal = (s: State, random: Random) => {
  const all = deck(random, 52, 4, true);
  s.hands = [0, 1, 2, 3].map((i) => sort(all.slice(i * 13, i * 13 + 13)));
  s.turn = s.hands.findIndex((h) => h.some((c) => c.suit === 2 && c.rank === 3));
  Object.assign(s, { last: undefined, lastBy: s.turn, shown: [undefined, undefined, undefined, undefined], first: true, phase: 'play', gains: [0, 0, 0, 0] });
  return s;
};
export const create = (random: Random): State => deal({ hands: [], turn: 0, last: undefined, lastBy: 0, shown: [], round: 1, points: [0, 0, 0, 0], gains: [0, 0, 0, 0], first: true, phase: 'play' }, random);
export const nextRound = (s: State, random: Random) => {
  s.round++;
  deal(s, random);
};
/** 為什麼不能出；可以出就回傳空字串 */
export const why = (s: State, combo: Combo | undefined) => {
  if (!combo) return '這樣不成牌型';
  if (s.first && !combo.cards.some((c) => c.suit === 2 && c.rank === 3)) return '第一手要有梅花 3';
  return canBeat(combo, s.last) ? '' : '壓不過桌上的牌';
};
const next = (s: State) => {
  s.turn = (s.turn + 1) % 4;
  /* 大家都不要，最後出牌的人重新開始 */
  if (s.turn === s.lastBy) {
    s.last = undefined;
    s.shown = [undefined, undefined, undefined, undefined];
  }
};
export const play = (s: State, cards: Card[]) => {
  const combo = read(cards);
  if (!combo || why(s, combo)) return false;
  const who = s.turn;
  s.hands[who] = s.hands[who]!.filter((c) => !cards.some((x) => x.id === c.id));
  s.first = false;
  s.last = combo;
  s.lastBy = who;
  s.shown[who] = combo;
  if (s.hands[who]!.length) {
    next(s);
    return true;
  }
  /* 剩十張以上算兩倍 */
  s.hands.forEach((h, i) => {
    const pay = h.length * (h.length >= 10 ? 2 : 1);
    s.gains[i]! -= pay;
    s.gains[who]! += pay;
  });
  s.gains.forEach((g, i) => (s.points[i]! += g));
  s.phase = s.round >= ROUNDS ? 'over' : 'round';
  return true;
};
export const pass = (s: State) => {
  if (!s.last) return false;
  s.shown[s.turn] = 'pass';
  next(s);
  return true;
};
/** 電腦：小的先出，2 和炸彈留到後面；有人快出完時就不留了 */
export const think = (s: State): Card[] | undefined => {
  const hand = s.hands[s.turn]!;
  const danger = Math.min(...s.hands.filter((_, i) => i !== s.turn).map((h) => h.length));
  const list = combos(hand).filter((c) => !why(s, c));
  if (!list.length) return undefined;
  const groups = Map.groupBy(hand, (c) => c.rank);
  const cost = (c: Combo) => {
    let sum = c.cards.reduce((a, x) => a + rankOf(x), 0) / c.cards.length;
    /* 拆掉對子或三張比較可惜 */
    for (const rank of new Set(c.cards.map((x) => x.rank))) {
      const [used, have] = [c.cards.filter((x) => x.rank === rank).length, groups.get(rank)!.length];
      if (used < have) sum += 3;
    }
    if (c.cards.some((x) => x.rank === 2)) sum += 5;
    return sum + bomb(c) * 9 - (s.last ? 0 : c.cards.length * 1.6);
  };
  if (s.last?.kind === 'single' && danger === 1) return list.sort((a, b) => b.power - a.power)[0]!.cards;
  if (!s.last && danger === 1) {
    const many = list.filter((c) => c.kind !== 'single');
    if (many.length) return many.sort((a, b) => cost(a) - cost(b))[0]!.cards;
    return list.sort((a, b) => b.power - a.power)[0]!.cards;
  }
  const best = list.sort((a, b) => cost(a) - cost(b))[0]!;
  if (best.cards.length === hand.length) return best.cards;
  return s.last && danger > 4 && cost(best) > 14 ? undefined : best.cards;
};
/** 輸贏加上底分，才不會出現負分 */
export const finalScore = (s: State) => Math.max(0, 100 + s.points[0]! * 2);
export const place = (s: State) => 1 + s.points.filter((x) => x > s.points[0]!).length;
