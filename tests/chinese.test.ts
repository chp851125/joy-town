import { describe, expect, it } from 'vitest';
import * as xiang from '../src/games/chinese-chess/logic';
import * as dark from '../src/games/dark-chess/logic';
import { pick, seeded } from '../src/game-kit/random';
import { stats } from './helpers/player';

const count = (s: xiang.State, depth: number): number => (depth ? xiang.moves(s).reduce((sum, m) => sum + count(xiang.play(s, m), depth - 1), 0) : 1);
const setup = (rows: string[], red = true): xiang.State => ({ board: [...rows.join('')].map((x) => (x === '.' ? '' : x)), red, quiet: 0 });
describe('象棋', () => {
  it('開局走法數量跟標準答案一樣', () => expect([1, 2, 3].map((d) => count(xiang.create(), d))).toEqual([44, 1920, 79666]), 20000);
  it('將帥不能照面', () => {
    const s = setup(['....k....', ...Array<string>(8).fill('.........'), '....K....']);
    s.board[5 * 9 + 4] = 'P';
    expect(xiang.moves(s).filter((m) => m.from === 49 && m.to !== 40)).toHaveLength(0);
  });
  it('沒有棋可以走也算輸', () => {
    const s = setup(['...k.....', '....P....', '....K....', ...Array<string>(7).fill('.........')], false);
    s.board[4 + 18] = '';
    s.board[4 + 81] = 'K';
    expect(xiang.status(s)).toBe('lost');
  });
  it('看得到就會吃，也看得到一步將死', () => {
    const s = xiang.create();
    s.board[4 * 9] = 'R';
    expect(xiang.think({ ...s, red: false }, 1, seeded(1))).toBeDefined();
    const t = setup(['...k.....', 'R........', '.........', '.........', '.........', '.........', '.........', '.........', '.R.......', '....K....']);
    const m = xiang.think(t, 2, seeded(2))!;
    expect(xiang.status(xiang.play(t, m))).toBe('lost');
  });
  const results: number[] = [];
  it.each([1, 2, 3, 4])('普通對簡單，第 %i 局', (seed) => {
    const random = seeded(seed * 31);
    let s = xiang.create();
    const seen: string[] = [];
    let slow = 0;
    for (let i = 0; i < 160; i++) {
      const state = xiang.status(s, seen);
      if (state === 'lost' || state === 'draw') break;
      const from = performance.now();
      s = xiang.play(s, xiang.think(s, s.red ? 1 : 0, random)!);
      slow = Math.max(slow, performance.now() - from);
      seen.push(xiang.keyOf(s));
    }
    const value = s.board.reduce((sum, x) => sum + (x ? (xiang.isRed(x) ? 1 : -1) * xiang.worth[x.toLowerCase()]! : 0), 0);
    results.push(xiang.status(s) === 'lost' ? (s.red ? -9999 : 9999) : value);
    expect(slow).toBeLessThan(1500);
  }, 40000);
  it('普通大多贏，困難想一步不會太久', () => {
    stats('象棋 普通對簡單', results.toSorted((a, b) => a - b));
    expect(results.filter((x) => x > 60).length).toBeGreaterThanOrEqual(3);
    const from = performance.now();
    let s = xiang.create();
    for (let i = 0; i < 6; i++) s = xiang.play(s, xiang.think(s, 2, seeded(i))!);
    const each = (performance.now() - from) / 6;
    stats('象棋 困難一步幾毫秒', [each]);
    expect(each).toBeLessThan(1500);
  }, 20000);
});

describe('暗棋', () => {
  const put = (list: [number, 0 | 1, number][], turn: 0 | 1 = 0): dark.State => {
    const board: dark.State['board'] = Array(32).fill(undefined);
    for (const [at, side, rank] of list) board[at] = { side, rank, open: true };
    return { board, turn, mine: 0, quiet: 0 };
  };
  const goes = (s: dark.State, from: number) => dark.walks(s).filter((m) => m.from === from).map((m) => m.to);
  it('兵吃帥、帥不吃兵、同級可以吃', () => {
    expect([dark.beats(1, 7), dark.beats(7, 1), dark.beats(4, 4), dark.beats(3, 4), dark.beats(1, 2)]).toEqual([true, false, true, false, false]);
  });
  it('炮要隔一顆才能吃，旁邊的不能直接吃', () => {
    const s = put([[0, 0, 2], [1, 1, 1], [3, 1, 7], [8, 1, 1]]);
    expect(goes(s, 0)).toEqual([3]);
  });
  it('翻到什麼顏色就是哪一邊', () => {
    const s = dark.create(seeded(4));
    const next = dark.play(s, { from: 5, to: 5 });
    expect(next.mine).toBe(s.board[5]!.side);
    expect(next.turn).toBe(1);
  });
  it('有得吃就吃，不會白白送死', () => {
    expect(dark.think(put([[0, 0, 7], [1, 1, 6], [30, 1, 1]]), 2, seeded(1))).toEqual({ from: 0, to: 1 });
  });
  it('困難大多贏過亂走的，每局都會結束', () => {
    let wins = 0;
    let slow = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const random = seeded(seed);
      let s = dark.create(random);
      for (let i = 0; i < 600 && dark.status(s) === 'play'; i++) {
        const from = performance.now();
        s = dark.play(s, s.turn ? dark.think(s, 2, random) : pick(dark.moves(s), random));
        slow = Math.max(slow, performance.now() - from);
      }
      expect(dark.status(s)).not.toBe('play');
      const mine = s.board.filter((a) => a?.side === s.mine).length;
      wins += Number(s.board.filter(Boolean).length - mine > mine);
    }
    stats('暗棋 贏幾局、最慢一步', [wins, slow]);
    expect(wins).toBeGreaterThanOrEqual(7);
    expect(slow).toBeLessThan(1500);
  }, 40000);
});
