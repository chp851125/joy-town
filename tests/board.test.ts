import { describe, expect, it } from 'vitest';
import * as checkers from '../src/games/checkers/logic';
import * as chess from '../src/games/chess/logic';
import * as gomoku from '../src/games/gomoku/logic';
import * as mahjong from '../src/games/mahjong/logic';
import * as reversi from '../src/games/reversi/logic';
import { pick, seeded } from '../src/game-kit/random';
import { rounds, stats } from './helpers/player';

/** 走 depth 步總共有幾種走法；標準數字可以抓出漏掉或多算的規則 */
const count = <S, M>(moves: (s: S) => M[], play: (s: S, m: M) => S, s: S, depth: number): number =>
  depth ? moves(s).reduce((sum, m) => sum + count(moves, play, play(s, m), depth - 1), 0) : 1;

describe('西洋棋', () => {
  it('開局走法數量跟標準答案一樣', () => {
    expect([1, 2, 3].map((d) => count(chess.moves, chess.play, chess.create(), d))).toEqual([20, 400, 8902]);
  });
  it('入堡、吃過路兵都有', () => {
    const s = { ...chess.create(), board: [...'r   k  r', ...' '.repeat(48), ...'R   K  R'].map((x) => x.trim()) };
    const king = chess.moves(s).filter((m) => m.from === 60).map((m) => m.to);
    expect(king).toEqual(expect.arrayContaining([58, 62]));
    let t = chess.create();
    for (const [from, to] of [[52, 36], [8, 16], [36, 28], [11, 27]]) t = chess.play(t, { from: from!, to: to! });
    expect(chess.moves(t)).toContainEqual(expect.objectContaining({ from: 28, to: 19 }));
    expect(chess.play(t, { from: 28, to: 19 }).board[27]).toBe('');
  });
  it('一開局還沒有分數', () => expect(chess.captured(chess.create())).toBe(0));
  it('認得將死', () => {
    let s = chess.create();
    for (const [from, to] of [[53, 45], [12, 28], [54, 38], [3, 39]]) s = chess.play(s, { from: from!, to: to! });
    expect(chess.status(s)).toBe('mate');
  });
  it('電腦贏得了亂下的人，也不會想太久', () => {
    const random = seeded(5);
    let s = chess.create();
    let slow = 0;
    for (let n = 0; n < 120 && !['mate', 'draw'].includes(chess.status(s)); n++) {
      const start = performance.now();
      const m = s.white ? pick(chess.moves(s), random) : chess.think(s, 0, random)!;
      slow = Math.max(slow, performance.now() - start);
      s = chess.play(s, m);
    }
    expect(['mate', 'draw', 'play', 'check']).toContain(chess.status(s));
    expect(s.board.filter((x) => x && x === x.toUpperCase()).length).toBeLessThan(10);
    expect(slow).toBeLessThan(3000);
  });
});

describe('跳棋', () => {
  it('開局走法數量跟標準答案一樣', () => {
    expect([1, 2, 3, 4].map((d) => count(checkers.moves, checkers.play, checkers.create(), d))).toEqual([7, 49, 302, 1469]);
  });
  it('難的電腦贏簡單的電腦', () => {
    const list = rounds(6, (random) => {
      let s = checkers.create();
      for (let n = 0; n < 160 && checkers.moves(s).length; n++) s = checkers.play(s, checkers.think(s, s.turn === 1 ? 0 : 1, random)!);
      return checkers.count(s, -1) - checkers.count(s, 1);
    });
    stats('跳棋 普通對簡單', list);
    expect(list.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
});

describe('黑白棋', () => {
  it('開局走法數量跟標準答案一樣', () => {
    expect([1, 2, 3, 4].map((d) => count((s: reversi.State) => reversi.moves(s), (s: reversi.State, at: number) => reversi.play(s, at), reversi.create(), d))).toEqual([4, 12, 56, 244]);
  });
  it('困難電腦大多贏得了亂下的人', () => {
    const list = rounds(6, (random) => {
      let s = reversi.create();
      while (reversi.moves(s).length) s = reversi.play(s, s.turn === 1 ? pick(reversi.moves(s), random) : reversi.think(s, 1, random)!);
      return reversi.count(s, -1) - reversi.count(s, 1);
    });
    expect(list.filter((x) => x > 0).length).toBeGreaterThanOrEqual(5);
  });
});

describe('五子棋', () => {
  it('連成五顆就贏', () => {
    const s = gomoku.create();
    for (const at of [0, 20, 1, 21, 2, 22, 3, 23, 4]) gomoku.play(s, at);
    expect(s.line.length).toBeGreaterThanOrEqual(5);
  });
  it('對手快連成五顆時會擋', () => {
    const s = gomoku.create();
    for (const at of [80, 0, 81, 2, 82, 4, 83]) gomoku.play(s, at);
    expect([79, 84]).toContain(gomoku.think(s, 2, seeded(1)));
  });
  /* 一局一個測試，其中一局想太久就看得出來 */
  const results: number[] = [];
  it.each([1, 2, 3, 4, 5, 6])('困難對簡單，第 %i 局', (seed) => {
    const random = seeded(seed + 50);
    const s = gomoku.create();
    while (!s.line.length && !gomoku.isFull(s)) gomoku.play(s, gomoku.think(s, s.turn === 1 ? 0 : 2, random));
    results.push(s.line.length ? s.board[s.last]! : 0);
  });
  it('困難大多贏', () => {
    stats('五子棋 困難對簡單', results);
    expect(results.filter((x) => x === -1).length).toBeGreaterThanOrEqual(4);
  });
});

describe('麻將連連看', () => {
  it('每種牌都是雙數，一開始就有得拿', () => {
    for (let seed = 0; seed < 20; seed++) {
      const tiles = mahjong.create(seeded(seed));
      const kinds = Map.groupBy(tiles, (t) => t.kind);
      for (const list of kinds.values()) expect(list.length % 2).toBe(0);
      expect(mahjong.pairs(tiles).length).toBeGreaterThan(0);
    }
  });
  it('隨便拿加上幾次重洗，大多拆得完', () => {
    const list = stats('麻將 用掉幾次重洗', rounds(20, (random) => {
      const tiles = mahjong.create(random);
      let shuffles = 0;
      while (tiles.some((t) => !t.gone) && shuffles < 20) {
        const list = mahjong.pairs(tiles);
        if (list.length) mahjong.take(tiles, ...pick(list, random));
        else {
          mahjong.reshuffle(tiles, random);
          shuffles++;
        }
      }
      return shuffles;
    }));
    expect(list[10]).toBeLessThanOrEqual(3);
  });
});
