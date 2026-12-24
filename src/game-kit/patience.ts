import type { Card } from './cards';
import type { Random } from './random';

/** 接龍類共用的規則外殼：牌堆、搬牌、復原和提示。各款只要寫自己的 Rules。 */
export type Piles = Card[][];
export interface Move { from: number; index: number; to: number }
export interface Rules {
  deal(random: Random): Piles;
  /** 從第 index 張開始往下整疊拿起來 */
  canPick(piles: Piles, from: number, index: number): boolean;
  canDrop(piles: Piles, cards: Card[], from: number, to: number): boolean;
  /** 點一下牌堆（發牌），有動作才回傳 true */
  tap?(piles: Piles, pile: number): boolean;
  /** 每次動作後整理，例如翻開蓋著的牌 */
  settle?(piles: Piles): void;
  /** 點牌自動搬時，依序嘗試的目的地 */
  targets: number[];
  /** 收牌的位置，收越多分越高 */
  goals: number[];
  isWon(piles: Piles): boolean;
}
export interface State { piles: Piles; history: string[]; moves: number }

export const create = (rules: Rules, random: Random): State => ({ piles: rules.deal(random), history: [], moves: 0 });
const remember = (s: State) => {
  s.history.push(JSON.stringify(s.piles));
  if (s.history.length > 300) s.history.shift();
};
export const canMove = (rules: Rules, piles: Piles, { from, index, to }: Move) =>
  from !== to && index >= 0 && index < piles[from]!.length && rules.canPick(piles, from, index) && rules.canDrop(piles, piles[from]!.slice(index), from, to);
export const move = (rules: Rules, s: State, m: Move) => {
  if (!canMove(rules, s.piles, m)) return false;
  remember(s);
  s.piles[m.to]!.push(...s.piles[m.from]!.splice(m.index));
  rules.settle?.(s.piles);
  s.moves++;
  return true;
};
export const tap = (rules: Rules, s: State, pile: number) => {
  const before = JSON.stringify(s.piles);
  if (!rules.tap?.(s.piles, pile)) return false;
  s.history.push(before);
  rules.settle?.(s.piles);
  s.moves++;
  return true;
};
export const undo = (s: State) => {
  const last = s.history.pop();
  if (last) s.piles = JSON.parse(last) as Piles;
  return Boolean(last);
};
/** 點一張牌時自動找地方放：先收牌區，再放有牌的欄位，最後才是空位 */
export const autoTarget = (rules: Rules, piles: Piles, from: number, index: number) => {
  const works = rules.targets.filter((to) => canMove(rules, piles, { from, index, to }));
  return works.find((to) => rules.goals.includes(to)) ?? works.find((to) => piles[to]!.length) ?? works[0] ?? -1;
};
export const collected = (rules: Rules, piles: Piles) => rules.goals.reduce((sum, x) => sum + piles[x]!.length, 0);

/** 找一步有進展的搬法：收牌，或翻開蓋著的牌、清出空欄 */
export const hint = (rules: Rules, piles: Piles): Move | undefined => {
  const found: (Move & { value: number })[] = [];
  piles.forEach((pile, from) => {
    if (rules.goals.includes(from)) return;
    pile.forEach((_, index) => {
      if (!rules.canPick(piles, from, index)) return;
      for (const to of rules.targets) {
        if (!canMove(rules, piles, { from, index, to })) continue;
        const goal = rules.goals.includes(to);
        const opens = index > 0 && !pile[index - 1]!.up;
        const clears = index === 0;
        if (!piles[to]!.length && clears && !goal) continue;
        const joins = piles[to]!.at(-1)?.suit === pile[index]!.suit;
        const splits = index > 0 && pile[index - 1]!.up && pile[index - 1]!.rank === pile[index]!.rank + 1 && pile[index - 1]!.suit === pile[index]!.suit;
        const value = goal ? 10 : opens ? 8 : clears ? 6 : joins && !splits ? 4 : piles[to]!.length ? 1 : 0;
        found.push({ from, index, to, value });
      }
    });
  });
  return found.sort((a, b) => b.value - a.value)[0];
};
