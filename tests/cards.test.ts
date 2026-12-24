import { describe, expect, it } from 'vitest';
import * as blackjack from '../src/games/blackjack/logic';
import { rules as freecell } from '../src/games/freecell/logic';
import * as golf from '../src/games/golf-cards/logic';
import * as hearts from '../src/games/hearts/logic';
import * as poker from '../src/games/poker/logic';
import * as pyramid from '../src/games/pyramid/logic';
import * as slots from '../src/games/slots/logic';
import { rules as solitaire } from '../src/games/solitaire/logic';
import * as spades from '../src/games/spades/logic';
import { spider } from '../src/games/spider/logic';
import * as tripeaks from '../src/games/tripeaks/logic';
import type { Card } from '../src/game-kit/cards';
import * as patience from '../src/game-kit/patience';
import * as pick from '../src/game-kit/pick-cards';
import { seeded } from '../src/game-kit/random';
import { median, rounds, stats } from './helpers/player';

const card = (rank: number, suit = 0): Card => ({ id: suit * 13 + rank, rank, suit, up: true }) as Card;

describe('接龍類', () => {
  const games: [string, patience.Rules, number, number][] = [['接龍', solitaire, 52, 0], ['新接龍', freecell, 52, -1], ['蜘蛛接龍', spider(1), 104, 10]];
  it.each(games)('%s 發的牌不多不少，復原會回到原樣', (_, rules, total) => {
    const s = patience.create(rules, seeded(4));
    expect(s.piles.flat()).toHaveLength(total);
    expect(new Set(s.piles.flat().map((c) => c.id)).size).toBe(total);
    const before = JSON.stringify(s.piles);
    const m = patience.hint(rules, s.piles);
    if (m) {
      expect(patience.move(rules, s, m)).toBe(true);
      expect(s.piles.flat()).toHaveLength(total);
      patience.undo(s);
    }
    expect(JSON.stringify(s.piles)).toBe(before);
  });
  it.each(games)('%s 照提示玩就能收不少牌', (name, rules, total, stock) => {
    const list = stats(`${name} 收牌`, rounds(16, (random) => {
      const s = patience.create(rules, random);
      const seen = new Set<string>();
      for (let n = 0; n < 500 && !rules.isWon(s.piles); n++) {
        const all: patience.Move[] = [];
        const best = patience.hint(rules, s.piles);
        if (best) all.push(best);
        s.piles.forEach((pile, from) => pile.forEach((_c, index) => {
          if (rules.goals.includes(from) || !rules.canPick(s.piles, from, index)) return;
          for (const to of rules.targets) if (patience.canMove(rules, s.piles, { from, index, to })) all.push({ from, index, to });
        }));
        const next = all.find((m) => {
          const t = { ...s, piles: s.piles.map((x) => [...x]), history: [] };
          patience.move(rules, t, m);
          return !seen.has(JSON.stringify(t.piles.map((x) => x.map((c) => c.id))));
        });
        if (next && (stock < 0 || n % 7)) patience.move(rules, s, next);
        else if (stock < 0 || !patience.tap(rules, s, stock)) {
          if (!next) break;
          patience.move(rules, s, next);
        }
        seen.add(JSON.stringify(s.piles.map((x) => x.map((c) => c.id))));
        expect(s.piles.flat()).toHaveLength(total);
      }
      return patience.collected(rules, s.piles);
    }));
    expect(list.at(-1)).toBeGreaterThan(8);
  });
});

it('新接龍真的走得到全部收完', () => {
  const rules = freecell;
  const queue: patience.Piles[][] = [];
  const seen = new Set<string>();
  const add = (piles: patience.Piles) => {
    const key = piles.map((x) => x.map((c) => c.id).join()).join('|');
    if (seen.has(key)) return;
    seen.add(key);
    /* 收越多、暫放越少、欄位越順的盤面先看 */
    let value = (52 - patience.collected(rules, piles)) * 4 + piles.slice(0, 4).filter((x) => x.length).length * 2;
    for (const pile of piles.slice(8)) pile.forEach((c, i) => (value += i && c.rank > Math.min(...pile.slice(0, i).map((q) => q.rank)) ? 2 : 0));
    (queue[value] ??= []).push(piles);
  };
  add(patience.create(rules, seeded(1)).piles);
  let won = false;
  for (let n = 0; n < 3000 && !won; n++) {
    const piles = queue.find((x) => x?.length)?.pop();
    if (!piles) break;
    won = rules.isWon(piles);
    piles.forEach((pile, from) => pile.forEach((_, index) => {
      for (const to of rules.targets) {
        const s = { piles: piles.map((x) => [...x]), history: [], moves: 0 };
        if (patience.move(rules, s, { from, index, to })) add(s.piles);
      }
    }));
  }
  expect(won).toBe(true);
});

describe('金字塔、三峰、高爾夫', () => {
  it('每張牌都有位置，壓住的牌不能拿', () => {
    expect([pyramid.places.length, tripeaks.places.length, golf.places.length]).toEqual([28, 28, 35]);
    const s = pyramid.create(seeded(2));
    expect(pick.isOpen(s, 0)).toBe(false);
    expect(pick.isOpen(s, 27)).toBe(true);
  });
  it.each([['三峰', tripeaks.places, 14], ['高爾夫', golf.places, 14]] as const)('%s 接得動就接，可以清掉一半以上', (name, places, least) => {
    const list = stats(`${name} 清掉`, rounds(40, (random) => {
      const s = pick.deal([...places], random, true);
      for (;;) {
        const i = pick.chainMoves(s)[0];
        if (i === undefined ? !pick.draw(s) : !pick.chain(s, i)) break;
      }
      return places.length - pick.left(s);
    }));
    expect(median(list)).toBeGreaterThan(least);
  });
  it('金字塔可以拆掉不少', () => {
    const list = stats('金字塔 清掉', rounds(40, (random) => {
      const s = pyramid.create(random);
      for (let n = 0; n < 300; n++) {
        const pair = pyramid.pairs(s)[0];
        if (pair) for (const i of pair) pyramid.choose(s, i);
        else if (!pyramid.draw(s)) break;
      }
      return 28 - pick.left(s);
    }));
    expect(median(list)).toBeGreaterThan(9);
  });
});

