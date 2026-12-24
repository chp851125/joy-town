import { describe, expect, it } from 'vitest';
import * as dots from '../src/games/box-dots/logic';
import * as dice from '../src/games/dice-five/logic';
import * as four from '../src/games/four-line/logic';
import * as red from '../src/games/red-point/logic';
import * as town from '../src/games/rich-town/logic';
import * as sea from '../src/games/sea-hunt/logic';
import * as sevens from '../src/games/sevens/logic';
import type { Card } from '../src/game-kit/cards';
import { seeded } from '../src/game-kit/random';
import { median, rounds, stats, trayPlayer } from './helpers/player';

const card = (suit: number, rank: number): Card => ({ id: suit * 13 + rank, suit, rank, up: true });

describe('四子棋', () => {
  it('橫直斜都算，欄滿了不能下', () => {
    expect(four.fours).toHaveLength(69);
    const s = four.create();
    for (const x of [0, 1, 0, 1, 0, 1, 0]) four.play(s, x);
    expect(s.line).toHaveLength(4);
    const t = four.create();
    for (let i = 0; i < 6; i++) four.play(t, 2);
    expect(four.play(t, 2)).toBe(false);
  });
  it('電腦會擋也會贏，難的贏簡單的', () => {
    const s = four.create();
    for (const x of [3, 0, 3, 0, 3]) four.play(s, x);
    expect(four.think(s, 2, seeded(1))).toBe(3);
    let won = 0;
    for (let g = 0; g < 8; g++) {
      const random = seeded(g + 1);
      const t = four.create();
      while (!t.line.length && !four.isFull(t)) four.play(t, four.think(t, t.turn === 1 ? 0 : 2, random));
      if (t.line.length && t.turn === 1) won++;
    }
    expect(won).toBeGreaterThanOrEqual(6);
  });
});

describe('圍格子', () => {
  it('圍好的人得一格而且再下一次', () => {
    const s = dots.create();
    const [a, b, c, d] = dots.sides(0) as [number, number, number, number];
    dots.play(s, a);
    dots.play(s, b);
    dots.play(s, c);
    expect([s.turn, dots.gift(s.edges, 59)]).toEqual([-1, 1]);
    expect([dots.play(s, d), s.turn, s.boxes[0]]).toEqual([1, -1, -1]);
    expect(dots.play(s, d)).toBe(-1);
  });
  it('每局都下得完，難的贏簡單的', () => {
    let won = 0;
    for (let g = 0; g < 12; g++) {
      const random = seeded(g + 3);
      const s = dots.create();
      while (!dots.isOver(s)) dots.play(s, dots.think(s, s.turn === 1 ? 0 : 2, random));
      expect(dots.count(s, 1) + dots.count(s, -1)).toBe(25);
      if (dots.count(s, -1) > 12) won++;
    }
    expect(won).toBeGreaterThanOrEqual(10);
  });
});

describe('海戰棋', () => {
  it('魚不會重疊，也不會超出海面', () => {
    for (let i = 0; i < 30; i++) {
      const all = sea.place(seeded(i)).fish.flat();
      expect(new Set(all).size).toBe(17);
      expect(Math.max(...all)).toBeLessThan(64);
    }
  });
  it('會順著找的玩家跟電腦互有輸贏', () => {
    let won = 0;
    for (let g = 0; g < 40; g++) {
      const random = seeded(g * 31 + 5);
      const { s, tick, down, up, time } = trayPlayer(sea.rules, random);
      while (!s.over && time() < 900) {
        tick(0.2);
        if (s.turn !== 'me' || s.view !== 'foe' || s.wait > 0) continue;
        const i = sea.think(s.foe, random);
        down(sea.X + ((i % 8) + 0.5) * sea.C, sea.Y + (Math.floor(i / 8) + 0.5) * sea.C);
        up();
      }
      expect(s.over).toBe(true);
      if (s.won) won++;
    }
    expect(won).toBeGreaterThan(12);
    expect(won).toBeLessThan(36);
  });
});

