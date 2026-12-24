import { describe, expect, it } from 'vitest';
import * as big from '../src/games/big-two/logic';
import * as bus from '../src/games/bus-jam/logic';
import * as nono from '../src/games/nonogram/logic';
import * as potion from '../src/games/potion-sort/logic';
import type { Card } from '../src/game-kit/cards';
import { seeded } from '../src/game-kit/random';
import { rounds, stats } from './helpers/player';

describe('數織', () => {
  for (const [size, group] of nono.sizes.entries()) it.each(group.list.map((x) => [x.name, x] as const))(`${group.name}　%s 不用猜就解得開`, (_, puzzle) => {
    expect(new Set(puzzle.rows.map((r) => r.length))).toEqual(new Set([puzzle.rows.length]));
    const s = nono.load(size, puzzle);
    expect(nono.solve(s).filter((x) => !x).length).toBe(0);
    s.cells = nono.solve(s);
    expect(nono.isDone(s)).toBe(true);
  });
  it('一直按提示也解得完，分數比較低', () => {
    const s = nono.create(1, seeded(1));
    s.cells[0] = s.answer[0] ? 2 : 1;
    while (nono.hint(s, seeded(s.hints)) >= 0);
    expect(nono.isDone(s)).toBe(true);
    expect(nono.score(s)).toBe(20);
  });
});

describe('藥水分類', () => {
  it.each(potion.levels.map((_, i) => i))('第 %i 關發出來的都有解，照著倒就過關', (level) => {
    for (let seed = 0; seed < 4; seed++) {
      const s = potion.open(level, 0, seeded(seed));
      for (const [from, to] of potion.solve(s.tubes)!) expect(potion.move(s, from, to)).toBe(true);
      expect(potion.isDone(s.tubes)).toBe(true);
    }
  });
  it('不同色不能倒，退得回去', () => {
    const s = potion.open(0, 0, seeded(3));
    s.tubes = [[0, 1], [1, 1, 1], [0, 0, 0], []];
    expect(potion.move(s, 0, 2)).toBe(false);
    expect(potion.move(s, 0, 1)).toBe(true);
    expect(s.tubes[1]).toEqual([1, 1, 1, 1]);
    potion.undo(s);
    expect(s.tubes[0]).toEqual([0, 1]);
  });
});

describe('塞車上公車', () => {
  it.each(bus.levels.map((_, i) => i))('第 %i 關一定有解，每種乘客剛好坐滿', (level) => {
    for (let seed = 0; seed < 12; seed++) {
      const s = bus.create(level, seeded(seed));
      expect(bus.works(s)).toBe(true);
      expect(s.grid.filter((x) => x >= 0)).toHaveLength(s.buses.length * bus.SEATS);
    }
  });
  it('會先看顏色的玩家大多過得了，亂點的後面會輸不少', () => {
    const win = (level: number, smart: boolean) => rounds(30, (random) => {
      const s = bus.create(level, random);
      while (!bus.isWon(s) && !bus.isLost(s)) {
        const list = bus.free(s).filter((i) => s.grid[i] === s.buses[0] || s.bench.length < bus.BENCH);
        /* 先走顏色對的；沒有的話，挑走掉之後能放出對的乘客的 */
        const after = (i: number) => {
          const t = bus.copy(s);
          bus.tap(t, i);
          return bus.free(t).filter((k) => t.grid[k] === t.buses[0]).length + (t.bench.includes(t.buses[1]!) ? 0.5 : 0);
        };
        const best = smart ? list.toSorted((a, b) => Number(s.grid[b] === s.buses[0]) - Number(s.grid[a] === s.buses[0]) || after(b) - after(a))[0]! : list[Math.floor(random() * list.length)]!;
        bus.tap(s, best);
      }
      return Number(bus.isWon(s));
    }).reduce((a, b) => a + b);
    const smart = bus.levels.map((_, i) => win(i, true));
    const wild = bus.levels.map((_, i) => win(i, false));
    stats('公車 會想的（30 局贏幾局）', smart);
    stats('公車 亂點的', wild);
    expect(Math.min(...smart)).toBeGreaterThan(8);
    expect(wild.at(-1)).toBeLessThan(smart.at(-1)! * 0.7);
  });
});

const suits = { S: 0, H: 1, C: 2, D: 3 } as Record<string, number>;
const ranks = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const cards = (text: string): Card[] => text.split(' ').map((x) => ({ id: suits[x[0]!]! * 13 + ranks.indexOf(x.slice(1)) - 1, suit: suits[x[0]!]!, rank: ranks.indexOf(x.slice(1)), up: true }));
describe('大老二', () => {
  const read = (text: string) => big.read(cards(text));
  it('認得每種牌型', () => {
    expect(read('S2')?.kind).toBe('single');
    expect(read('S7 H7')?.kind).toBe('pair');
    expect(read('S7 H8')).toBeUndefined();
    expect(read('S7 H7 D7')).toBeUndefined();
    expect(read('S3 H4 D5 C6 S7')?.kind).toBe('straight');
    expect(read('S10 HJ DQ CK SA')?.kind).toBe('straight');
    expect(read('SJ HQ DK CA S2')).toBeUndefined();
    expect(read('S9 H9 D9 C4 S4')?.kind).toBe('house');
    expect(read('S9 H9 D9 C9 S4')?.kind).toBe('four');
    expect(read('H3 H4 H5 H6 H7')?.kind).toBe('flush');
  });
  it('大小照台灣的規則', () => {
    const beat = (a: string, b: string) => big.canBeat(read(a)!, read(b));
    expect(beat('C2', 'SA')).toBe(true);
    expect(beat('S5', 'H5')).toBe(true);
    expect(beat('D5', 'C5')).toBe(true);
    expect(beat('S2 H3 D4 C5 S6', 'S10 HJ DQ CK SA')).toBe(true);
    expect(beat('S3 H4 D5 C6 S7', 'SA H2 D3 C4 S5')).toBe(true);
    expect(beat('S9 H9 D9 C4 S4', 'S3 H4 D5 C6 S7')).toBe(false);
    expect(beat('S9 H9 D9 C9 S4', 'S2')).toBe(true);
    expect(beat('H3 H4 H5 H6 H7', 'S2 H2 D2 C2 S4')).toBe(true);
    expect(beat('S4 H4', 'S3')).toBe(false);
  });
  it('四家都給電腦打，每局都打得完，輸贏加起來是零', () => {
    const wins = [0, 0, 0, 0];
    for (let seed = 0; seed < 60; seed++) {
      const s = big.create(seeded(seed));
      expect(s.hands[s.turn]!.some((c) => c.suit === 2 && c.rank === 3)).toBe(true);
      let turns = 0;
      while (s.phase === 'play' && turns++ < 400) {
        const move = big.think(s);
        if (move) expect(big.play(s, move)).toBe(true);
        else expect(big.pass(s)).toBe(true);
      }
      expect(s.phase).toBe('round');
      expect(s.gains.reduce((a, b) => a + b)).toBe(0);
      wins[s.gains.findIndex((x) => x > 0)]!++;
    }
    for (const w of wins) expect(w).toBeGreaterThan(5);
  });
});
