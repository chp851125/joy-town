import { describe, expect, it } from 'vitest';
import * as duel from '../src/games/cannon-duel/logic';
import * as flood from '../src/games/color-flood/logic';
import * as pairs from '../src/games/flip-pairs/logic';
import * as choir from '../src/games/frog-choir/logic';
import * as peel from '../src/games/label-peel/logic';
import * as mow from '../src/games/lawn-mow/logic';
import * as melon from '../src/games/melon-bomb/logic';
import * as moon from '../src/games/moon-landing/logic';
import * as grid from '../src/games/number-grid/logic';
import * as odd from '../src/games/odd-color/logic';
import * as cake from '../src/games/pancake-tower/logic';
import * as ice from '../src/games/soft-serve/logic';
import * as stamp from '../src/games/stamp-mark/logic';
import * as cups from '../src/games/three-cups/logic';
import { seeded } from '../src/game-kit/random';
import { median, rounds, shake, stats, trayPlayer } from './helpers/player';

describe('翻牌配對', () => {
  it('記得住最近七張的人過得了前兩關', () => {
    const list = stats('翻牌', rounds(31, (random) => {
      const { s, tick, down, up, time } = trayPlayer(pairs.rules, random);
      let known: number[] = [];
      let level = 0;
      const flip = (i: number) => {
        const b = pairs.spot(s.level, i);
        down(b.x + b.w / 2, b.y + b.h / 2);
        up();
        known = [...known.filter((k) => k !== i), i].slice(-7);
      };
      while (!s.over && time() < 900) {
        tick(0.3);
        if (s.level !== level) [known, level] = [[], s.level];
        if (s.peek > 0 || s.wait > 0) continue;
        known = known.filter((i) => !s.gone[i]);
        const free = s.cards.flatMap((_, i) => (s.gone[i] || s.open.includes(i) ? [] : [i]));
        const twin = (i: number) => known.find((k) => k !== i && s.cards[k] === s.cards[i]);
        const fresh = free.filter((i) => !known.includes(i));
        const any = (l: number[]) => l[Math.floor(random() * l.length)]!;
        const pair = known.find((i) => twin(i) !== undefined);
        flip(s.open.length ? twin(s.open[0]!) ?? any(fresh.length ? fresh : free) : pair ?? any(fresh.length ? fresh : free));
      }
      expect(s.over).toBe(true);
      return s.level + 1;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(3);
  });
});

describe('青蛙合唱團', () => {
  it('照順序點會越唱越長，點錯少一次機會', () => {
    const { s, tick, down } = trayPlayer(choir.rules, seeded(4));
    const sing = (i: number) => { const [x, y] = choir.frogs[i]!; down(x, y); };
    for (let round = 0; round < 8; round++) {
      while (s.mode !== 'copy') tick();
      for (const i of [...s.song]) sing(i);
    }
    while (s.mode !== 'copy') tick();
    expect([s.song.length, s.hearts, choir.members(s)]).toEqual([10, 3, 6]);
    sing((s.song[0]! + 1) % 4);
    expect(s.hearts).toBe(2);
    while (s.mode !== 'copy') tick();
    expect(s.song.length).toBe(10);
  });
});

describe('三個杯子', () => {
  it('杯子換完還是每個位置一個，跟對的人一直過關', () => {
    const { s, tick, down, up } = trayPlayer(cups.rules, seeded(9));
    for (let round = 0; round < 12; round++) {
      while (s.mode !== 'guess') tick();
      expect([...s.place].sort()).toEqual(s.place.map((_, i) => i));
      down(cups.slotX(s.cups, s.place[s.prize]!), 270);
      up();
      tick(1.6);
    }
    expect([s.round, s.hearts, s.cups]).toEqual([12, 3, 5]);
  });
});

describe('找色差', () => {
  it('越來越難，普通眼力看得到二十關左右', () => {
    expect([odd.size(0), odd.size(30)]).toEqual([2, 9]);
    const list = stats('色差', rounds(31, (random) => {
      const { s, tick, down, up } = trayPlayer(odd.rules, random);
      while (!s.over) {
        /* 差越少看越久 */
        tick(0.55 + odd.size(s.level) * 0.05 + (7 / odd.gap(s.level)) * random());
        const n = odd.size(s.level);
        const i = random() < 0.06 ? 0 : s.odd;
        down(20 + ((i % n) + 0.5) * (440 / n), 20 + (Math.floor(i / n) + 0.5) * (440 / n));
        up();
      }
      return s.level;
    }));
    expect(median(list)).toBeGreaterThan(15);
    expect(median(list)).toBeLessThan(45);
  });
});

describe('數字快點', () => {
  it('四回合點得完，點錯加一秒', () => {
    const { s, tick, down, up } = trayPlayer(grid.rules, seeded(6));
    const press = (v: number) => { const b = grid.spot(s.round, s.cells.indexOf(v)); down(b.x + b.c / 2, b.y + b.c / 2); up(); };
    tick(1.5);
    const before = s.t;
    press(5);
    expect([s.next, s.t - before]).toEqual([1, 1]);
    while (!s.over) {
      if (s.rest > 0) tick(0.2);
      else {
        tick(0.9);
        press(s.next);
      }
    }
    expect(s.times).toHaveLength(4);
    expect(s.score).toBeGreaterThan(600);
  });
});

describe('疊鬆餅塔', () => {
  it('大的不能壓小的，照最少步數搬四疊都是滿分', () => {
    const { s, tick, down, up } = trayPlayer(cake.rules, seeded(1));
    const go = (a: number, b: number) => { for (const i of [a, b]) { down(80 + i * 160, 300); up(); } };
    go(0, 2);
    go(0, 2);
    expect(s.moves).toBe(1);
    cake.rules.choose!(s, 1, seeded(1));
    const solve = (n: number, a: number, b: number, c: number) => {
      if (!n) return;
      solve(n - 1, a, c, b);
      go(a, b);
      solve(n - 1, c, b, a);
    };
    for (const n of cake.LEVELS) {
      solve(n, 0, 2, 1);
      tick(1.8);
    }
    expect([s.over, s.perfect]).toEqual([true, 4]);
  });
});

describe('染成一色', () => {
  it('每次都選吃最多的顏色，步數一定夠', () => {
    for (let seed = 0; seed < 8; seed++) {
      const { s, tick, choose } = trayPlayer(flood.rules, seeded(seed));
      while (!s.over) {
        tick(0.2);
        if (s.wait > 0) continue;
        const { n } = flood.LEVELS[s.level]!;
        const rate = [0, 1, 2, 3, 4, 5].map((c) => (c === s.board[0] ? 0 : flood.region(flood.fill(s.board, n, c), n).size));
        choose(rate.indexOf(Math.max(...rate)));
      }
      expect([s.won, s.level]).toEqual([true, 4]);
    }
  });
});

describe('隔山丟布丁', () => {
  it('地形跟著炸開，普通玩家過得了一兩關', () => {
    const list = stats('隔山', rounds(21, (random) => {
      const { s, tick, time } = trayPlayer(duel.rules, random);
      let [error, level] = [1, 0];
      while (!s.over && time() < 1200) {
        tick(0.1);
        if (s.turn || s.ball || s.wait > 0) continue;
        if (s.level !== level) [error, level] = [1, s.level];
        const from = duel.muzzle(s, 0);
        let best = { vx: 200, vy: -200, far: 1e9 };
        for (let v = 180; v <= duel.MAX; v += 12) for (const a of [0.8, 1, 1.2]) {
          const aim = { vx: Math.cos(a) * v, vy: -Math.sin(a) * v };
          const far = Math.abs(duel.land(s, from, aim).x - s.x[1]);
          if (far < best.far) best = { ...aim, far };
        }
        const k = 1 + shake(random, 0.13) * error;
        error *= 0.8;
        s.aim = { vx: best.vx * k, vy: best.vy * k };
        duel.rules.space!(s, random);
      }
      expect(s.over).toBe(true);
      expect(s.ground.every((y) => Number.isFinite(y) && y <= 490)).toBe(true);
      return s.level;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(1);
  });
});

describe('登月小艇', () => {
  it('太快會撞壞，慢慢來的玩家降落得了好幾次', () => {
    const { s, tick } = trayPlayer(moon.rules, seeded(1));
    while (s.mode === 'fly') tick();
    expect(s.mode).toBe('crash');
    const list = stats('登月', rounds(21, (random) => {
      const { s, hand, tick, time } = trayPlayer(moon.rules, random);
      while (!s.over && time() < 400) {
        const pad = s.pads.reduce((a, b) => (b.w > a.w ? b : a));
        const off = pad.x + pad.w / 2 - s.x + shake(random, 14);
        const want = Math.max(-55, Math.min(55, off * 0.7));
        const high = pad.y - 20 - s.y;
        /* 還沒對準平台前先停在半空 */
        const fall = Math.abs(off) > pad.w / 2 - 14 && high < 90 ? 0 : Math.min(48, 16 + high * 0.25);
        const side = want - s.vx;
        hand.hold = s.vy > fall || (Math.abs(side) > 16 && s.vy > -10);
        hand.x = s.x + Math.max(-110, Math.min(110, side * 4));
        tick(0.12);
      }
      return s.level;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(3);
  });
});

describe('西瓜炸彈', () => {
  it('石頭擋得住、木箱擋一格，旁邊的西瓜會一起爆', () => {
    const s = melon.rules.create(seeded(1));
    s.map = s.map.map((v) => (v === 2 ? 0 : v));
    s.range = 3;
    s.map[2] = 2;
    expect(melon.blast(s, 0).sort((a, b) => a - b)).toEqual([0, 1, 2, 11, 22, 33]);
    expect(melon.blast(s, 1).includes(12)).toBe(false);
  });
  it('會躲的玩家清得掉一兩關', () => {
    const list = stats('西瓜', rounds(15, (random) => {
      const { s, hand, tick, choose, time } = trayPlayer(melon.rules, random);
      const { N } = melon;
      while (!s.over && time() < 260) {
        const danger = new Map<number, number>();
        for (const m of s.melons) for (const i of melon.blast(s, m.i)) danger.set(i, 1);
        for (const i of s.fire.keys()) danger.set(i, 1);
        for (const b of s.bugs) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) danger.set((b.ty + dy!) * N + b.tx + dx!, 2);
        const start = s.me.ty * N + s.me.tx;
        const from = new Map([[start, -1]]);
        const near = (i: number) => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter((j) => j >= 0 && j < N * N);
        const list = [start];
        const deep = new Map([[start, 0]]);
        for (const i of list) for (const j of near(i)) if (!from.has(j) && !s.map[j] && !s.melons.some((m) => m.i === j) && danger.get(j) !== 2) {
          from.set(j, i);
          deep.set(j, deep.get(i)! + 1);
          list.push(j);
        }
        const useful = (i: number) => near(i).some((j) => s.map[j] === 2 || s.bugs.some((b) => Math.abs(b.x - (j % N)) + Math.abs(b.y - Math.floor(j / N)) < 1.6));
        const safeAfter = (i: number) => { const will = new Set(melon.blast(s, i)); return list.some((j) => !will.has(j) && !danger.has(j) && (i !== start || deep.get(j)! < 5)); };
        let goal = danger.has(start) ? list.find((i) => !danger.has(i)) : s.melons.length ? start : list.find((i) => !danger.has(i) && (s.items.has(i) || useful(i)) && safeAfter(i));
        if (goal === start && melon.cell(s.me) === start && !s.melons.length && !danger.has(start) && useful(start)) choose(0);
        [hand.keys, hand.tilt] = [0, 0];
        if (goal !== undefined && goal !== start) {
          while (from.get(goal!) !== start) goal = from.get(goal!)!;
          const d = goal! - start;
          /* 前面還在燒就先等 */
          if (danger.has(goal!) && !danger.has(start)) goal = start;
          else if (Math.abs(d) === 1) hand.keys = d as 1 | -1;
          else hand.tilt = Math.sign(d) as 1 | -1;
        }
        tick(0.08);
      }
      return s.level;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(1);
  });
});

describe('蓋郵戳', () => {
  it('蓋過的再蓋會扣分，普通玩家蓋得到二十封以上', () => {
    const list = stats('郵戳', rounds(31, (random) => {
      const { s, tick, down, up } = trayPlayer(stamp.rules, random);
      let aim = shake(random, 14);
      while (!s.over) {
        tick();
        const mail = s.list.find((m) => m.mark === undefined && !m.missed && !m.used);
        if (!mail || mail.x + mail.at < stamp.STAMP + aim) continue;
        down(240, 300);
        up();
        aim = shake(random, 14);
      }
      return s.done;
    }));
    expect(median(list)).toBeGreaterThan(20);
  });
});

describe('霜淇淋', () => {
  it('歪到一邊會倒，跟得上出口的人賣得出好幾支', () => {
    expect(ice.lean([25, 25, 25])).toBeGreaterThan(1);
    const list = stats('霜淇淋', rounds(21, (random) => {
      const { s, hand, tick, choose } = trayPlayer(ice.rules, random);
      while (!s.over) {
        hand.x = s.nozzle + shake(random, 26);
        hand.hold = s.layers.length + s.drops.length < s.want;
        if (s.layers.length >= s.want) choose(0);
        tick(0.15);
      }
      return s.served;
    }));
    expect(median(list)).toBeGreaterThan(5);
    expect(median(list)).toBeLessThan(26);
  });
});

describe('割草', () => {
  it('來回割一定割得完，花旁邊不用割', () => {
    const { s, hand, tick, time } = trayPlayer(mow.rules, seeded(3));
    while (!s.over && time() < 600) {
      const left = s.grass.dirty.reduce((best, on, i) => { if (!on) return best; const d = Math.hypot(((i % s.grass.w) + 0.5) * 12 - s.x, (Math.floor(i / s.grass.w) + 0.5) * 12 - s.y); return d < best[1]! ? [i, d] : best; }, [-1, 1e9]);
      const i = left[0]!;
      Object.assign(hand, { hold: true, x: ((i % s.grass.w) + 0.5) * 12, y: (Math.floor(i / s.grass.w) + 0.5) * 12 });
      tick(0.06);
    }
    expect([s.over, s.lawn]).toEqual([true, 3]);
  });
});

describe('撕標籤', () => {
  const go = (speed: number, warm: boolean) => {
    const { s, hand, tick, down, up, choose, time } = trayPlayer(peel.rules, seeded(1));
    while (!s.over && time() < 400) {
      const j = peel.jobs[s.job]!;
      if (s.rest > 0) { tick(0.2); continue; }
      if (warm && s.heat < 0.5) {
        choose(1);
        down(j.x + j.w / 2, j.y + j.h / 2);
        tick(1.6);
        up();
        choose(0);
      }
      const c = peel.corner(s);
      down(c.x, c.y);
      for (let k = 0; k < 40 && s.grab && s.rest <= 0; k++) { hand.x += speed / 60; tick(); }
      up();
    }
    return s;
  };
  it('慢慢撕都完整，急著撕會破，加熱過可以快一點', () => {
    expect([go(180, false).clean, go(180, false).over]).toEqual([6, true]);
    expect(go(800, false).clean).toBeLessThan(3);
    expect(go(290, true).clean).toBeGreaterThan(go(290, false).clean);
  });
});
