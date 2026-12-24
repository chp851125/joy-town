import { describe, expect, it } from 'vitest';
import * as air from '../src/games/air-hockey/logic';
import * as bowl from '../src/games/bowling/logic';
import * as maze from '../src/games/maze-beans/logic';
import * as pool from '../src/games/pool/logic';
import { steps, type Direction } from '../src/game-kit/pen';
import { seeded } from '../src/game-kit/random';
import { median, rounds, shake, stats, trayPlayer } from './helpers/player';

const ways = Object.keys(steps) as Direction[];

describe('迷宮吃瓜子', () => {
  it('每張迷宮都是 15×15，瓜子全部走得到', () => {
    maze.mazes.forEach((rows, level) => {
      expect(rows).toHaveLength(15);
      for (const row of rows) expect(row).toHaveLength(15);
      const y = rows.findIndex((r) => r.includes('P'));
      const seen = new Set([y * 15 + rows[y]!.indexOf('P')]);
      for (const at of seen) for (const d of ways) {
        const [nx, ny] = [((at % 15) + steps[d][0] + 15) % 15, Math.floor(at / 15) + steps[d][1]];
        if (ny >= 0 && ny < 15 && !maze.wall(level, nx, ny)) seen.add(ny * 15 + nx);
      }
      rows.join('').split('').forEach((c, i) => {
        if (c === '.' || c === 'o') expect(seen.has(i), `第 ${level + 1} 張 ${i % 15},${Math.floor(i / 15)}`).toBe(true);
      });
    });
  });
  it('吃到貓薄荷可以撞貓，平常被貓碰到會少一條命', () => {
    const { s, tick } = trayPlayer(maze.rules, seeded(2));
    tick(1.5);
    Object.assign(s.cats[0]!, { x: s.me.x, y: s.me.y, t: 0, home: 0 });
    s.scared = 5;
    tick(0.05);
    expect([s.cats[0]!.caught, s.hearts, s.score >= 20]).toEqual([true, 3, true]);
    Object.assign(s.cats[1]!, { ...s.me, home: 0 });
    s.scared = 0;
    tick(0.05);
    expect([s.dead, s.hearts]).toEqual([true, 2]);
  });
  it('會閃貓的普通玩家過得了第一關，最後會結束', () => {
    const levels = stats('迷宮關數', rounds(8, (random) => {
      const { s, tick, time } = trayPlayer(maze.rules, random);
      let last = -1;
      while (!s.over && time() < 900) {
        tick(0.05);
        const [w, h] = s.me.moving ? steps[s.me.dir] : [0, 0];
        const at = (s.me.y + h) * 15 + ((s.me.x + w + 15) % 15);
        if (at === last && s.me.moving) continue;
        last = at;
        /* 找最近的瓜子，靠近貓的格子當成牆 */
        const near = (x: number, y: number, r: number) => s.scared <= 1 && s.cats.some((c) => !c.caught && c.home <= 0 && Math.abs(c.x - x) + Math.abs(c.y - y) < r);
        const go = (r: number) => {
          const from = new Map<number, Direction | undefined>([[at, undefined]]);
          for (const [i, first] of from) {
            if (s.beans[i]) return first;
            for (const d of ways) {
              const [nx, ny] = [((i % 15) + steps[d][0] + 15) % 15, Math.floor(i / 15) + steps[d][1]];
              const n = ny * 15 + nx;
              if (!from.has(n) && !maze.wall(s.level, nx, ny) && !near(nx, ny, r)) from.set(n, first ?? d);
            }
          }
          return undefined;
        };
        const d = go(4) ?? go(2) ?? (random() < 0.5 ? ways[Math.floor(random() * 4)] : undefined);
        if (d && random() > 0.04) maze.rules.turn!(s, d, random);
      }
      expect(s.over).toBe(true);
      return s.level;
    }));
    expect(median(levels)).toBeGreaterThanOrEqual(1);
  });
});

