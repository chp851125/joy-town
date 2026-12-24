import type { Card } from '../../game-kit/cards';
import { dealHands } from '../../game-kit/tricks';
import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 排七：黑桃七先出，同花色往兩邊接。能出就一定要出，不能出要蓋一張，蓋的點數越少越好。 */
export const DEALS = 3;
export interface State {
  score: number; over: boolean; deal: number; hands: Card[][]; shut: Card[][]; low: number[]; high: number[]; turn: number; wait: number; total: number[]; last: Card | undefined; done: boolean;
}
export const canPlay = (s: State, c: Card) =>
  s.low.every((x) => !x) ? c.suit === 0 && c.rank === 7 : c.rank === 7 || (s.low[c.suit]! > 0 && (c.rank === s.low[c.suit]! - 1 || c.rank === s.high[c.suit]! + 1));
export const playable = (s: State, who = s.turn) => s.hands[who]!.filter((c) => canPlay(s, c));
export const penalty = (list: Card[]) => list.reduce((n, c) => n + c.rank, 0);
const fresh = (random: Random) => {
  const hands = dealHands(random).map((h) => [...h].sort((a, b) => a.suit - b.suit || a.rank - b.rank));
  return { hands, shut: [[], [], [], []] as Card[][], low: [0, 0, 0, 0], high: [0, 0, 0, 0], turn: hands.findIndex((h) => h.some((c) => c.suit === 0 && c.rank === 7)), wait: 0.8, last: undefined, done: false };
};
/** 出牌或蓋牌 */
export const act = (s: State, card: Card) => {
  const ok = canPlay(s, card);
  s.hands[s.turn] = s.hands[s.turn]!.filter((c) => c !== card);
  if (ok) {
    s.low[card.suit] = Math.min(s.low[card.suit] || 7, card.rank);
    s.high[card.suit] = Math.max(s.high[card.suit]!, card.rank);
    s.last = card;
  } else s.shut[s.turn]!.push(card);
  s.turn = (s.turn + 1) % 4;
  s.wait = 0.55;
  return ok;
};
/** 出牌會幫別人開路，手上那一邊還有牌的優先出；蓋牌蓋最小的 */
export const think = (s: State, who = s.turn) => {
  const hand = s.hands[who]!;
  const list = playable(s, who);
  if (!list.length) return hand.reduce((a, b) => (b.rank < a.rank ? b : a));
  const rate = (c: Card) => {
    const mine = hand.filter((x) => x !== c && x.suit === c.suit && (c.rank === 7 || (c.rank < 7 ? x.rank < c.rank : x.rank > c.rank)));
    return mine.reduce((n, x) => n + x.rank, 0) + (mine.length ? 5 : 0) + (c.rank === 1 || c.rank === 13 ? 1 : 0);
  };
  return list.reduce((a, b) => (rate(b) > rate(a) ? b : a));
};
export const handSpot = (i: number, count: number) => {
  const top = Math.ceil(count / 2);
  const cols = Math.max(top, 5);
  const w = Math.min(64, 464 / cols - 4);
  const inRow = i < top ? top : count - top;
  return { x: 240 - (inRow * (w + 4) - 4) / 2 + (i < top ? i : i - top) * (w + 4), y: i < top ? 304 : 392, w, h: 82 };
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, deal: 0, total: [0, 0, 0, 0], ...fresh(random) }),
  down(s, at) {
    if (s.turn || s.done) return [];
    const hand = s.hands[0]!;
    const card = hand[hand.findIndex((_, i) => { const b = handSpot(i, hand.length); return at.x >= b.x - 2 && at.x <= b.x + b.w + 2 && at.y >= b.y && at.y <= b.y + b.h; })];
    if (!card) return [];
    if (!canPlay(s, card) && playable(s).length) return [['bad', '還有牌可以出', at.x, 280]];
    return act(s, card) ? [['tap']] : [['pop', `蓋牌 ${card.rank} 點`, at.x, 280]];
  },
  step(s, dt, random): Cue[] {
    if (s.done) {
      if ((s.wait -= dt) > 0) return [];
      if (++s.deal >= DEALS) {
        s.deal = DEALS - 1;
        s.over = true;
      } else Object.assign(s, fresh(random));
      return [];
    }
    if (s.hands.every((h) => !h.length)) {
      const lost = s.shut.map(penalty);
      s.total = s.total.map((n, i) => n + lost[i]!);
      const won = Math.max(0, 60 - lost[0]!);
      s.score += won;
      Object.assign(s, { done: true, wait: 3 });
      return [[won > 40 ? 'great' : won ? 'good' : 'bad', `這局 +${won}`, 240, 150]];
    }
    if (!s.turn || (s.wait -= dt) > 0) return [];
    return [[act(s, think(s)) ? 'tap' : 'pop']];
  },
};