describe('五顆骰子', () => {
  it.each([[[1, 1, 3, 4, 1], 0, 3], [[2, 2, 2, 5, 6], 6, 17], [[2, 2, 2, 5, 6], 7, 0], [[3, 3, 5, 5, 5], 8, 25], [[1, 2, 3, 4, 6], 9, 30], [[1, 2, 3, 4, 6], 10, 0], [[2, 3, 4, 5, 6], 10, 40], [[4, 4, 4, 4, 4], 11, 50]])('%j 填第 %i 格得 %i', (list, slot, won) => {
    expect(dice.value(list, slot)).toBe(won);
  });
  it('上排滿 63 加 35，普通玩家填得完', () => {
    expect(dice.bonus([3, 6, 9, 12, 15, 18])).toBe(35);
    const list = stats('骰子', rounds(31, (random) => {
      const { s, tick, down, up, choose, time } = trayPlayer(dice.rules, random);
      while (!s.over && time() < 900) {
        choose(0);
        tick(0.6);
        /* 留下最多的那種點數 */
        const most = [6, 5, 4, 3, 2, 1].reduce((a, b) => (s.dice.filter((d) => d === b).length > s.dice.filter((d) => d === a).length ? b : a));
        if (s.rolls && !s.dice.every((d) => d === most)) {
          s.dice.forEach((d, i) => { if ((d === most) !== s.keep[i]) { down(dice.dieX(i), 58); up(); } });
          continue;
        }
        const free = s.card.flatMap((x, i) => (x === undefined ? [i] : []));
        const best = free.reduce((a, b) => (dice.value(s.dice, b) > dice.value(s.dice, a) ? b : a));
        const b = dice.slotBox(best);
        down(b.x + 20, b.y + 20);
        up();
      }
      expect(s.over).toBe(true);
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(90);
  });
});

describe('撿紅點', () => {
  it('湊十才能撿，人頭要一樣，只算紅的', () => {
    expect([red.fits(card(0, 4), card(1, 6)), red.fits(card(0, 10), card(1, 10)), red.fits(card(0, 12), card(1, 13)), red.fits(card(0, 5), card(2, 5))]).toEqual([true, true, false, true]);
    expect([card(1, 1), card(0, 1), card(3, 9), card(1, 13), card(1, 6)].map(red.worth)).toEqual([20, 0, 10, 10, 6]);
  });
  it('五十二張都會撿完，總分 210，雙方差不多', () => {
    const list = stats('撿紅點', rounds(61, (random) => {
      const { s, tick, down, up, time } = trayPlayer(red.rules, random);
      while (!s.over && time() < 900) {
        tick(0.1);
        if (s.over || s.turn || (s.mode !== 'hand' && s.mode !== 'match')) continue;
        const spot = s.held ? red.tableSpot(s.table.findIndex((t) => red.fits(s.held!, t))) : red.handSpot(s.hands[0].indexOf(red.think(s)));
        down(spot.x + 10, spot.y + 10);
        up();
      }
      expect([s.over, s.table.length, red.sumOf(s.won[0]) + red.sumOf(s.won[1])]).toEqual([true, 0, 210]);
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(80);
    expect(median(list)).toBeLessThan(130);
  });
});

describe('排七', () => {
  it('黑桃七先出，有牌可出就不能蓋', () => {
    const s = sevens.rules.create(seeded(2));
    expect(s.hands[s.turn]!.some((c) => c.suit === 0 && c.rank === 7)).toBe(true);
    Object.assign(s, { turn: 0, hands: [[card(0, 6), card(1, 1)], [], [], []], low: [7, 0, 0, 0], high: [7, 0, 0, 0] });
    const ace = sevens.handSpot(1, 2);
    sevens.rules.down!(s, { x: ace.x + 5, y: ace.y + 5 }, seeded(1));
    expect(s.hands[0]).toHaveLength(2);
    expect(sevens.canPlay(s, card(0, 5))).toBe(false);
  });
  it('三局都打得完，照電腦的打法平均不吃虧', () => {
    let rank = 0;
    const list = stats('排七', rounds(41, (random) => {
      const { s, tick, down, up, time } = trayPlayer(sevens.rules, random);
      while (!s.over && time() < 900) {
        tick(0.1);
        if (s.turn || s.done || !s.hands[0]!.length) continue;
        const spot = sevens.handSpot(s.hands[0]!.indexOf(sevens.think(s)), s.hands[0]!.length);
        down(spot.x + 5, spot.y + 5);
        up();
      }
      expect(s.over).toBe(true);
      rank += s.total.filter((n) => n < s.total[0]!).length + 1;
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(60);
    expect(rank / 41).toBeLessThan(3);
  });
});

describe('大富翁', () => {
  it('同色兩塊過路費比較貴，付不出來會先賣地再出局', () => {
    const s = town.rules.create(seeded(1));
    s.land[1] = { owner: 0, level: 1 };
    const alone = town.rent(s.land, 1);
    s.land[2] = { owner: 0, level: 1 };
    expect(town.rent(s.land, 1)).toBeGreaterThan(alone);
    s.who[0]!.cash = 10;
    town.pay(s, 0, 50, 1);
    expect([s.who[0]!.out, s.land[1]!.owner, s.who[1]!.cash]).toEqual([false, -1, town.START + 50]);
    town.pay(s, 0, 99999, 1);
    expect([s.who[0]!.out, s.land[2]!.owner]).toEqual([true, -1]);
  });
  it('二十輪內結束，會買地的玩家大約一半會贏', () => {
    let won = 0;
    const list = stats('大富翁', rounds(90, (random) => {
      const { s, tick, choose, time } = trayPlayer(town.rules, random);
      while (!s.over && time() < 1500) {
        tick(0.2);
        if (s.turn) continue;
        if (s.mode === 'roll') choose(0);
        else if (s.mode === 'ask') choose(town.canBuy(s, s.who[0]!.at, 0) && s.who[0]!.cash - town.cost(s.who[0]!.at, s.land[s.who[0]!.at]!.level) > 150 ? 1 : 2);
      }
      expect(s.over).toBe(true);
      expect(s.who.every((w) => w.cash >= 0)).toBe(true);
      if (s.won) won++;
      return s.score;
    }));
    stats('大富翁贏幾局', [won]);
    expect(won).toBeGreaterThan(18);
    expect(won).toBeLessThan(60);
    expect(median(list)).toBeGreaterThan(500);
  });
});