describe('傷心小棧', () => {
  it('打完整場，每局的分數加起來是 26 或 78', () => {
    const places = rounds(16, (random) => {
      const s = hearts.create(random);
      for (let n = 0; n < 4000 && s.phase !== 'over'; n++) {
        if (s.phase === 'pass') {
          s.chosen = s.hands[0]!.slice(-3).map((c) => c.id);
          expect(hearts.pass(s)).toBe(true);
          expect(s.hands.map((h) => h.length)).toEqual([13, 13, 13, 13]);
        } else if (s.phase === 'round') {
          expect([26, 78]).toContain(s.points.reduce((a, b) => a + b, 0));
          hearts.nextRound(s, random);
        } else if (s.trick.length === 4) hearts.collect(s);
        else expect(hearts.play(s, hearts.think(s, s.turn))).toBe(true);
      }
      expect(s.phase).toBe('over');
      return hearts.place(s);
    });
    stats('傷心小棧 名次', places);
    expect(places.some((x) => x <= 2)).toBe(true);
  });
});

describe('黑桃王', () => {
  it('達標加分、沒達標倒扣', () => {
    expect(spades.teamPoints(4, 6)).toBe(42);
    expect(spades.teamPoints(4, 3)).toBe(-40);
  });
  it('照估計喊牌，兩邊都有機會贏', () => {
    const list = stats('黑桃王 分差', rounds(24, (random) => {
      const s = spades.create(random);
      for (let n = 0; n < 4000 && s.phase !== 'over'; n++) {
        if (s.phase === 'bid') spades.bid(s, spades.estimate(s.hands[0]!));
        else if (s.phase === 'round') spades.nextRound(s, random);
        else if (s.trick.length === 4) spades.collect(s);
        else expect(spades.play(s, spades.think(s, s.turn))).toBe(true);
      }
      expect(s.phase).toBe('over');
      return s.totals[0] - s.totals[1];
    }));
    expect(list[0]).toBeLessThan(0);
    expect(list.at(-1)).toBeGreaterThan(0);
  });
});

describe('虛擬籌碼', () => {
  it('21 點的 A 會自動當 1 或 11', () => {
    expect(blackjack.total([card(1), card(13)])).toBe(21);
    expect(blackjack.total([card(1), card(9), card(5)])).toBe(15);
  });
  it('21 點照常識玩，十局後籌碼不會暴增也不會見底', () => {
    const list = stats('21 點 籌碼', rounds(200, (random) => {
      const s = blackjack.create();
      const phase = () => s.phase;
      while (phase() === 'bet') {
        blackjack.deal(s, 10, random);
        while (phase() === 'player') blackjack.total(s.player) < 16 ? blackjack.hit(s) : blackjack.stand(s);
        while (phase() === 'dealer') blackjack.dealerStep(s);
        if (blackjack.isOver(s)) break;
        blackjack.next(s);
      }
      return s.chips;
    }));
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    expect(mean).toBeGreaterThan(75);
    expect(mean).toBeLessThan(115);
  });
  it('撲克認得每種牌型', () => {
    const name = (hand: Card[]) => poker.evaluate(hand);
    const flush = name([2, 5, 7, 9, 11].map((r) => card(r, 1)));
    const royal = name([1, 10, 11, 12, 13].map((r) => card(r, 1)));
    const low = name([1, 2, 3, 4, 5].map((r, i) => card(r, i % 4)));
    expect(new Set([flush, royal, low]).size).toBe(3);
    expect(royal).toBeGreaterThanOrEqual(0);
    expect(name([card(2), card(5, 1), card(7, 2), card(9, 3), card(11)])).toBe(-1);
  });
  it('撲克照建議玩，平均拿得回八成到一倍多', () => {
    const list = stats('撲克 籌碼', rounds(300, (random) => {
      const s = poker.create();
      for (; !poker.isOver(s); s.round++) {
        poker.deal(s, random);
        s.kept = poker.advise(s.hand);
        poker.swap(s);
      }
      return s.chips;
    }));
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    expect(mean).toBeGreaterThan(60);
    expect(mean).toBeLessThan(130);
  });
  it('拉霸平均拿得回來一部分', () => {
    let [paid, spent] = [0, 0];
    const random = seeded(8);
    for (let i = 0; i < 400; i++) {
      const s = slots.create(random);
      while (!slots.isOver(s)) {
        const before = s.chips;
        slots.spin(s);
        for (let k = 0; k < 3; k++) {
          for (let n = Math.floor(random() * 40); n > 0; n--) slots.step(s, 1 / 60);
          slots.stop(s, k, random);
        }
        for (let n = 0; n < 900 && s.phase === 'spin'; n++) slots.step(s, 1 / 60);
        expect(s.phase).toBe('idle');
        spent += slots.BET;
        paid += s.chips - before + slots.BET;
      }
    }
    stats('拉霸 回收率', [paid / spent]);
    expect(paid / spent).toBeGreaterThan(0.75);
    expect(paid / spent).toBeLessThan(1.1);
  });
});
