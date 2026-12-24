import { describe, expect, it } from 'vitest';
import * as bubble from '../src/games/bubble-shooter/logic';
import * as cheese from '../src/games/cheese-trap/logic';
import * as code from '../src/games/code-breaker/logic';
import * as crate from '../src/games/crate-push/logic';
import * as divide from '../src/games/divide/logic';
import * as edge from '../src/games/edge-match/logic';
import * as ink from '../src/games/ink-ball/logic';
import * as lights from '../src/games/lights-out/logic';
import * as link from '../src/games/link-link/logic';
import * as mask from '../src/games/mask-match/logic';
import * as match from '../src/games/match-three/logic';
import * as merge from '../src/games/merge-numbers/logic';
import * as mines from '../src/games/minesweeper/logic';
import * as pipes from '../src/games/pipes/logic';
import * as slide from '../src/games/slide-fifteen/logic';
import * as spot from '../src/games/spot-diff/logic';
import * as sudoku from '../src/games/sudoku/logic';
import type { Direction } from '../src/game-kit/pen';
import { pick, seeded, shuffle } from '../src/game-kit/random';
import { median, rounds, run, shake, stats } from './helpers/player';

const ways: Direction[] = ['up', 'down', 'left', 'right'];

describe('數獨', () => {
  it.each(sudoku.levels.map((x) => [x.name, x.holes] as const))('%s 只有一個答案，產生得夠快', (_, holes) => {
    for (let seed = 0; seed < 6; seed++) {
      const start = performance.now();
      const s = sudoku.create(seeded(seed), holes);
      expect(performance.now() - start).toBeLessThan(1500);
      const result = sudoku.solve([...s.cells], 2);
      expect(result.count).toBe(1);
      expect(result.first).toEqual(s.answer);
      expect(s.cells.filter((x) => !x).length).toBeGreaterThanOrEqual(holes - 6);
    }
  });
  it('填錯會記失誤，提示會填對', () => {
    const s = sudoku.create(seeded(1), 40);
    const at = s.cells.indexOf(0);
    expect(sudoku.put(s, at, (s.answer[at]! % 9) + 1)).toBe('wrong');
    expect(s.mistakes).toBe(1);
    expect(sudoku.hint(s, at)).toBe(at);
    expect(s.cells[at]).toBe(s.answer[at]);
  });
});

describe('推箱子', () => {
  it.each(crate.levels.map((_, i) => i))('第 %i 關解得開，箱子和目標一樣多', (i) => {
    const s = crate.create(i);
    expect(s.boxes.length).toBe(s.goals.length);
    expect(crate.solve(s)).toBeGreaterThan(0);
  });
  it('難度大致由淺入深', () => expect(crate.solve(crate.create(0))).toBeLessThan(crate.solve(crate.create(crate.levels.length - 1))));
  it('箱子推不動就不動，還能退一步', () => {
    const s = crate.create(0);
    for (const d of ways) crate.walk(s, d);
    const { me } = s;
    if (crate.walk(s, 'up') || crate.walk(s, 'left')) crate.undo(s);
    expect(s.me).toBe(me);
  });
});

describe('數字滑塊', () => {
  it('一次可以滑一整排', () => {
    const s = { n: 3, cells: [1, 2, 3, 4, 5, 6, 0, 7, 8], moves: 0, time: 0 };
    expect(slide.slide(s, 8)).toBe(2);
    expect(slide.isDone(s)).toBe(true);
    expect(slide.slide(s, 0)).toBe(0);
  });
  it('打亂後一定解得開', () => {
    for (const { n } of slide.levels) for (let seed = 0; seed < 20; seed++) {
      const s = slide.create(seeded(seed), n);
      const list = s.cells.filter(Boolean);
      let swaps = 0;
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => (swaps += Number(a > b))));
      const row = n - Math.floor(s.cells.indexOf(0) / n);
      expect((n % 2 ? swaps : swaps + row - 1) % 2).toBe(0);
      expect(slide.isDone(s)).toBe(false);
    }
  });
});

