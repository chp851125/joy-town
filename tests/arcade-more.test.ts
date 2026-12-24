import { describe, expect, it } from 'vitest';
import * as cake from '../src/games/cake-tower/logic';
import * as golf from '../src/games/mini-golf/logic';
import * as guess from '../src/games/number-guess/logic';
import * as paper from '../src/games/paper-toss/logic';
import * as jump from '../src/games/power-jump/logic';
import { inside } from '../src/game-kit/pen';
import { seeded } from '../src/game-kit/random';
import { median, rounds, shake, stats, trayPlayer } from './helpers/player';

/** 點在多邊形裡面嗎 */
const within = (edge: number[], x: number, y: number) => {
  let hit = false;
  for (let i = 0; i < edge.length; i += 2) {
    const j = (i + 2) % edge.length;
    const [x1, y1, x2, y2] = [edge[i]!, edge[i + 1]!, edge[j]!, edge[j + 1]!];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
};

describe('迷你高爾夫', () => {
  /** 到洞口要走多遠，用格子算，繞過牆 */
  const far = golf.holes.map((h) => {
    const map = new Map<number, number>();
    const open = (x: number, y: number) => within(h.edge, x, y) && !(h.blocks ?? []).some((b) => inside(b, { x, y }, 8));
    const key = (x: number, y: number) => Math.round(y / 12) * 100 + Math.round(x / 12);
    map.set(key(h.cup.x, h.cup.y), 0);
    for (const [k, d] of map) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = k + dx! + dy! * 100;
      if (!map.has(n) && open((n % 100) * 12, Math.floor(n / 100) * 12)) map.set(n, d + 12);
    }
    return (x: number, y: number) => map.get(key(x, y)) ?? 999;
  });
  it('九個洞都走得到，球座和洞都在場地裡', () => {
    golf.holes.forEach((h, i) => {
      expect(within(h.edge, h.tee.x, h.tee.y) && within(h.edge, h.cup.x, h.cup.y)).toBe(true);
      expect(far[i]!(h.tee.x, h.tee.y), `第 ${i + 1} 洞`).toBeLessThan(990);
    });
  });
  it('輕推停在路上，直直推會進洞，太用力會飛過去', () => {
    const go = (power: number, time: number) => {
      const { s, tick } = trayPlayer(golf.rules, seeded(1));
      golf.putt(s, -Math.PI / 2, power);
      tick(time);
      return s.card.length ? 'in' : s.mode;
    };
    expect([go(0.5, 3), go(1, 0.6)]).toEqual(['in', 'roll']);
    const { s, tick } = trayPlayer(golf.rules, seeded(1));
    golf.putt(s, -Math.PI / 2, 0.1);
    tick(4);
    expect([s.mode, s.ball.y < 395, s.ball.y > 200]).toEqual(['aim', true, true]);
  });
  it('普通玩家打得完九洞，球不會跑到外面', () => {
    const list = stats('高爾夫桿數', rounds(6, (random) => {
      const { s, tick, time } = trayPlayer(golf.rules, random);
      while (!s.over && time() < 1500) {
        if (s.mode === 'aim') {
          let best = [1e9, 0, 0.5];
          for (let i = 0; i < 24; i++) {
            const [a, power] = [random() * 6.283, 0.12 + random() * 0.7];
            const t = { ...s, ball: { ...s.ball }, card: [...s.card] };
            golf.putt(t, a, power);
            for (let k = 0; k < 480 && t.mode === 'roll'; k++) golf.rules.step(t, 1 / 60, random, {} as never);
            const v = t.mode === 'in' ? -100 : far[s.hole]!(t.ball.x, t.ball.y);
            if (v < best[0]!) best = [v, a, power];
          }
          golf.putt(s, best[1]! + shake(random, 0.05), Math.min(1, best[2]! * (1 + shake(random, 0.08))));
        }
        tick(0.1);
        const h = golf.holes[s.hole]!;
        expect(within(h.edge, s.ball.x, s.ball.y), `第 ${s.hole + 1} 洞 ${s.ball.x},${s.ball.y}`).toBe(true);
      }
      expect(s.over).toBe(true);
      return s.card.reduce((a, b) => a + b, 0);
    }));
    expect(median(list)).toBeLessThan(45);
  });
});

describe('廢紙投籃', () => {
  it('風會把紙團吹歪，角度抓對就會進', () => {
    const { s, tick } = trayPlayer(paper.rules, seeded(4));
    Object.assign(s, { wind: 4 });
    expect(paper.drift(s)).toBeGreaterThan(20);
    paper.toss(s, paper.ideal(s), seeded(1));
    tick(1);
    expect([s.made, s.hearts]).toEqual([1, 3]);
  });
  it('有手抖的玩家大概丟進十幾個', () => {
    const list = stats('廢紙進球', rounds(21, (random) => {
      const { s, down, move, up, tick, time } = trayPlayer(paper.rules, random);
      while (!s.over && time() < 900) {
        if (!s.fly) {
          const a = paper.ideal(s) + shake(random, 0.12);
          down(240, 420);
          move(240 + Math.sin(a) * 160, 420 - Math.cos(a) * 160, 1500);
          up();
        }
        tick(0.2);
      }
      expect(s.over).toBe(true);
      return s.made;
    }));
    expect(median(list)).toBeGreaterThan(5);
    expect(median(list)).toBeLessThan(60);
  });
});

