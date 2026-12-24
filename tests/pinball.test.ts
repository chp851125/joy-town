import { describe, expect, it } from 'vitest';
import * as rules from '../src/games/pinball/logic';
import { seeded } from '../src/game-kit/random';
import { median, rounds, run, stats } from './helpers/player';

const still = () => 0.5;
const put = (s: rules.State, x: number, y: number, vx: number, vy: number) => {
  s.mode = 'play';
  s.balls = [{ x, y, vx, vy, inLane: false, ride: -1, held: 0, still: 0 }];
};
const until = (s: rules.State, seconds: number, type: rules.Event['type']) => {
  for (let i = 0; i < seconds * 60; i++) if (rules.step(s, 1 / 60, still).some((e) => e.type === type)) return true;
  return false;
};

describe('彈珠台', () => {
  it('蓄力越多發得越高，力道不夠會滾回來重發', () => {
    const top = (charge: number) => {
      const s = rules.create(seeded(1));
      s.charge = charge;
      rules.launch(s);
      let high = 640;
      run(2, (dt) => {
        rules.step(s, dt, still);
        high = Math.min(high, s.balls[0]?.y ?? high);
      });
      return high;
    };
    expect(top(1)).toBeLessThan(60);
    expect(top(0.2)).toBeGreaterThan(top(1));
  });
  it('標靶接任務，做完會升一階', () => {
    const s = rules.create(seeded(1));
    put(s, 330, rules.targets[0]!.y, 300, 0);
    expect(until(s, 0.5, 'start')).toBe(true);
    s.mission = rules.missions.findIndex((m) => m.goal === 'bank');
    s.down = [true, false, true];
    put(s, 90, rules.drops[1]!.y, -300, 0);
    expect(until(s, 0.5, 'mission')).toBe(true);
    expect([s.done, s.level, s.mission]).toEqual([1, 1, -1]);
    expect(s.down).toEqual([false, false, false]);
  });
  it('三條滾道都亮就加倍，按擋板可以換亮燈的位置', () => {
    const s = rules.create(seeded(1));
    s.mode = 'play';
    s.lit = [true, false, true];
    rules.shift(s, 1);
    expect(s.lit).toEqual([true, true, false]);
    put(s, rules.lanes[2]!.x, 90, 0, 60);
    expect(until(s, 0.5, 'times')).toBe(true);
    expect(rules.multipliers[s.times]).toBe(2);
  });
  it('衝上坡道會沿著軌道送回左邊', () => {
    const s = rules.create(seeded(1));
    put(s, rules.ramp.x + 1, 380, 0, -600);
    expect(until(s, 0.5, 'ramp')).toBe(true);
    run(1.6, (dt) => void rules.step(s, dt, still));
    expect(s.balls[0]!.x).toBeLessThan(140);
  });
  it('章魚洞可以開多球，剩一顆就結束', () => {
    const s = rules.create(seeded(1));
    s.multi = 'ready';
    put(s, rules.hole.x, rules.hole.y - 20, 0, 60);
    expect(until(s, 1, 'multi')).toBe(true);
    expect(s.balls).toHaveLength(3);
    s.saver = 0;
    s.balls[0]!.y = s.balls[1]!.y = 700;
    rules.step(s, 1 / 60, still);
    expect([s.balls.length, s.multi]).toEqual([1, 'none']);
  });
  it('球掉了結算獎分，推太多次檯子就沒有', () => {
    const lose = (pushes: number) => {
      const s = rules.create(seeded(1));
      put(s, 189, 560, 0, 0);
      for (let i = 0; i < pushes; i++) rules.nudge(s, 1);
      put(s, 189, 700, 0, 0);
      s.bonus = 1000;
      s.times = 1;
      run(3, (dt) => void rules.step(s, dt, still));
      expect([s.left, s.mode]).toEqual([2, 'wait']);
      return s.score;
    };
    expect(lose(0)).toBe(2000);
    expect(lose(4)).toBe(0);
  });
  it('普通玩家打得久，也做得到任務，球不會跑到外面', () => {
    const [done, times, ramps]: [number[], number[], number[]] = [[], [], []];
    const list = stats('彈珠台分數', rounds(12, (random) => {
      const s = rules.create(random);
      const wait: [number, number] = [0, 0];
      let ramp = 0;
      const seconds = run(1200, (dt) => {
        if (s.mode === 'wait') {
          s.charge = 0.3 + random() * 0.7;
          rules.launch(s);
        }
        for (const i of [0, 1] as const) {
          const near = s.balls.some((b) => b.ride < 0 && b.vy > -40 && b.y > 545 && b.y < 605 && Math.abs(b.x - (i ? 224 : 154)) < 20);
          /* 看到球靠近，過一下才按，按住一小段時間 */
          if (near && !s.press[i] && wait[i] <= 0) wait[i] = 0.01 + random() * 0.08;
          if (wait[i] > 0 && (wait[i] -= dt) <= 0) s.press[i] = true;
          if (s.press[i] && !near && random() < 0.12) s.press[i] = false;
        }
        for (const e of rules.step(s, dt, random)) if (e.type === 'ramp') ramp++;
        for (const b of s.balls) if (!(b.x > 5 && b.x < 400 && b.y > 5)) throw new Error(`球跑出去了 ${b.x} ${b.y}`);
        return s.mode === 'over';
      });
      times.push(seconds);
      done.push(s.done);
      ramps.push(ramp);
      return s.score;
    }));
    stats('彈珠台秒數', times.sort((a, b) => a - b));
    stats('彈珠台任務', done.sort((a, b) => a - b));
    stats('彈珠台坡道', ramps.sort((a, b) => a - b));
    expect(median(list)).toBeGreaterThan(10000);
    expect(median(times)).toBeGreaterThan(50);
    expect(times.at(-1)).toBeLessThan(1200);
    expect(done.at(-1)).toBeGreaterThan(0);
  });
});
