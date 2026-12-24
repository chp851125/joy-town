import { describe, expect, it } from 'vitest';
import * as apple from '../src/games/apple-ten/logic';
import * as blocks from '../src/games/falling-blocks/logic';
import { seeded } from '../src/game-kit/random';
import { median, rounds, stats } from './helpers/player';

describe('俄羅斯方塊', () => {
  it('七種方塊輪流出現，沒有連續缺很久的', () => {
    const random = seeded(1);
    const s = blocks.create(random);
    const seen = [s.now.kind];
    while (seen.length < 70) {
      s.grid.fill(-1);
      blocks.drop(s, random);
      seen.push(s.now.kind);
    }
    for (let i = 0; i < 70; i += 7) expect(new Set(seen.slice(i, i + 7)).size).toBe(7);
  });
  it('轉四次會回到原來的樣子，不會轉出場外', () => {
    for (let kind = 0; kind < 7; kind++) {
      const s = blocks.create(seeded(1));
      s.now = { kind, x: 3, y: 8, cells: blocks.shapes[kind]!.map(([x, y]) => [x, y]) };
      const before = s.now.cells.map(String).sort();
      for (let i = 0; i < 4; i++) blocks.rotate(s);
      expect(s.now.cells.map(String).sort()).toEqual(before);
      expect([s.now.x, s.now.y]).toEqual([3, 8]);
      blocks.rotate(s);
      for (let i = 0; i < 12; i++) blocks.shift(s, -1);
      expect(blocks.rotate(s)).toBe(true);
      expect(blocks.fits(s, s.now)).toBe(true);
    }
  });
  it('一次填滿四排會一起消掉，上面的往下掉', () => {
    const s = blocks.create(seeded(1));
    const { W, H } = blocks;
    for (let y = H - 4; y < H; y++) for (let x = 0; x < W - 1; x++) s.grid[y * W + x] = 2;
    s.grid[(H - 5) * W] = 5;
    s.now = { kind: 0, x: 7, y: 2, cells: [[2, 0], [2, 1], [2, 2], [2, 3]] };
    expect(blocks.drop(s, seeded(2))).toHaveLength(4);
    expect(s.lines).toBe(4);
    expect(s.score).toBeGreaterThanOrEqual(800);
    expect(s.grid.filter((c) => c >= 0)).toEqual([5]);
    expect(s.grid[(H - 1) * W]).toBe(5);
  });
  it('一次落地前只能收起來一次', () => {
    const random = seeded(1);
    const s = blocks.create(random);
    const kind = s.now.kind;
    expect(blocks.swap(s, random)).toBe(true);
    expect(blocks.swap(s, random)).toBe(false);
    blocks.drop(s, random);
    blocks.swap(s, random);
    expect(s.now.kind).toBe(kind);
  });
  it('普通玩家消得了不少排，也會有疊滿的時候', () => {
    const list = stats('俄羅斯方塊排數', rounds(8, (random) => {
      const s = blocks.create(random);
      const { W, H } = blocks;
      /* 會看高低和洞，但偶爾放錯；升級後思考時間不夠就更常放錯 */
      const cost = (x: number, turns: number) => {
        const q = { ...s, grid: [...s.grid], now: { ...s.now } } as blocks.State;
        for (let i = 0; i < turns; i++) blocks.rotate(q);
        for (let i = 0; i < 6 && blocks.shift(q, -1); i++);
        for (let i = 0; i < x; i++) if (!blocks.shift(q, 1)) return 1e9;
        const to = blocks.landing(q);
        for (const [dx, dy] of to.cells) if (to.y + dy >= 0) q.grid[(to.y + dy) * W + to.x + dx] = 1;
        let [holes, sum, bump, last, full] = [0, 0, 0, -1, 0];
        for (let y = 0; y < H; y++) if (q.grid.slice(y * W, y * W + W).every((c) => c >= 0)) full++;
        for (let c = 0; c < W; c++) {
          let top = 0;
          for (let y = 0; y < H; y++) {
            if (q.grid[y * W + c]! >= 0) top ||= H - y;
            else if (top) holes++;
          }
          sum += top;
          if (last >= 0) bump += Math.abs(top - last);
          last = top;
        }
        return holes * 7 + sum * 0.5 + bump * 0.35 - full * 7;
      };
      while (!s.over && s.lines < 150) {
        const slip = 0.06 + blocks.levelOf(s) * 0.035;
        let best: [number, number, number] = [1e9, 0, 0];
        for (let turns = 0; turns < 4; turns++) for (let x = 0; x < W; x++) {
          const value = cost(x, turns) + (random() < slip ? random() * 60 : 0);
          if (value < best[0]) best = [value, x, turns];
        }
        for (let i = 0; i < best[2]; i++) blocks.rotate(s);
        for (let i = 0; i < 6 && blocks.shift(s, -1); i++);
        for (let i = 0; i < best[1]; i++) blocks.shift(s, 1);
        blocks.drop(s, random);
      }
      return s.lines;
    }));
    expect(median(list)).toBeGreaterThan(15);
  });
  it('不動也會自己落地', () => {
    const random = seeded(1);
    const s = blocks.create(random);
    let landed = 0;
    for (let i = 0; i < 60 * 120 && !s.over; i++) if (blocks.step(s, 1 / 60, true, random)) landed++;
    expect(s.over).toBe(true);
    expect(landed).toBeGreaterThan(5);
  });
});

describe('蘋果湊十', () => {
  it('總和是 10 的倍數，數字都在 1 到 9', () => {
    for (let i = 0; i < 60; i++) {
      const s = apple.create(seeded(i));
      expect(s.cells.reduce((a, b) => a + b, 0) % 10).toBe(0);
      expect(s.cells.every((x) => x >= 1 && x <= 9)).toBe(true);
    }
  });
  it('剛好 10 才消，消過的空位可以框在裡面', () => {
    const s = apple.create(seeded(1));
    s.cells.splice(0, 4, 6, 0, 4, 9);
    expect(apple.take(s, { x1: 0, y1: 0, x2: 3, y2: 0 })).toEqual([]);
    expect(apple.take(s, { x1: 2, y1: 0, x2: 0, y2: 0 })).toEqual([0, 2]);
    expect(s.score).toBe(2);
  });
  it('提示一定框得出 10；普通玩家兩分鐘能收不少', () => {
    const list = stats('蘋果湊十', rounds(12, (random) => {
      const s = apple.create(random);
      let time = 0;
      while (time < apple.TIME) {
        const a = apple.find(s);
        if (!a) break;
        expect(apple.sum(s, a)).toBe(10);
        apple.take(s, a);
        time += 2.2 + random() * 1.6;
      }
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(60);
  });
});
