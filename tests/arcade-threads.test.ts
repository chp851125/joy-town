import { describe, expect, it } from 'vitest';
import * as fish from '../src/games/big-fish/logic';
import * as feel from '../src/games/feel-test/logic';
import * as garden from '../src/games/garden-guard/logic';
import * as half from '../src/games/half-cut/logic';
import * as forge from '../src/games/knife-forge/logic';
import { seeded } from '../src/game-kit/random';
import { median, rounds, shake, stats, trayPlayer } from './helpers/player';

describe('強化菜刀', () => {
  const swing = (level: number, roll: number, safe = false) => {
    const { s, choose, tick } = trayPlayer(forge.rules, () => roll);
    Object.assign(s, { level, gold: 999999, safe });
    choose(0);
    tick(0.6);
    return [s.last, s.level];
  };
  it('低等級失敗沒事，中間會退，高等級會碎，護身符擋得住', () => {
    expect([swing(3, 0), swing(3, 0.999), swing(6, 0.999), swing(12, 0.999)]).toEqual([['up', 4], ['stay', 3], ['down', 5], ['down', 11]]);
    const { s, choose, tick } = trayPlayer(forge.rules, (() => { const list = [0.99, 0.1]; return () => list.shift() ?? 0.5; })());
    Object.assign(s, { level: 12, gold: 99999 });
    choose(0);
    tick(0.6);
    expect([s.last, s.level, s.broken]).toEqual(['break', 0, 1]);
    expect(swing(12, 0.999, true)).toEqual(['saved', 12]);
  });
  it('錢不夠不能敲，護身符可以退', () => {
    const { s, choose } = trayPlayer(forge.rules, seeded(1));
    choose(2);
    expect(s.safe).toBe(true);
    choose(2);
    expect([s.safe, s.gold]).toEqual([false, forge.START]);
    s.gold = 0;
    choose(0);
    expect(s.left).toBe(forge.SWINGS);
  });
  it('懂得收手的人賺比較多，硬敲到底的常常賠光', () => {
    const go = (stop: number) => rounds(31, (random) => {
      const { s, choose, tick, time } = trayPlayer(forge.rules, random);
      while (!s.over && time() < 600) {
        tick(0.1 + random() * 0.4);
        if (s.mode !== 'idle') continue;
        choose(s.level >= stop || s.gold < forge.cost(s.level) ? 1 : 0);
      }
      expect(s.over).toBe(true);
      return s.score;
    });
    const [wise, greedy] = [stats('菜刀收手', go(9)), stats('菜刀硬敲', go(20))];
    stats('菜刀太早收', go(4));
    expect(median(wise)).toBeGreaterThan(forge.START * 3);
    expect(median(wise)).toBeGreaterThan(median(greedy));
  });
});

