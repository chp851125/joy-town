import { expect, it } from 'vitest';
import * as shop from '../src/games/takoyaki/logic';

const DT = 1 / 60;
const wait = (s: shop.State, seconds: number) => {
  const events: shop.Event[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) events.push(...shop.step(s, DT, () => 0));
  return events;
};
const quiet = () => Object.assign(shop.create(), { nextCustomer: 999 });

it('倒麵糊、放章魚、翻面、起鍋', () => {
  const s = quiet();
  expect(shop.tap(s, 0)).toBe('batter');
  expect(shop.tap(s, 0)).toBe('octopus');
  expect(shop.tap(s, 0)).toBe('wait');
  wait(s, shop.SIDE + 0.1);
  expect(shop.tap(s, 0)).toBe('flip');
  expect(shop.tap(s, 0)).toBe('wait');
  wait(s, shop.SIDE + 0.1);
  expect(shop.tap(s, 0)).toBe('serve');
  expect(s).toMatchObject({ stock: 1, holes: expect.arrayContaining([{ stage: 'empty', t: 0 }]) });
});
it('放太久會焦掉，只能丟', () => {
  const s = quiet();
  shop.tap(s, 3);
  shop.tap(s, 3);
  expect(wait(s, shop.SIDE + shop.GRACE + 0.1)).toEqual([{ type: 'burnt', hole: 3 }]);
  expect(shop.tap(s, 3)).toBe('trash');
  expect(s.stock).toBe(0);
});
it('先做好的會留給之後的客人，拿滿就付錢離開', () => {
  const s = shop.create();
  s.stock = 3;
  const events = wait(s, 1);
  expect(events).toMatchObject([{ type: 'paid' }]);
  expect(s).toMatchObject({ served: 1, stock: 1, customers: [] });
  expect(s.score).toBeGreaterThanOrEqual(20);
});
it('氣走三位客人就打烊', () => {
  const s = shop.create();
  wait(s, 80);
  expect(s.lives).toBeLessThanOrEqual(0);
  expect(shop.isOver(s)).toBe(true);
  expect(shop.tap(s, 0)).toBeUndefined();
});
it('排隊最多三位', () => {
  const s = shop.create();
  for (let i = 0; i < 60 * 30; i++) {
    shop.step(s, DT, Math.random);
    expect(s.customers.length).toBeLessThanOrEqual(shop.QUEUE);
  }
});
it('每秒點三下的普通玩家可以撐完一局', () => {
  for (let round = 0; round < 20; round++) {
    const s = shop.create();
    for (let i = 0; i < 60 * shop.ROUND && !shop.isOver(s); i++) {
      if (i % 20 === 0) {
        const ready = s.holes.findIndex((h) => h.stage === 'burnt' || shop.isReady(h));
        const next = ready >= 0 ? ready : s.holes.findIndex((h) => h.stage === 'batter' || h.stage === 'empty');
        if (next >= 0) shop.tap(s, next);
      }
      shop.step(s, DT, Math.random);
    }
    expect(s.lives).toBeGreaterThan(0);
    expect(s.served).toBeGreaterThan(8);
  }
});
