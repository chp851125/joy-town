import { deck, type Card } from '../../game-kit/cards';
import type { Random } from '../../game-kit/random';

export const START = 100;
export const ROUNDS = 10;
export const BETS = [10, 20, 50];
export type Result = 'win' | 'lose' | 'push' | 'blackjack';
export interface State { chips: number; bet: number; round: number; phase: 'bet' | 'player' | 'dealer' | 'done'; cards: Card[]; player: Card[]; dealer: Card[]; result?: Result; gain: number }

export const create = (): State => ({ chips: START, bet: 0, round: 1, phase: 'bet', cards: [], player: [], dealer: [], gain: 0 });
/** A 可以當 11 或 1 */
export const total = (cards: Card[]) => {
  const sum = cards.reduce((n, x) => n + Math.min(10, x.rank), 0);
  return cards.some((x) => x.rank === 1) && sum <= 11 ? sum + 10 : sum;
};
const isNatural = (cards: Card[]) => cards.length === 2 && total(cards) === 21;
const settle = (s: State) => {
  const [me, bank] = [total(s.player), total(s.dealer)];
  const natural = isNatural(s.player) && !isNatural(s.dealer);
  s.result = me > 21 ? 'lose' : natural ? 'blackjack' : bank > 21 || me > bank ? 'win' : me < bank || isNatural(s.dealer) !== isNatural(s.player) ? 'lose' : 'push';
  s.gain = { win: s.bet, lose: -s.bet, push: 0, blackjack: Math.floor(s.bet * 1.5) }[s.result];
  s.chips += s.gain;
  s.phase = 'done';
};
export const deal = (s: State, bet: number, random: Random) => {
  if (s.phase !== 'bet' || bet > s.chips) return false;
  s.cards = deck(random, 52, 4, true);
  s.bet = bet;
  s.player = s.cards.splice(0, 2);
  s.dealer = s.cards.splice(0, 2);
  s.phase = 'player';
  if (isNatural(s.player)) settle(s);
  return true;
};
export const hit = (s: State) => {
  if (s.phase !== 'player') return;
  s.player.push(s.cards.pop()!);
  if (total(s.player) > 21) settle(s);
  else if (total(s.player) === 21) stand(s);
};
export const stand = (s: State) => {
  if (s.phase === 'player') s.phase = 'dealer';
};
export const canDouble = (s: State) => s.phase === 'player' && s.player.length === 2 && s.chips >= s.bet * 2;
export const double = (s: State) => {
  if (!canDouble(s)) return;
  s.bet *= 2;
  s.player.push(s.cards.pop()!);
  if (total(s.player) > 21) settle(s);
  else stand(s);
};
/** 莊家補到 17 為止，一次補一張 */
export const dealerStep = (s: State) => {
  if (s.phase !== 'dealer') return;
  if (total(s.dealer) < 17) s.dealer.push(s.cards.pop()!);
  else settle(s);
};
export const isOver = (s: State) => s.phase === 'done' && (s.round >= ROUNDS || s.chips < BETS[0]!);
export const next = (s: State) => {
  if (s.phase !== 'done' || isOver(s)) return;
  Object.assign(s, { round: s.round + 1, phase: 'bet', player: [], dealer: [], result: undefined, gain: 0 });
};
