import { shuffle, type Random } from './random';

/** 撲克牌。suit 依序是黑桃、紅心、梅花、方塊，單數是紅色；rank 1 到 13。 */
export interface Card { id: number; suit: number; rank: number; up: boolean }
export const isRed = (card: Card) => card.suit % 2 === 1;
export const rankName = (rank: number) => ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][rank]!;

/** suits 是要用幾種花色，蜘蛛接龍的簡單版只用一種 */
export const deck = (random: Random, count = 52, suits = 4, up = false): Card[] =>
  shuffle(Array.from({ length: count }, (_, id) => ({ id, suit: Math.floor(id / 13) % suits, rank: (id % 13) + 1, up })), random);