describe('桌上氣墊球', () => {
  it('球進對面的門得一分，進五球換下一位', () => {
    const { s, tick } = trayPlayer(air.rules, seeded(1));
    s.wait = 0;
    s.mine = 4;
    Object.assign(s.foe, { x: 90 });
    Object.assign(s.puck, { x: 240, y: 30, vx: 0, vy: -900 });
    tick(0.1);
    expect(s.mine).toBe(5);
    tick(2);
    expect([s.stage, s.mine, s.yours]).toEqual([1, 0, 0]);
  });
  it('球怎麼打都不會跑出桌子或卡住，普通玩家贏得了第一位', () => {
    const list = stats('氣墊球贏幾位', rounds(9, (random) => {
      const { s, hand, tick, time } = trayPlayer(air.rules, random);
      let [ax, ay, stuck, most] = [240, 400, 0, 0];
      while (!s.over && time() < 1500) {
        /* 反應慢一點、有點手抖 */
        if (random() < 0.12) {
          const { puck } = s;
          const strike = puck.y > 250 && puck.vy < 350;
          ax = puck.x + puck.vx * 0.08 + shake(random, 26);
          ay = strike ? puck.y - 6 : 415;
          /* 球跑到背後就先繞回門口，不要把球往角落壓 */
          if (strike && puck.y > s.me.y - 4) [ax, ay] = [puck.x > 240 ? puck.x - 75 : puck.x + 75, 440];
        }
        const far = Math.hypot(ax - hand.x, ay - hand.y);
        const k = Math.min(1, 11 / (far || 1));
        hand.x += (ax - hand.x) * k;
        hand.y += (ay - hand.y) * k;
        tick();
        expect(s.puck.x).toBeGreaterThan(air.LEFT);
        expect(s.puck.x).toBeLessThan(air.RIGHT);
        stuck = Math.hypot(s.puck.vx, s.puck.vy) < 3 ? stuck + 1 / 60 : 0;
        most = Math.max(most, stuck);
      }
      expect(most).toBeLessThan(6);
      expect(s.over).toBe(true);
      return s.stage + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(1);
  });
});

describe('撞球', () => {
  it('打直球會進袋，進了繼續打；白球掉袋換人', () => {
    const { s, tick } = trayPlayer(pool.rules, seeded(1));
    const [c, b] = [s.balls[0]!, s.balls[1]!];
    s.balls.slice(2).forEach((x) => (x.in = true));
    Object.assign(b, { x: 60, y: 92 });
    Object.assign(c, { x: 110, y: 142 });
    pool.shoot(s, Math.atan2(-50, -50), 0.35);
    tick(6);
    expect([s.mine, b.in, s.mode]).toEqual([1, true, 'aim']);
  });
  it('球停得下來、不會跑出桌外，也不會重疊', () => {
    const random = seeded(5);
    for (let n = 0; n < 12; n++) {
      const { s, tick } = trayPlayer(pool.rules, random);
      pool.shoot(s, random() * 6.28, 1);
      let time = 0;
      while (s.mode === 'roll' && time < 20) tick(0.1), (time += 0.1);
      expect(time).toBeLessThan(15);
      const { x, y, w, h } = pool.TABLE;
      for (const b of s.balls) if (!b.in) expect(b.x > x - 5 && b.x < x + w + 5 && b.y > y - 7 && b.y < y + h + 7).toBe(true);
    }
  });
  it('準頭普通的玩家贏得了第一位，最後一位很難', () => {
    const list = stats('撞球贏幾位', rounds(11, (random) => {
      const { s, tick, time } = trayPlayer(pool.rules, random);
      while (!s.over && time() < 3000) {
        if (s.mode === 'aim' && s.turn === 'me') {
          const p = pool.plan(s, 0.04, random);
          pool.shoot(s, p.a, p.power);
        }
        tick(0.2);
      }
      expect(s.over).toBe(true);
      return s.stage + Number(s.won);
    }));
    expect(median(list)).toBeGreaterThanOrEqual(1);
    expect(list[0]).toBeLessThan(3);
  });
});

describe('保齡球', () => {
  it('計分跟真的一樣', () => {
    expect(bowl.total(Array<number>(12).fill(10))).toBe(300);
    expect(bowl.total(Array.from({ length: 21 }, () => 5))).toBe(150);
    expect(bowl.total([10, 3, 4])).toBe(24);
    expect(bowl.total([10, 3])).toBe(0);
    expect(bowl.where([10, 3])).toEqual({ frame: 1, ball: 1 });
    expect(bowl.where([...Array<number>(18).fill(0), 10, 10])).toEqual({ frame: 9, ball: 2 });
    expect(bowl.where(Array<number>(20).fill(4))).toBeUndefined();
    expect(bowl.frames([10, 6, 4]).slice(0, 2).map((f) => f.balls.join(''))).toEqual(['X', '6／']);
  });
  it('滑歪了會洗溝，一般人大概一百分，打得到全倒', () => {
    const wild = trayPlayer(bowl.rules, seeded(3));
    bowl.throwBall(wild.s, 0.32, 0.8, 0);
    wild.tick(6);
    expect(wild.s.rolls).toEqual([0]);
    let strikes = 0;
    const list = stats('保齡球分數', rounds(15, (random) => {
      const { s, down, move, up, tick, time } = trayPlayer(bowl.rules, random);
      while (!s.over && time() < 900) {
        if (s.mode === 'ready') {
          const left = s.pins.filter((p) => p.up && !p.gone);
          const x = left.length === 10 ? 252 : left.reduce((a, p) => a + p.x, 0) / left.length;
          down(x + shake(random, 16), 430);
          move(x + shake(random, 26), 230);
          up();
          tick(0.1);
        }
        tick(0.2);
      }
      expect(s.over).toBe(true);
      strikes += s.rolls.filter((x) => x === 10).length;
      return s.score;
    }));
    expect(strikes).toBeGreaterThan(3);
    expect(median(list)).toBeGreaterThan(70);
    expect(median(list)).toBeLessThan(190);
  });
});
