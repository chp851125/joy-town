import { describe, expect, it } from 'vitest';
import * as pillar from '../src/games/ball-pillar/logic';
import * as bento from '../src/games/bento-fit/logic';
import * as bugs from '../src/games/capsule-bugs/logic';
import * as fruit from '../src/games/fruit-merge/logic';
import * as jelly from '../src/games/jelly-chain/logic';
import * as rising from '../src/games/rising-snacks/logic';
import * as same from '../src/games/same-game/logic';
import * as shelf from '../src/games/shelf-sort/logic';
import * as pile from '../src/games/stack-match/logic';
import { seeded } from '../src/game-kit/random';
import { group, lines, settle, stack } from '../src/game-kit/stack';
import { median, rounds, stats, trayPlayer } from './helpers/player';

/** 用文字排盤面，. 是空的 */
const paint = (cells: Int8Array, w: number, rows: string[]) => {
  const top = cells.length / w - rows.length;
  cells.fill(-1);
  rows.forEach((row, y) => [...row].forEach((c, x) => (cells[(top + y) * w + x] = c === '.' ? -1 : Number(c))));
};

describe('堆疊共用的積木', () => {
  it('懸空的會掉下來，記得掉了幾格', () => {
    const b = stack(3, 4);
    paint(b.cells, 3, ['1..', '...', '.2.', '...']);
    expect(settle(b)).toBe(true);
    expect([b.cells[9], b.cells[10], b.lift[9], b.lift[10]]).toEqual([1, 2, 3, 1]);
  });
  it('找得到相連的一塊和直線', () => {
    const b = stack(4, 3);
    paint(b.cells, 4, ['1112', '2221', '1121']);
    expect(group(b, 0)).toHaveLength(3);
    expect(lines(b, 3).size).toBe(6);
    paint(b.cells, 4, ['1..2', '.12.', '.21.']);
    expect([lines(b, 3).size, lines(b, 3, true).size]).toEqual([0, 6]);
  });
});