describe('疊蛋糕塔', () => {
  it('對準是完美，歪了切掉，完全沒碰到就結束', () => {
    const { s, tick } = trayPlayer(cake.rules, seeded(1));
    s.now.x = 243;
    cake.place(s);
    expect([s.combo, s.layers[1]!.w]).toEqual([1, cake.WIDE]);
    s.now.x = 280;
    cake.place(s);
    expect([s.combo, s.layers[2]!.w, s.layers[2]!.x, s.bits[0]!.w]).toEqual([0, cake.WIDE - 40, 260, 40]);
    s.now.x = 20;
    cake.place(s);
    tick(2);
    expect(s.over).toBe(true);
  });
  it('普通玩家疊得到十幾層', () => {
    const list = stats('蛋糕層數', rounds(21, (random) => {
      const { s, tick, down, time } = trayPlayer(cake.rules, random);
      while (!s.over && time() < 900) {
        tick();
        const last = s.layers.at(-1)!;
        const late = shake(random, 0.09);
        if (s.fall <= 0 && Math.sign(last.x - s.now.x) === s.way && Math.abs(last.x - s.now.x) < cake.speed(s) / 60) {
          tick(0.017 * Math.max(0, Math.round((late * 60) / 1.2)));
          down(200, 200);
        }
      }
      return cake.height(s);
    }));
    expect(median(list)).toBeGreaterThan(9);
    expect(median(list)).toBeLessThan(150);
  });
});

describe('蓄力跳', () => {
  it('按越久跳越遠，跳到正中央有加分，跳歪會掉水裡', () => {
    const { s, tick, down, up } = trayPlayer(jump.rules, seeded(2));
    const need = jump.holdFor(s.blocks[1]!.x - s.x);
    down(1, 1);
    s.charge = need;
    up();
    tick(1);
    expect([s.jumps, s.combo, s.score]).toEqual([1, 1, 20]);
    down(1, 1);
    s.charge = 1.15;
    s.blocks[1]!.x = s.x + 130;
    up();
    tick(3);
    expect([s.hearts, s.mode, s.jumps]).toEqual([2, 'stand', 1]);
  });
  it('每個台座都跳得到，普通玩家跳得過十幾個', () => {
    const list = stats('蓄力跳次數', rounds(21, (random) => {
      const { s, tick, down, up, time } = trayPlayer(jump.rules, random);
      while (!s.over && time() < 900) {
        tick(0.1);
        if (s.mode !== 'stand') continue;
        const far = jump.blockX(s.blocks[1]!, s.time + 1) - s.x;
        expect(far).toBeLessThan(jump.reach(jump.FULL));
        down(1, 1);
        tick(jump.holdFor(far + shake(random, 62)));
        up();
      }
      return s.jumps;
    }));
    expect(median(list)).toBeGreaterThan(7);
    expect(median(list)).toBeLessThan(200);
  });
});

describe('1A2B 猜數字', () => {
  it('算得對幾 A 幾 B', () => {
    expect(guess.check([1, 2, 3, 4], [1, 2, 3, 4])).toEqual({ a: 4, b: 0 });
    expect(guess.check([1, 2, 3, 4], [4, 3, 2, 1])).toEqual({ a: 0, b: 4 });
    expect(guess.check([0, 9, 8, 7], [0, 8, 1, 2])).toEqual({ a: 1, b: 1 });
  });
  it('答案沒有重複數字，同一個數字不能打兩次', () => {
    const { s, choose } = trayPlayer(guess.rules, seeded(9));
    expect(new Set(s.answer).size).toBe(4);
    [0, 0, 1, 11].forEach(choose);
    expect([s.typing, s.list.length]).toEqual([[1, 2], 0]);
    choose(10);
    expect(s.typing).toEqual([1]);
  });
  it('會排除的玩家大多猜得出來', () => {
    const all: number[][] = [];
    for (let i = 0; i < 10000; i++) {
      const d = [Math.floor(i / 1000), Math.floor(i / 100) % 10, Math.floor(i / 10) % 10, i % 10];
      if (new Set(d).size === 4) all.push(d);
    }
    const list = stats('1A2B 猜中幾題', rounds(15, (random) => {
      const { s, choose, tick } = trayPlayer(guess.rules, random);
      while (!s.over) {
        if (s.wait > 0) {
          tick(0.5);
          continue;
        }
        const fit = all.filter((d) => s.list.every((g) => { const r = guess.check(d, g.digits); return r.a === g.a && r.b === g.b; }));
        for (const d of fit[Math.floor(random() * fit.length)]!) choose(guess.keys.indexOf(d));
        choose(11);
      }
      return s.used.length;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(3);
  });
});
