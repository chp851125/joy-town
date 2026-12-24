import { expect, it } from 'vitest';
import * as rope from '../src/games/kongkong-jump-rope/logic';

const DT = 1 / 60;
/** 在繩子到達前 lead 秒起跳，回傳最後跳過幾下 */
const play = (lead: number, limit: number, random: () => number) => {
  const s = rope.create();
  for (let i = 0; i < 60 * 600 && !s.tripped && s.count < limit; i++) {
    if (s.air < 0 && (1 - s.phase) * s.period <= lead) rope.jump(s);
    rope.step(s, DT, random);
  }
  return s;
};

it('不跳就會在第一圈絆倒', () => expect(play(-1, 5, Math.random)).toMatchObject({ count: 0, tripped: true }));
it('抓準時機可以一直跳下去，變速時也來得及落地', () => {
  for (const fixed of [0, 0.25, 0.6]) expect(play(0.25, 300, () => fixed).count).toBe(300);
});
it('太早跳會絆倒', () => expect(play(0.49, 50, () => 0.9).tripped).toBe(true));
it('越甩越快，但有下限', () => {
  const calm = () => 0.9;
  expect(rope.nextPeriod(20, calm)).toBeLessThan(rope.nextPeriod(5, calm));
  expect(rope.nextPeriod(9999, () => 0.1)).toBeGreaterThan(rope.AIR_TIME + 0.1);
});
it('絆倒後不再計分', () => {
  const s = play(-1, 5, Math.random);
  rope.jump(s);
  expect(rope.step(s, 5, Math.random)).toEqual([]);
});
