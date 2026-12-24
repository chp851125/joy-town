import { expect, it } from 'vitest';
import * as pond from '../src/games/goldfish/logic';

const half = () => 0.5;
const setup = (...fish: pond.Kind[]) => {
  const s = pond.create(half);
  s.fish = fish.map((kind) => ({ kind, x: s.net.x, y: s.net.y, heading: 0, turn: 0, scared: 0 }));
  return s;
};
const scoop = (s: pond.State) => {
  pond.dip(s);
  s.net.dip = pond.MIN_DIP;
  return pond.lift(s, half);
};

it('撈到一條魚得分，並補上新的魚', () => {
  const s = setup('orange');
  expect(scoop(s)).toMatchObject({ type: 'caught', points: 10 });
  expect(s).toMatchObject({ score: 10, caught: 1, paper: 91 });
  expect(s.fish).toHaveLength(12);
});
it('一次撈兩條分數加倍', () => expect(scoop(setup('orange', 'white'))).toMatchObject({ points: 60 }));
it('按太短撈不到，也不扣紙網', () => {
  const s = setup('orange');
  pond.dip(s);
  expect(pond.lift(s, half)).toEqual({ type: 'early' });
  expect(s.paper).toBe(100);
});
it('紙網太弱時撈大魚會破，魚跑掉', () => {
  const s = setup('gold');
  s.paper = 29;
  expect(scoop(s)).toEqual({ type: 'broken' });
  expect(s).toMatchObject({ nets: 2, paper: 100, score: 0 });
  expect(s.fish).toHaveLength(1);
});
it('一直泡著會把三張網子都泡破', () => {
  const s = setup();
  for (let i = 0; i < 60 * 50 && !pond.isOver(s); i++) {
    pond.dip(s);
    pond.step(s, 1 / 60, half);
  }
  expect(s).toMatchObject({ nets: 0, paper: 0 });
  expect(s.time).toBeGreaterThan(0);
});
it('水花嚇到的魚會往外跑', () => {
  const s = setup('orange');
  s.fish[0]!.x += 20;
  pond.dip(s);
  for (let i = 0; i < 20; i++) pond.step(s, 1 / 60, half);
  expect(s.fish[0]!.x - s.net.x).toBeGreaterThan(40);
});
it('魚游一整局都不會跑出池子太遠', () => {
  const s = pond.create(Math.random);
  for (let i = 0; i < 60 * 60; i++) {
    pond.step(s, 1 / 60, Math.random);
    for (const f of s.fish) expect(Math.abs(f.x - 320) < 340 && Math.abs(f.y - 240) < 260).toBe(true);
  }
});