describe('大魚吃小魚', () => {
  it('小的吃得掉，大的會咬人，剛被咬有保護時間', () => {
    const { s, tick } = trayPlayer(fish.rules, seeded(1));
    const at = (r: number) => ({ x: 240, y: 240, vx: 0, r, kind: 0, wave: 0 });
    Object.assign(s, { safe: 0, fish: [at(8)] });
    tick();
    expect([s.eaten, s.hearts]).toEqual([1, 3]);
    s.fish = [at(30)];
    tick();
    tick();
    expect(s.hearts).toBe(2);
  });
  it('會躲的普通玩家至少換過一次地方，全程有東西可以吃', () => {
    const list = stats('大魚到第幾區', rounds(11, (random) => {
      const { s, hand, tick, time } = trayPlayer(fish.rules, random);
      let [aim, hungry, most] = [{ x: 240, y: 240 }, 0, 0];
      while (!s.over && time() < 900) {
        if (random() < 0.13) {
          const bad = s.fish.filter((f) => f.r > s.r).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - a.r - Math.hypot(b.x - s.x, b.y - s.y) + b.r)[0];
          const calm = (f: fish.Fish) => s.fish.every((b) => b.r <= s.r || Math.hypot(b.x + b.vx * 0.4 - f.x, b.y - f.y) > b.r + s.r + 14);
          const good = s.fish.filter((f) => fish.edible(s, f) && f.x > 20 && f.x < 460 && calm(f)).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
          if (bad && Math.hypot(bad.x - s.x, bad.y - s.y) < bad.r + s.r + 34) aim = { x: s.x + (s.x - bad.x), y: s.y + (s.y - bad.y || 1) * 2 };
          else if (!good) aim = { x: 240, y: s.y };
          else aim = { x: good.x + shake(random, 20), y: good.y + shake(random, 20) };
        }
        hand.x = Math.max(0, Math.min(480, aim.x));
        hand.y = Math.max(0, Math.min(480, aim.y));
        tick();
        hungry = s.fish.some((f) => fish.edible(s, f)) ? 0 : hungry + 1 / 60;
        most = Math.max(most, hungry);
      }
      expect(most).toBeLessThan(2.5);
      expect(s.over).toBe(true);
      return s.stage + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(1);
    expect(list[0]).toBeLessThan(5);
  });
});

describe('菜園守衛戰', () => {
  it('升級時時間會停，選了才繼續', () => {
    const { s, tick, down } = trayPlayer(garden.rules, seeded(1));
    s.exp = 99;
    tick();
    const { time } = s;
    expect(s.picks).toHaveLength(3);
    tick(1);
    expect(s.time).toBe(time);
    const c = garden.cardAt(1);
    const skill = garden.skills[s.picks[1]!]!.id;
    const before = s.have[skill];
    down(c.x + 40, c.y + 40);
    expect([s.picks.length, s.have[skill]]).toEqual([0, before + 1]);
  });
  it('站著不動撐不久，會繞圈走位的玩家撐得比較久，也有人能贏', () => {
    const go = (smart: boolean, count: number) => rounds(count, (random) => {
      const { s, hand, tick, choose } = trayPlayer(garden.rules, random);
      let way = 0;
      while (!s.over && s.time < 700) {
        if (s.picks.length) choose(Math.floor(random() * s.picks.length));
        if (smart) {
          /* 往蟲少的方向走，順便撿寶石 */
          let best = -1e9;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const [x, y] = [s.x + Math.cos(a) * 50, s.y + Math.sin(a) * 50];
            let v = Math.cos(a - way) * 0.5 + random() * 0.5;
            for (const b of s.bugs) { const d = Math.hypot(b.x - x, b.y - y) - garden.bugs[b.kind]!.r; if (d < 110) v -= (110 - d) / 22; }
            for (const g of s.gems) { const d = Math.hypot(g.x - x, g.y - y); if (d < 160) v += (160 - d) / 260; }
            if (v > best) (best = v), (hand.keys = Math.round(Math.cos(a)) as 0), (hand.tilt = Math.round(Math.sin(a)) as 0), (hand.x = a);
          }
          way = hand.x;
        }
        tick(0.15);
        expect(s.bugs.length).toBeLessThanOrEqual(garden.CAP + 2);
      }
      expect(s.over, `${s.time} 秒還沒結束`).toBe(true);
      return s.time;
    });
    const [still, moving] = [stats('菜園站著', go(false, 7)), stats('菜園走位', go(true, 11))];
    expect(median(still)).toBeLessThan(200);
    expect(median(moving)).toBeGreaterThan(median(still));
    expect(moving.at(-1)).toBeGreaterThan(garden.LAST);
  }, 20000);
});

describe('切一半', () => {
  it('面積算得對，凹的形狀也一樣', () => {
    const square = [0, 0, 100, 0, 100, 100, 0, 100];
    expect(half.area(square)).toBe(10000);
    expect(half.area(half.clip(square, { x: 30, y: -5 }, { x: 30, y: 200 }, 1)) + half.area(half.clip(square, { x: 30, y: -5 }, { x: 30, y: 200 }, -1))).toBeCloseTo(10000);
    for (const { points } of half.shapes) {
      const [a, b] = [{ x: -200, y: -90 }, { x: 200, y: 60 }];
      expect(half.area(half.clip(points, a, b, 1)) + half.area(half.clip(points, a, b, -1))).toBeCloseTo(half.area(points), 3);
    }
  });
  it('切在正中間接近滿分，切歪扣分，沒切到不算', () => {
    const { s, down, move, up } = trayPlayer(half.rules, seeded(1));
    down(10, 10);
    move(80, 10);
    up();
    expect(s.cut).toBeUndefined();
    down(240, 60);
    move(240, 440);
    up();
    expect(s.score).toBeGreaterThan(98);
  });
  it('每種形狀都放得進場地，手抖的玩家平均六七十分', () => {
    const list = stats('切一半分數', rounds(15, (random) => {
      const { s, down, move, up, tick } = trayPlayer(half.rules, random);
      while (!s.over) {
        for (const v of s.points) expect(v > 20 && v < 460).toBe(true);
        const a = random() * Math.PI;
        const n = s.points.length / 2;
        const [x, y] = [0, 1].map((k) => s.points.reduce((t, v, i) => (i % 2 === k ? t + v / n : t), 0));
        const off = half.target(s.round) === 0.5 ? 0 : 34;
        const [ox, oy] = [x! + Math.sin(a) * off + shake(random, 26), y! - Math.cos(a) * off + shake(random, 26)];
        down(ox - Math.cos(a) * 190, oy - Math.sin(a) * 190);
        move(ox + Math.cos(a) * 190, oy + Math.sin(a) * 190, 4000);
        up();
        tick(2.5);
      }
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(400);
    expect(median(list)).toBeLessThan(950);
  });
});

describe('手感測驗', () => {
  const ring = (wobble: number, end = 6.28) => Array.from({ length: 90 }, (_, i) => { const a = (i / 89) * end; const r = 110 * (1 + Math.sin(a * 3) * wobble); return { x: 240 + Math.cos(a) * r, y: 240 + Math.sin(a) * r }; });
  it('越圓分數越高，沒繞滿一圈不算', () => {
    expect(feel.roundness(ring(0))).toBeGreaterThanOrEqual(98);
    expect(feel.roundness(ring(0.08))!).toBeLessThan(feel.roundness(ring(0.02))!);
    expect(feel.roundness(ring(0, 3))).toBeUndefined();
  });
  it('八題都做得完：完美的手接近滿分，普通的手五六成', () => {
    const go = (size: number) => rounds(9, (random) => {
      const { s, down, move, up, tick } = trayPlayer(feel.rules, random);
      const e = (n: number) => shake(random, n * size);
      while (!s.over) {
        if (s.mode === 'show') {
          tick(0.5);
          continue;
        }
        const { kind } = feel.tests[s.at]!;
        if (kind === 'circle') {
          const w = Math.abs(e(0.12));
          const path = ring(w);
          down(path[0]!.x, path[0]!.y);
          for (const q of path) move(q.x, q.y);
          up();
        } else if (kind === 'timer') {
          down(240, 240);
          tick(Math.max(0.5, s.goal + e(1.2)));
          down(240, 240);
        } else if (kind === 'centre') down(s.box.x + e(22), s.box.y + e(22));
        else if (kind === 'line') {
          const { from, to } = feel.LINE;
          down(from.x, from.y);
          for (let i = 1; i <= 12; i++) move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12 + (i < 12 ? e(16) : 0));
          up();
        } else {
          if (kind === 'count') tick(2);
          const rad = ((s.goal + e(16)) * Math.PI) / 180;
          const x = kind === 'length' ? feel.RIBBON.x + s.goal + e(50) : kind === 'count' ? 50 + ((s.goal + e(5) - 1) / 29) * 380 : 50 + (s.goal + e(0.2)) * 380;
          const [tx, ty] = kind === 'angle' ? [feel.DIAL.x + Math.cos(rad) * 150, feel.DIAL.y - Math.sin(rad) * 150] : [x, 396];
          down(240, 396);
          move(tx, ty);
          up();
        }
        tick(0.1);
      }
      expect(s.marks).toHaveLength(8);
      return s.score;
    });
    expect(stats('手感完美', go(0))[0]).toBeGreaterThan(770);
    const normal = median(stats('手感普通', go(1)));
    expect(normal).toBeGreaterThan(350);
    expect(normal).toBeLessThan(720);
  });
});