describe('全鎮熄燈', () => {
  it('每一棟都關得掉，不會比出題的步數多', () => {
    for (let level = 1; level <= lights.LEVELS; level++) for (let seed = 0; seed < 5; seed++) {
      const s = lights.create(seeded(seed), level);
      const list = lights.solution(s);
      expect(list.length).toBeLessThanOrEqual(s.par);
      for (const at of list) lights.tap(s, at);
      expect(lights.isDone(s)).toBe(true);
    }
  });
});

describe('湯圓合體', () => {
  it('一次滾動裡，剛合成的不會再合一次', () => {
    const s = merge.create(seeded(1));
    s.balls = [1, 1, 2].map((size, i) => ({ id: i + 10, at: i, from: i, size, fresh: false }));
    merge.roll(s, 'left', seeded(1));
    expect(s.balls.filter((b) => b.at < 2).map((b) => b.size)).toEqual([2, 2]);
    expect(s.score).toBe(4);
    merge.back(s);
    expect(s.balls).toHaveLength(3);
  });
  it('只會往角落推的玩家也能做到 128 左右', () => {
    const list = stats('湯圓 最大', rounds(20, (random) => {
      const s = merge.create(random);
      while (!merge.isOver(s)) if (!merge.roll(s, 'down', random) && !merge.roll(s, 'left', random) && !merge.roll(s, 'right', random)) merge.roll(s, 'up', random);
      return 2 ** s.best;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(64);
  });
});

describe('水果三連', () => {
  it('一開始沒有現成的三連，但一定有得換', () => {
    for (let seed = 0; seed < 20; seed++) {
      const s = match.create(seeded(seed));
      expect(match.runs(s)).toHaveLength(0);
      expect(match.moves(s).length).toBeGreaterThan(0);
    }
  });
  it('換了不能消就不換；四個變炸彈、五個變彩虹', () => {
    const s = match.create(seeded(1));
    const before = JSON.stringify(s.gems);
    const works = new Set(match.moves(s).map((x) => x.join()));
    const no = Array.from({ length: 63 }, (_, i) => [i, i + 1] as const).find(([a, b]) => match.near(a, b) && !works.has(`${a},${b}`))!;
    expect(match.play(s, ...no)).toBeUndefined();
    expect(JSON.stringify(s.gems)).toBe(before);
    for (const [length, power] of [[4, 'bomb'], [5, 'rainbow']] as const) {
      s.gems = Array.from({ length: 64 }, (_, i) => ({ kind: ((i % 8) + Math.floor(i / 8) * 2) % 5, power: '', drop: 0 }));
      for (let i = 0; i < length; i++) s.gems[i]!.kind = 5;
      match.clear(s);
      expect(s.gems.filter((g) => g?.power).map((g) => g!.power)).toEqual([power]);
    }
  });
  it('過關模式：會看目標的玩家大多過得了，而且不會太簡單', () => {
    const wins = match.levels.map((_, level) => rounds(12, (random) => {
      const s = match.openLevel(level, 0, random);
      while (!match.isWon(s) && !match.isLost(s)) {
        if (!match.moves(s).length) match.remix(s, random);
        /* 只看這一步消掉的，挑最接近目標的；有時候沒看到 */
        const worth = (m: [number, number]) => {
          const t: match.State = structuredClone(s);
          const need = () => t.goal!.want.reduce((a, b) => a + b) + t.goal!.ice.filter(Boolean).length * 2;
          const before = need();
          match.play(t, ...m);
          return before - need() + random() * 3;
        };
        const best = match.moves(s).map((m) => ({ m, v: worth(m) })).sort((a, b) => b.v - a.v)[0]!;
        match.play(s, ...best.m);
        do match.fall(s, random);
        while (match.clear(s));
      }
      return Number(match.isWon(s));
    }).reduce((a, b) => a + b));
    stats('三連 每關過幾次（12 次）', wins);
    expect(Math.min(...wins)).toBeGreaterThanOrEqual(3);
  }, 20000);
  it('連著玩不會卡住', () => {
    const list = stats('三連 分數', rounds(10, (random) => {
      const s = match.create(random);
      for (let turn = 0; turn < 40; turn++) {
        if (!match.moves(s).length) match.remix(s, random);
        match.play(s, ...pick(match.moves(s), random));
        do match.fall(s, random);
        while (match.clear(s));
        expect(s.gems.every(Boolean)).toBe(true);
      }
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(800);
  });
});

describe('點心連連看', () => {
  it('最多轉兩個彎', () => {
    const s = link.create(seeded(1));
    s.cells.fill(-1);
    const at = (x: number, y: number) => y * link.W + x;
    s.cells[at(1, 1)] = s.cells[at(5, 4)] = 0;
    expect(link.connect(s, at(1, 1), at(5, 4))).toBeTruthy();
    s.cells[at(1, 1)] = s.cells[at(3, 1)] = 0;
    s.cells[at(2, 1)] = 1;
    expect(link.connect(s, at(1, 1), at(3, 1))).toHaveLength(4);
    /* 把其中一個完全圍起來 */
    for (const [x, y] of [[4, 4], [6, 4], [5, 3], [5, 5]]) s.cells[at(x!, y!)] = 2;
    expect(link.connect(s, at(1, 1), at(5, 4))).toBeUndefined();
  });
  it('永遠有得連，時間也夠', () => {
    for (let level = 1; level < 6; level++) {
      const random = seeded(level);
      const s = link.create(random, level);
      let pairs = 0;
      while (!link.isClear(s)) {
        const pair = link.findPair(s);
        expect(pair).toBeTruthy();
        link.link(s, ...pair!, random);
        pairs++;
      }
      expect(link.timeOf(level) / pairs).toBeGreaterThan(2.5);
    }
  });
});

describe('踩地雷', () => {
  it('第一下和周圍一定安全，數字正確', () => {
    for (let seed = 0; seed < 20; seed++) {
      const s = mines.create(9, 9, 10);
      mines.open(s, 40, seeded(seed));
      expect(s.lost).toBe(false);
      expect(s.cells[40]!.near).toBe(0);
      s.cells.forEach((c, i) => expect(c.mine || c.near === mines.around(s, i).filter((j) => s.cells[j]!.mine).length).toBe(true));
    }
  });
  it('會照數字推的玩家，簡單難度常常贏', () => {
    const list = rounds(40, (random) => {
      const s = mines.create(9, 9, 10);
      mines.open(s, 40, random);
      while (!s.lost && !mines.isWon(s)) {
        const known = new Set<number>();
        const safe = new Set<number>();
        for (let loop = 0; loop < 3; loop++) s.cells.forEach((c, i) => {
          if (!c.open || !c.near) return;
          const hidden = mines.around(s, i).filter((j) => !s.cells[j]!.open && !safe.has(j));
          if (hidden.length === c.near) for (const j of hidden) known.add(j);
          if (hidden.filter((j) => known.has(j)).length === c.near) for (const j of hidden) if (!known.has(j)) safe.add(j);
        });
        const next = [...safe][0] ?? pick([...s.cells.keys()].filter((i) => !s.cells[i]!.open && !known.has(i)), random);
        mines.open(s, next, random);
      }
      return Number(mines.isWon(s));
    });
    stats('踩地雷 勝率', [list.reduce((a, b) => a + b, 0) / list.length]);
    expect(list.reduce((a, b) => a + b, 0)).toBeGreaterThan(20);
  });
});

describe('接水管', () => {
  it('轉得通，而且時間夠轉', () => {
    for (let level = 1; level < 9; level++) {
      const s = pipes.create(seeded(level), level);
      const open = s.pipes.reduce((sum, p) => sum + [1, 2, 4, 8].filter((b) => p & b).length, 0);
      const used = s.pipes.filter(Boolean).length;
      expect(open).toBeGreaterThanOrEqual(2 * (used - 1));
      expect(pipes.isDone(s)).toBe(false);
      expect(pipes.timeOf(level) / used).toBeGreaterThan(1);
    }
  });
  it('四次轉回原樣', () => {
    for (let p = 0; p < 16; p++) expect(pipes.rotate(pipes.rotate(pipes.rotate(pipes.rotate(p))))).toBe(p);
  });
});

describe('四邊對對碰', () => {
  it.each(edge.levels.map((_, i) => i))('第 %i 關拼得起來', (level) => {
    const s = edge.create(seeded(level + 3), level);
    const size = s.n * s.n;
    let steps = 0;
    const solve = (slot: number): boolean => {
      if (slot === size) return true;
      if (steps++ > 200000) return false;
      for (let from = size; from < size * 2; from++) {
        if (!edge.move(s, from, slot)) continue;
        if (solve(slot + 1)) return true;
        s.slots[from] = s.slots[slot]!;
        s.slots[slot] = -1;
      }
      return false;
    };
    expect(solve(0)).toBe(true);
    expect(edge.isDone(s)).toBe(true);
  });
});

describe('猜顏色密碼', () => {
  it('重複的顏色不會多算', () => {
    expect(code.compare([0, 0, 1, 2], [0, 1, 0, 0])).toEqual({ exact: 1, near: 2 });
    expect(code.compare([3, 3, 3, 3], [3, 1, 1, 1])).toEqual({ exact: 1, near: 0 });
  });
  it('每次都照線索猜，八次內幾乎都猜得到', () => {
    const list = stats('猜密碼 次數', rounds(40, (random) => {
      const s = code.create(random);
      for (let result = 'next'; result === 'next'; ) {
        do s.guess = Array.from({ length: 4 }, () => Math.floor(random() * code.COLORS));
        while (s.rows.some((r) => JSON.stringify(code.compare(s.guess, r.guess)) !== JSON.stringify({ exact: r.exact, near: r.near })));
        result = code.submit(s);
      }
      return s.solved ? s.rows.length : 99;
    }));
    expect(list[36]).toBeLessThanOrEqual(code.TRIES);
  });
});

describe('隔開彈球', () => {
  it('普通玩家過得了前幾關', () => {
    const list = stats('隔開彈球 關卡', rounds(16, (random) => {
      let s = divide.create(random);
      let wait = 1;
      run(400, (dt) => {
        if ((wait -= dt) < 0 && !s.growing.length) {
          const spots = Array.from({ length: 30 }, () => ({ x: Math.floor(random() * divide.W), y: Math.floor(random() * divide.H), up: random() < 0.5 }))
            .filter((q) => !s.solid[q.y * divide.W + q.x]);
          const far = (q: (typeof spots)[0]) => Math.min(...s.balls.map((b) => (q.up ? Math.abs(b.x - q.x) : Math.abs(b.y - q.y))));
          const best = spots.sort((a, b) => far(b) - far(a))[Math.floor(random() * 3)];
          if (best) divide.build(s, best.x, best.y, best.up);
          wait = 0.7 + random() * 0.6;
        }
        if (divide.step(s, dt).includes('clear')) s = divide.create(random, s.level + 1, s.hearts + 1, s.score);
        return s.hearts <= 0;
      });
      return s.level;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(2);
  });
});

describe('困住貓', () => {
  it('一整排箱子可以一起推，推到牆就不動', () => {
    const s = cheese.create(seeded(1));
    s.cells.fill('empty');
    s.cats = [];
    s.me = cheese.W * 3 + 1;
    s.cells[s.me + 1] = s.cells[s.me + 2] = 'box';
    expect(cheese.walk(s, 'right')).toBe('push');
    expect(s.cells[cheese.W * 3 + 4]).toBe('box');
    s.cells.fill('box');
    expect(cheese.walk(s, 'right')).toBe('');
  });
  it('四周圍起來，貓就會打瞌睡並過關', () => {
    const s = cheese.create(seeded(1));
    const at = cheese.W * 5 + 5;
    s.cells.fill('box');
    s.cells[at] = 'empty';
    s.cells[0] = 'empty';
    s.me = 0;
    s.cats = [{ at, asleep: false }];
    expect(cheese.step(s, 2, seeded(1))).toEqual(['asleep', 'clear']);
  });
});

describe('墨水彈珠', () => {
  it('線擋得住球，擋一次就消失', () => {
    const s = ink.create();
    s.wait = 99;
    s.balls = [{ x: 120, y: 300, vx: 100, vy: 0, color: 0, age: 2 }];
    s.strokes = [[170, 250, 170, 350]];
    const events: string[] = [];
    run(1, (dt) => void events.push(...ink.step(s, dt, seeded(1)).map((e) => e.type)));
    expect(events).toContain('bounce');
    expect(s.strokes).toHaveLength(0);
    expect(s.balls[0]!.vx).toBeLessThan(0);
  });
  it('放著不管也撐得了一下子，球不會跑出去', () => {
    const list = stats('墨水彈珠 放著', rounds(16, (random) => {
      const s = ink.create();
      return run(300, (dt) => {
        ink.step(s, dt, random);
        for (const b of s.balls) expect(b.x > 0 && b.x < 640 && b.y > 0 && b.y < 480).toBe(true);
        return s.hearts <= 0;
      });
    }));
    expect(median(list)).toBeGreaterThan(15);
  });
});

describe('射泡泡', () => {
  it('普通玩家大多清得掉第一關', () => {
    const list = stats('射泡泡 剩幾顆', rounds(12, (random) => {
      const s = bubble.create(random);
      for (let n = 0; n < 90 && !bubble.isClear(s) && !bubble.isLost(s); n++) {
        let best = -1;
        let angle = -Math.PI / 2;
        for (let a = -Math.PI + 0.2; a < -0.2; a += 0.06) {
          const { cell } = bubble.trace(s, a);
          if (cell < 0) continue;
          const group = new Set([cell]);
          for (const i of group) for (const j of bubble.around(s, i)) if (s.cells[j] === s.now) group.add(j);
          const value = group.size + (group.size > 2 ? 5 : 0) + (bubble.ROWS - cell / bubble.COLS) * 0.1;
          if (value > best) [best, angle] = [value, a];
        }
        const { cell } = bubble.trace(s, angle + shake(random, 0.03));
        if (cell < 0) break;
        bubble.land(s, cell, random);
      }
      return s.cells.filter(Boolean).length;
    }));
    expect(list.filter((x) => !x).length).toBeGreaterThan(5);
  });
});

describe('猜面具', () => {
  it('記得住一半的玩家，過得了第一輪', () => {
    const list = stats('猜面具 輪數', rounds(30, (random) => {
      let s = mask.create(random);
      for (let safe = 0; safe < 20 && s.lives > 0; safe++) {
        const memory = new Set(s.masks.keys().filter(() => random() < 0.65));
        mask.step(s, 10);
        while (!mask.isClear(s) && s.lives > 0) {
          const left = shuffle([...s.masks.keys()].filter((i) => !s.masks[i]!.gone), random);
          const a = left.find((i) => memory.has(i)) ?? left[0]!;
          const b = left.find((i) => i !== a && memory.has(i) && s.masks[i]!.kind === s.masks[a]!.kind) ?? left.find((i) => i !== a && !memory.has(i)) ?? left.find((i) => i !== a)!;
          for (const i of [a, b]) {
            mask.flip(s, i);
            if (random() < 0.85) memory.add(i);
          }
          mask.step(s, 5);
        }
        if (s.lives > 0) s = mask.create(random, s.round + 1, s.score, Math.min(mask.LIVES, s.lives + 3));
      }
      return s.round;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(2);
  });
});

describe('找不同', () => {
  it('左右真的有五個地方不一樣', () => {
    for (let level = 1; level < 10; level++) {
      const s = spot.create(seeded(level), level);
      expect(s.left.filter((x, i) => JSON.stringify(x) !== JSON.stringify(s.right[i]))).toHaveLength(spot.DIFFS);
      for (const i of s.diffs) expect(spot.guess(s, s.left[i]!.x, s.left[i]!.y)).toBe(i);
      expect(spot.isClear(s)).toBe(true);
    }
  });
});