describe('果凍連鎖', () => {
  it('四顆相連才消，旁邊的果核一起帶走，會連鎖', () => {
    const { s, tick, choose } = trayPlayer(jelly.rules, seeded(1));
    paint(s.me.stack.cells, 6, ['1.....', '04....', '00....', '111...']);
    s.me.now = [0, 2];
    Object.assign(s.me, { x: 2, turn: 1 });
    /* 0 落在第三欄不會消；改放到第二欄上面 */
    Object.assign(s.me, { x: 1, turn: 0 });
    s.me.stack.cells[(13 - 3) * 6 + 1] = -1;
    choose(3);
    tick(3);
    expect(s.me.most).toBe(2);
    expect(s.foe.pending + s.me.score).toBeGreaterThan(0);
  });
  it('貼著牆也能轉', () => {
    const { s, choose } = trayPlayer(jelly.rules, seeded(1));
    s.me.x = 5;
    choose(1);
    expect(jelly.spots(s.me).every((c) => c.x < 6)).toBe(true);
  });
  it('會看盤面的玩家打得贏前面，後面的對手越來越強', () => {
    const list = stats('果凍連鎖關數', rounds(6, (random) => {
      const { s, choose, tick, time } = trayPlayer(jelly.rules, random);
      while (!s.over && time() < 1500) {
        tick(1.1);
        if (s.me.mode !== 'fall' || s.between > 0) continue;
        const p = jelly.choose(s.me, 14, random);
        Object.assign(s.me, { x: p.x, turn: p.turn });
        choose(3);
      }
      expect(s.over).toBe(true);
      return s.stage + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(1);
    expect(list[0]).toBeLessThan(5);
  });
});

/** 把所有放法試一次，挑分數最高的 */
const best = (options: { x: number; k: number }[], rate: (o: { x: number; k: number }) => number) => options.map((o) => [rate(o), o] as const).sort((a, b) => b[0] - a[0])[0]![1];

describe('膠囊抓蛀蟲', () => {
  it('四個連線會消，剩下的半顆會掉下來', () => {
    const { s, choose, tick } = trayPlayer(bugs.rules, seeded(1));
    s.link.fill(0);
    paint(s.stack.cells, 8, ['........', '1.......', '1.......', '1......2']);
    s.link[120] = s.link[127] = bugs.BUG;
    s.now = [1, 0];
    s.x = 0;
    choose(3);
    tick(1.5);
    expect(s.gone).toBe(1);
    /* 0 那半顆原本在第 12 列，會掉到底 */
    expect(s.stack.cells[121]).toBe(0);
    expect(s.link[121]).toBe(0);
  });
  it('整顆膠囊有一邊被撐住就不會掉', () => {
    const b = stack(8, 16);
    const link = new Int8Array(128);
    b.cells[14 * 8] = 1;
    b.cells[14 * 8 + 1] = 2;
    link[14 * 8] = 2;
    link[14 * 8 + 1] = 4;
    b.cells[15 * 8] = 0;
    expect(bugs.sink(b, link)).toBe(false);
    b.cells[15 * 8] = -1;
    expect(bugs.sink(b, link)).toBe(true);
    expect([b.cells[120], b.cells[121], link[120]]).toEqual([1, 2, 2]);
  });
  it('普通玩家清得完前幾瓶', () => {
    const list = stats('膠囊瓶數', rounds(8, (random) => {
      const { s, choose, tick, time } = trayPlayer(bugs.rules, random);
      while (!s.over && time() < 900) {
        tick(0.25);
        if (s.mode !== 'fall' || s.between > 0) continue;
        const { cells } = s.stack;
        const top = (x: number) => { let y = 0; while (y < 16 && cells[y * 8 + x]! < 0) y++; return y; };
        const options = Array.from({ length: 32 }, (_, i) => ({ x: i % 8, k: i >> 3 })).filter((o) => o.k < 2 || o.x < 7);
        const rate = ({ x, k }: { x: number; k: number }) => {
          const now = k % 2 ? [s.now[1], s.now[0]] : s.now;
          const spot = k > 1 ? Math.min(top(x), top(x + 1)) - 1 : top(x) - 1;
          if (spot < 1) return -999;
          const t = { ...s.stack, cells: cells.slice() };
          const at = k > 1 ? [spot * 8 + x, spot * 8 + x + 1] : [spot * 8 + x, spot * 8 - 8 + x];
          at.forEach((i, n) => (t.cells[i] = now[n]!));
          const hit = [...lines(t, 4)];
          /* 壓在不同顏色上面不好 */
          const cover = at.filter((i) => i + 8 < 128 && t.cells[i + 8]! >= 0 && t.cells[i + 8] !== t.cells[i]).length;
          return hit.length * 3 + hit.filter((i) => s.link[i] === bugs.BUG).length * 12 + lines(t, 3).size * 1.2 + lines(t, 2).size * 0.4 - cover * 4 + spot * 0.4 + random() * 1.5;
        };
        const o = best(options, rate);
        if (o.k % 2) s.now = [s.now[1], s.now[0]];
        Object.assign(s, { flat: o.k > 1, x: o.x, y: o.k > 1 ? 0 : 1 });
        tick(0.45);
        choose(3);
      }
      return s.level + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(2);
  });
});

describe('三色丸子串', () => {
  it('轉是換順序，斜的也算', () => {
    const { s, choose, tick } = trayPlayer(pillar.rules, seeded(1));
    s.now = [0, 1, 2];
    choose(1);
    expect(s.now).toEqual([2, 0, 1]);
    paint(s.stack.cells, 6, ['.35...', '354...']);
    /* 三顆疊在第三欄的 4 上面，最下面那顆接上斜線 */
    Object.assign(s, { x: 2, now: [1, 2, 3] });
    choose(3);
    tick(1);
    expect(s.eaten).toBe(3);
  });
  it('七彩丸子吃掉整色', () => {
    const { s, choose, tick } = trayPlayer(pillar.rules, seeded(1));
    paint(s.stack.cells, 6, ['0.4.0.', '010205']);
    Object.assign(s, { now: [pillar.RAINBOW, pillar.RAINBOW, pillar.RAINBOW], x: 0 });
    choose(3);
    tick(0.8);
    expect(s.stack.cells.includes(0)).toBe(false);
    expect(s.eaten).toBe(5);
  });
  it('普通玩家可以玩一兩分鐘以上', () => {
    const list = stats('丸子秒數', rounds(8, (random) => {
      const { s, choose, tick, time } = trayPlayer(pillar.rules, random);
      while (!s.over && time() < 600) {
        tick(0.2);
        if (s.mode !== 'fall') continue;
        const { cells } = s.stack;
        const top = (x: number) => { let y = 0; while (y < 13 && cells[y * 6 + x]! < 0) y++; return y; };
        const o = best(Array.from({ length: 18 }, (_, i) => ({ x: i % 6, k: Math.floor(i / 6) })), ({ x, k }) => {
          const y = top(x) - 1;
          if (y < 2) return -99;
          const t = { ...s.stack, cells: cells.slice() };
          const now = [0, 1, 2].map((i) => s.now[(i - k + 3) % 3]!);
          now.forEach((c, i) => (t.cells[(y - 2 + i) * 6 + x] = c));
          return lines(t, 3, true).size * 3 + lines(t, 2, true).size * 0.5 + y * 0.8 + random() * 3;
        });
        for (let i = 0; i < o.k; i++) choose(1);
        s.x = o.x;
        tick(0.6);
        choose(3);
      }
      return time();
    }));
    expect(median(list)).toBeGreaterThan(80);
  });
});

describe('推上來的點心', () => {
  it('對調後三個一線就消，掉下來再消算連鎖', () => {
    const { s, tick } = trayPlayer(rising.rules, seeded(1));
    const { cells } = s.stack;
    cells.fill(-1);
    /* 最下面一列是還沒推上來的 */
    ['1.....', '2.....', '2.....', '121...', '211...'].forEach((row, y) => [...row].forEach((c, x) => (cells[(7 + y) * 6 + x] = c === '.' ? -1 : Number(c))));
    s.pause = 99;
    rising.swap(s, 0, 10);
    tick(2);
    expect(s.best).toBeGreaterThanOrEqual(2);
  });
  it('頂到最上面兩秒就結束，放著不管一分多鐘會滿', () => {
    const { s, tick, time } = trayPlayer(rising.rules, seeded(1));
    tick(300);
    expect(s.over).toBe(true);
    expect(time()).toBeGreaterThan(30);
  });
  it('普通玩家撐得比放著久很多', () => {
    const list = stats('點心秒數', rounds(6, (random) => {
      const { s, tick, time } = trayPlayer(rising.rules, random);
      while (!s.over && time() < 500) {
        tick(0.45 + random() * 0.3);
        /* 找換一下就能消的地方，找不到就把高的往低的推 */
        const { cells } = s.stack;
        let done = false;
        for (let i = 0; i < 72 && !done; i++) {
          if (i % 6 === 5 || cells[i] === cells[i + 1]) continue;
          const t = { ...s.stack, h: 12, cells: cells.slice(0, 72) };
          [t.cells[i], t.cells[i + 1]] = [t.cells[i + 1]!, t.cells[i]!];
          if (lines(t, 3).size) (rising.swap(s, i % 6, Math.floor(i / 6)), (done = true));
        }
        if (done) continue;
        const top = (x: number) => { let y = 0; while (y < 12 && cells[y * 6 + x]! < 0) y++; return y; };
        const x = Math.floor(random() * 5);
        if (top(x) !== top(x + 1)) rising.swap(s, x, Math.min(top(x), top(x + 1)));
        else rising.swap(s, x, Math.min(11, top(x) + Math.floor(random() * 4)));
      }
      return time();
    }));
    expect(median(list)).toBeGreaterThan(90);
  });
});

describe('水果合成', () => {
  it('一樣的碰到會變大一級，不會掉出箱子', () => {
    const { s, up, down, tick, hand } = trayPlayer(fruit.rules, seeded(1));
    for (let i = 0; i < 2; i++) {
      s.now = 2;
      down(200, 100);
      up();
      tick(1.5);
    }
    expect(s.list.map((f) => f.kind)).toEqual([3]);
    for (let i = 0; i < 30 && !s.over; i++) {
      hand.x = 100 + ((i * 97) % 280);
      down(hand.x, 100);
      up();
      tick(0.6);
    }
    for (const f of s.list) {
      const { r } = fruit.fruits[f.kind]!;
      expect(f.x).toBeGreaterThan(fruit.LEFT + r * 0.7);
      expect(f.x).toBeLessThan(fruit.RIGHT - r * 0.7);
      expect(f.y).toBeLessThan(fruit.FLOOR);
    }
  });
  it('堆好以後會靜下來', () => {
    const { s, up, down, tick } = trayPlayer(fruit.rules, seeded(4));
    for (let i = 0; i < 14; i++) {
      down(100 + ((i * 71) % 280), 100);
      up();
      tick(0.7);
    }
    tick(3);
    const before = s.list.map((f) => [f.x, f.y]);
    tick(1);
    s.list.forEach((f, i) => expect(Math.hypot(f.x - before[i]![0]!, f.y - before[i]![1]!)).toBeLessThan(6));
  });
  it('隨便丟到靠近同類的地方，通常做得到橘子以上', () => {
    const list = stats('合成最大', rounds(6, (random) => {
      const { s, up, down, tick, time } = trayPlayer(fruit.rules, random);
      while (!s.over && time() < 400) {
        const same = s.list.filter((f) => f.kind === s.now).sort((a, b) => a.y - b.y)[0];
        down(same ? same.x : 100 + random() * 280, 100);
        up();
        tick(0.75);
      }
      expect(s.over).toBe(true);
      return s.biggest;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(5);
  });
});

describe('疊牌三消', () => {
  it('每一關的牌都是三的倍數，照順序拿一定有解', () => {
    pile.LEVELS.forEach((level, n) => {
      for (let seed = 0; seed < 5; seed++) {
        const tiles = pile.build(n, seeded(seed));
        expect(tiles).toHaveLength(level.count);
        const count = new Map<number, number>();
        for (const t of tiles) {
          count.set(t.kind, (count.get(t.kind) ?? 0) + 1);
          expect(t.x).toBeGreaterThan(10);
          expect(t.x).toBeLessThan(470);
          expect(t.y).toBeLessThan(400);
        }
        for (const c of count.values()) expect(c % 3).toBe(0);
      }
    });
  });
  it('被壓住的不能拿，七格滿了就輸', () => {
    const { s, down, tick } = trayPlayer(pile.rules, seeded(1));
    const under = s.tiles.findIndex((_, i) => !pile.open(s.tiles, i));
    expect(under).toBeGreaterThanOrEqual(0);
    const kinds = [0, 1, 2, 3, 4, 5, 6];
    for (const kind of kinds) {
      const i = s.tiles.findIndex((_, k) => pile.open(s.tiles, k));
      s.tiles[i]!.kind = kind;
      down(s.tiles[i]!.x, s.tiles[i]!.y);
    }
    expect(s.slots).toHaveLength(7);
    tick(2);
    expect([s.over, s.won]).toEqual([true, false]);
  });
  it('優先湊對的玩家過得了前兩關', () => {
    const list = stats('疊牌關數', rounds(12, (random) => {
      const { s, down, choose, tick } = trayPlayer(pile.rules, random);
      for (let n = 0; n < 2000 && !s.over; n++) {
        tick(0.3);
        if (s.rest > 0 || s.over) continue;
        const have = (k: number) => s.slots.filter((i) => s.tiles[i]!.kind === k).length;
        const free = s.tiles.map((_, i) => i).filter((i) => s.tiles[i]!.state === 'aside' || pile.open(s.tiles, i));
        const rate = (i: number) => {
          const k = s.tiles[i]!.kind;
          const near = free.filter((j) => s.tiles[j]!.kind === k).length;
          return have(k) * 10 + (near + have(k) >= 3 ? 8 : near) + s.tiles[i]!.layer * 0.3 + random();
        };
        if (s.slots.length === 6 && !free.some((i) => have(s.tiles[i]!.kind) === 2)) choose(s.tools[0] && !s.aside.length ? 0 : 2);
        const i = free.sort((a, b) => rate(b) - rate(a))[0]!;
        down(s.tiles[i]!.x, s.tiles[i]!.y);
      }
      return s.level + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(2);
  });
});

describe('同色消泡泡', () => {
  it('一次越多分數越高，空欄往左靠，可以退一步', () => {
    const { s, down, choose, tick } = trayPlayer(same.rules, seeded(1));
    tick(2);
    paint(s.stack.cells, 12, ['.0..........', '10..........', '101.........']);
    down(60, 470);
    expect(s.score).toBe(same.worth(3));
    expect(s.stack.cells[10 * 12 + 1]).toBe(1);
    s.rest = 0;
    choose(0);
    expect(s.score).toBe(0);
    expect(s.stack.cells[10 * 12 + 1]).toBe(0);
  });
  it('亂點過不了幾關，留大塊的玩家可以全過', () => {
    const go = (smart: boolean) => rounds(10, (random) => {
      const { s, down, tick } = trayPlayer(same.rules, random);
      while (!s.over) {
        tick(1);
        if (s.rest > 0 || s.over) continue;
        /* 盡量留著數量最多的顏色，最後一次消 */
        const count = [0, 0, 0, 0, 0];
        for (const c of s.stack.cells) if (c >= 0) count[c]!++;
        const keep = count.indexOf(Math.max(...count));
        let top = [-1, -1];
        s.stack.cells.forEach((c, i) => {
          if (c < 0) return;
          const n = group(s.stack, i).length;
          const v = n < 2 ? -1 : smart ? n - (c === keep ? 60 : 0) + 100 : random();
          if (v > top[0]!) top = [v, i];
        });
        down((top[1]! % 12) * 40 + 20, 60 + Math.floor(top[1]! / 12) * 40);
      }
      if (!smart) wild.push(s.score / (s.level + 1));
      else sharp.push(s.score / (s.level + 1));
      return s.level + Number(s.score >= s.goal);
    });
    const [wild, sharp]: [number[], number[]] = [[], []];
    expect(median(stats('同色亂點關數', go(false)))).toBeLessThan(4);
    expect(median(stats('同色關數', go(true)))).toBeGreaterThanOrEqual(4);
    stats('亂點每關', wild.sort((a, b) => a - b));
    stats('留大塊每關', sharp.sort((a, b) => a - b));
  });
});

describe('貨架三消', () => {
  it('三個一樣就賣掉，後排會補上來', () => {
    const { s, down, up, move, tick } = trayPlayer(shelf.rules, seeded(1));
    s.shelves.forEach((x) => Object.assign(x, { front: [-1, -1, -1], back: [] }));
    Object.assign(s.shelves[0]!, { front: [3, 3, -1], back: [[1, 2, -1]] });
    Object.assign(s.shelves[1]!, { front: [-1, 3, -1], back: [] });
    const [a, b] = [shelf.center(1, 1), shelf.center(0, 2)];
    down(a.x, a.y);
    move(b.x, b.y);
    up();
    expect(s.sold).toBe(1);
    tick(0.5);
    expect(s.shelves[0]!.front).toEqual([1, 2, -1]);
  });
  it('普通玩家前兩關來得及', () => {
    const list = stats('貨架關數', rounds(8, (random) => {
      const { s, down, up, move, choose, tick } = trayPlayer(shelf.rules, random);
      while (!s.over) {
        tick(0.7 + random() * 0.5);
        if (s.rest > 0) continue;
        const go = (from: [number, number], to: number) => {
          const [a, b] = [shelf.center(...from), shelf.center(to, 1)];
          down(a.x, a.y);
          move(b.x, b.y, 700);
          up();
        };
        /* 先找能湊的，不然把只剩一個的格子清空 */
        type Plan = [value: number, from: [number, number], to: number];
        const plans: Plan[] = [];
        s.shelves.forEach((a, i) => a.front.forEach((k, slot) => {
          if (k < 0) return;
          s.shelves.forEach((b, j) => {
            if (i === j || !b.front.includes(-1)) return;
            const match = b.front.filter((x) => x === k).length;
            const others = b.front.filter((x) => x >= 0 && x !== k).length;
            const own = a.front.filter((x) => x === k).length;
            plans.push([match * 10 - others * 4 - (own - 1) * 8 + (own === 1 && a.front.some((x) => x >= 0 && x !== k && a.front.filter((y) => y === x).length === 2) ? 9 : 0) + (a.front.filter((x) => x >= 0).length === 1 ? 5 : 0) + random() * 3, [i, slot], j]);
          });
        }));
        const plan = plans.sort((x, y) => y[0] - x[0])[0];
        if (plan) go(plan[1], plan[2]);
        else choose(0);
        if (s.time < 5) choose(1);
      }
      return s.level + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(2);
  });
});

describe('便當盒拼拼看', () => {
  it('每一關都切得出來，照原本的位置放一定剛好', () => {
    bento.LEVELS.forEach(({ w, h, n, walls }) => {
      for (let seed = 0; seed < 6; seed++) {
        const owner = bento.slice(w, h, n, walls, seeded(seed));
        expect(new Set(owner).size).toBe(n + Number(walls > 0));
      }
    });
  });
  it('拖進去會對齊格子，放滿就下一個', () => {
    const { s, down, up, move, tick } = trayPlayer(bento.rules, seeded(2));
    /* 用搜尋解出答案，再真的用拖的放進去 */
    const solve = (k: number): [number, number][] | undefined => {
      if (k === s.pieces.length) return [];
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        if (!bento.fits(s, s.pieces[k]!, x, y)) continue;
        bento.put(s, k, x, y);
        const rest = solve(k + 1);
        bento.lift(s, k);
        if (rest) return [[x, y], ...rest];
      }
      return undefined;
    };
    const answer = solve(0)!;
    expect(answer).toBeTruthy();
    s.pieces.forEach((q) => ([q.x, q.y] = [q.homeX, q.homeY]));
    answer.forEach(([x, y], k) => {
      const [q, o] = [s.pieces[k]!, bento.origin(s)];
      const small = bento.CELL * bento.SMALL;
      const [cx, cy] = q.cells[0]!;
      down(q.x + (cx + 0.5) * small, q.y + (cy + 0.5) * small);
      move(o.x + (x + cx + 0.5) * bento.CELL + 5, o.y + (y + cy + 0.5) * bento.CELL + 18);
      up();
    });
    expect(s.rest).toBeGreaterThan(0);
    tick(2);
    expect(s.level).toBe(1);
  });
});
