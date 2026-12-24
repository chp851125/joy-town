import { describe, expect, it } from 'vitest';
import * as bamboo from '../src/games/bamboo-chop/logic';
import * as bingo from '../src/games/bingo/logic';
import * as run from '../src/games/bunny-run/logic';
import * as darts from '../src/games/darts/logic';
import * as fruit from '../src/games/fruit-slash/logic';
import * as brake from '../src/games/kongkong-brake/logic';
import * as hula from '../src/games/kongkong-hula/logic';
import * as skydive from '../src/games/kongkong-skydive/logic';
import * as snow from '../src/games/kongkong-snowball/logic';
import * as weights from '../src/games/kongkong-weights/logic';
import * as peg from '../src/games/peg-jump/logic';
import * as plane from '../src/games/plane-chess/logic';
import * as water from '../src/games/water-rings/logic';
import { seeded } from '../src/game-kit/random';
import { human, late, median, play, rounds, shake, stats, trayPlayer } from './helpers/player';

const between = (list: number[], low: number, high: number) => {
  expect(median(list)).toBeGreaterThanOrEqual(low);
  expect(median(list)).toBeLessThanOrEqual(high);
};

describe('空空新五款', () => {
  it('搖呼拉圈：不扭會掉，扭得準可以搖一陣子', () => {
    expect(median(play('呼拉圈不動', hula, 60, () => () => {}, (_, time) => time))).toBeLessThan(8);
    between(play('呼拉圈', hula, 400, (random) => {
      let [used, at] = [-1, 0];
      return (s) => {
        const lap = Math.ceil(s.phase - 0.12);
        if (lap !== used && s.phase > lap - 0.2) [used, at] = [lap, lap + shake(random, 0.07) * hula.speed(s)];
        if (at && s.phase >= at) { hula.press(s); at = 0; }
      };
    }), 40, 500);
  });
  it('舉重：一直按同一邊舉不起來，輪流按才會', () => {
    const s = weights.create(seeded(1));
    weights.press(s, 1);
    expect(weights.press(s, 1)[0]![0]).toBe('bad');
    between(play('舉重（公斤）', weights, 300, (random) => {
      let [next, side] = [0, 1 as -1 | 1];
      return (q, _, time) => {
        if (time < next) return;
        weights.press(q, side);
        side = side > 0 ? -1 : 1;
        next = time + 0.15 + random() * 0.05;
      };
    }, (s) => s.best), 65, 260);
  });
  it('推雪球：閃石頭撿雪堆，比站著不動大很多', () => {
    const lazy = median(play('雪球不動', snow, 60, () => () => {}));
    const good = play('雪球', snow, 60, (random) => {
      const look = human(0.28, (_: number) => 0);
      let goal = 320;
      let last = -1;
      return (s, input, time) => {
        look(time);
        if (time - last < 0.28) { input.x = goal; return; }
        last = time;
        const ahead = s.things.filter((t) => !t.hit && t.y < snow.BALL_Y - 10 && t.y > 30);
        const risk = (x: number) => ahead.reduce((n, t) => { const near = Math.abs(t.x - x) < s.r + 24; return n + (t.kind === 'rock' || t.kind === 'tree' ? (near ? -4 : 0) : near ? (t.kind === 'big' ? 3 : 1.5) : 0); }, -Math.abs(x - s.x) / 200);
        goal = [80, 160, 240, 320, 400, 480, 560].reduce((a, b) => (risk(b) > risk(a) ? b : a)) + shake(random, 24);
        input.x = goal;
      };
    });
    expect(median(good)).toBeGreaterThan(lazy * 1.3);
    between(good, 160, 366);
  });
  it('煞車：每一題都煞得住，不煞一定掉下去', () => {
    for (let seed = 0; seed < 300; seed++) {
      const s = brake.create(seeded(seed));
      expect(brake.stop({ ...s, x: 60 })).toBeLessThan(brake.LINE);
    }
    expect(Math.max(...play('不煞車', brake, 90, () => () => {}))).toBe(0);
    between(play('煞車', brake, 120, (random) => {
      let [round, want] = [-1, 0];
      return (s) => {
        if (s.round !== round) [round, want] = [s.round, 500 + shake(random, 60)];
        if (!s.braking && brake.stop(s) > want) brake.press(s);
      };
    }), 250, 560);
  });
  it('跳傘：沒開傘會摔，接得到衣服也來得及開', () => {
    const s = skydive.create(seeded(1));
    expect(skydive.press(s, -1, seeded(1), { x: 100, y: 100 })).toEqual([]);
    expect(Math.max(...play('不開傘', skydive, 120, () => (_, input) => { input.x = 20; }))).toBeLessThan(80);
    const list = play('跳傘', skydive, 200, (random) => {
      let [last, goal, jump, open] = [-1, 320, -1, 0];
      return (q, input, time) => {
        if (q.jump !== jump) [jump, open] = [q.jump, 170 + shake(random, 60)];
        if (!q.open && q.high < open) skydive.press(q, 0, random);
        if (time - last > 0.25) {
          last = time;
          const near = (t: { x: number; vx: number; y: number }) => t.x + (t.vx * Math.max(0, t.y - skydive.ME_Y)) / 210;
          const want = q.things.filter((t) => t.kind < 3 && t.y > skydive.ME_Y - 20).sort((a, b) => a.y - b.y)[0];
          goal = (want?.x ?? q.x) + shake(random, 20);
          const bird = q.things.find((t) => t.kind === 3 && t.y < 340 && t.y > 150 && Math.abs(near(t) - goal) < 60);
          if (bird) goal = near(bird) > 320 ? near(bird) - 120 : near(bird) + 120;
        }
        input.x = goal;
      };
    });
    between(list, 330, 760);
  });
});

describe('切水果', () => {
  const chase = (random: () => number, avoid: boolean) => {
    const g = trayPlayer(fruit.rules, random);
    while (!g.s.over && g.time() < 600) {
      const f = g.s.list.filter((x) => !x.cut && x.y < 400 && (!avoid || x.kind !== fruit.CHILI)).sort((a, b) => b.vy - a.vy)[0];
      if (!f) { g.tick(0.05); continue; }
      g.tick(0.13 + random() * 0.08);
      const lead = 0.06;
      const [x, y] = [f.x + f.vx * lead + shake(random, 22), f.y + f.vy * lead + shake(random, 22)];
      const bad = avoid && g.s.list.some((c) => !c.cut && c.kind === fruit.CHILI && Math.abs(c.y - y) < 40 && Math.abs(c.x - x) < 80);
      g.down(bad ? x : x - 45, bad ? y - 45 : y);
      g.move(bad ? x : x + 45, bad ? y + 30 : y, 1500);
      g.up();
    }
    return g;
  };
  it('不動很快結束，看得準可以玩一陣子', () => {
    const idle = trayPlayer(fruit.rules, seeded(1));
    idle.tick(60);
    expect(idle.s.over).toBe(true);
    const list = stats('切水果', rounds(15, (random) => chase(random, true).time()));
    between(list, 30, 400);
  });
});

describe('跳豆子', () => {
  it('前四關都有解，照規則跳得到只剩一顆', () => {
    const solve = (holes: peg.Hole[], seen: Set<string>): boolean => {
      if (peg.left(holes) === 1) return true;
      const key = holes.join('');
      if (seen.has(key)) return false;
      seen.add(key);
      return peg.moves(holes).some(([a, b]) => {
        const next = [...holes];
        next[a] = next[(a + b) / 2] = 0;
        next[b] = 1;
        return solve(next, seen);
      });
    };
    for (let level = 0; level < peg.boards.length; level++) {
      const holes = peg.read(level);
      expect(holes).toHaveLength(49);
      if (level < 4) expect(solve(holes, new Set()), peg.boards[level]!.name).toBe(true);
    }
    expect(peg.left(peg.read(4))).toBe(32);
  });
  it('可以點也可以拖，悔棋會回到上一步', () => {
    const { s, down, up, move, choose } = trayPlayer(peg.rules, seeded(1));
    const before = [...s.holes];
    const [a, b] = peg.moves(s.holes)[0]!;
    const [p, q] = [peg.spot(a), peg.spot(b)];
    down(p.x, p.y); up(); down(q.x, q.y); up();
    expect(peg.left(s.holes)).toBe(peg.left(before) - 1);
    choose(0);
    expect(s.holes).toEqual(before);
    down(p.x, p.y); move(q.x, q.y); up();
    expect(peg.left(s.holes)).toBe(peg.left(before) - 1);
  });
});

describe('射飛鏢', () => {
  it('分數區塊算得對', () => {
    const at = (n: number, r: number) => { const a = (darts.order.indexOf(n as 20) / 20) * Math.PI * 2; return darts.value(darts.CX + Math.sin(a) * r, darts.CY - Math.cos(a) * r).points; };
    expect([at(20, 60), at(20, 96), at(20, 164), at(6, 130), at(11, 96), at(3, 164), at(20, 5), at(20, 20), at(20, 180)]).toEqual([20, 60, 40, 6, 33, 6, 50, 25, 0]);
  });
  it('會瞄準的人跟貓互有輸贏，每局都打得完', () => {
    const wins: number[] = [];
    const turns = rounds(41, (random) => {
      const g = trayPlayer(darts.rules, random);
      while (!g.s.over && g.time() < 1500) {
        if (g.s.who || g.s.wait) { g.tick(0.1); continue; }
        const left = g.s.left[0];
        const n = left > 60 ? 20 : left > 20 ? Math.max(1, left - 20 > 20 ? 20 : left - 20) : left;
        const a = (darts.order.indexOf(n as 20) / 20) * Math.PI * 2;
        const r = left > 60 ? 96 : 130;
        g.hand.x = darts.CX + Math.sin(a) * r + shake(random, 14);
        g.hand.y = darts.CY - Math.cos(a) * r + darts.LIFT + shake(random, 14);
        g.down(g.hand.x, g.hand.y);
        g.tick(1 + random() * 0.6);
        g.up();
      }
      expect(g.s.over).toBe(true);
      wins.push(g.s.won ? 1 : 0);
      return g.s.rounds;
    });
    stats('飛鏢輪數', turns);
    const rate = wins.reduce((a, b) => a + b, 0) / wins.length;
    stats('飛鏢勝率', [rate]);
    /* 貓真的有在射 */
    const g = trayPlayer(darts.rules, seeded(5));
    for (let i = 0; i < 3; i++) { g.down(0, 0); g.tick(0.1); g.up(); }
    g.tick(8);
    expect(g.s.left[1]).toBeLessThan(darts.START);
    expect(rate).toBeGreaterThan(0.35);
    expect(rate).toBeLessThan(0.9);
  });
});

describe('砍竹子', () => {
  it('永遠有一邊可以砍，左右葉子不會緊貼著換邊', () => {
    const random = seeded(3);
    const s = bamboo.rules.create(random);
    for (let i = 0; i < 500; i++) {
      const safe = ([-1, 1] as const).filter((d) => s.stalk[0] !== d && s.stalk[1] !== d);
      expect(safe.length).toBeGreaterThan(0);
      bamboo.chop(s, safe[0]!, random);
      expect(s.hit).toBe(false);
    }
  });
  it('普通玩家砍得到幾十節', () => {
    between(stats('砍竹子', rounds(15, (random) => {
      const g = trayPlayer(bamboo.rules, random);
      while (!g.s.over && g.time() < 300) {
        g.tick(0.15 + random() * 0.12);
        const d = ([-1, 1] as const).find((x) => g.s.stalk[0] !== x && g.s.stalk[1] !== x)!;
        g.choose((random() < 0.008 ? -d : d) > 0 ? 1 : 0);
      }
      return g.s.score;
    })), 40, 350);
  });
});

describe('兔子趕路', () => {
  it('不跳會撞到，看到就跳可以跑很遠', () => {
    const lazy = trayPlayer(run.rules, seeded(2));
    lazy.tick(30);
    expect(lazy.s.over).toBe(true);
    between(stats('兔子（公尺）', rounds(21, (random) => {
      const g = trayPlayer(run.rules, random);
      const press = late(random, 0.05);
      while (!g.s.over && g.time() < 300) {
        const v = run.speed(g.s);
        const t = g.s.list.find((x) => x.kind !== 'carrot' && x.x + x.w > run.ME - 10);
        const eta = t ? (t.x - run.ME) / (v * (t.kind === 'bird' ? 1.12 : 1)) : 9;
        if (press(t, eta < (t?.kind === 'bird' ? 0.24 : 0.25) && !g.s.y, 1 / 60) && t) t.kind === 'bird' ? g.choose(1) : (g.hand.hold = true, g.choose(0));
        if (g.s.vy < 200) g.hand.hold = false;
        g.tick();
      }
      return g.s.way / 40;
    })), 120, 3000);
  });
});

describe('賓果連線', () => {
  it('十二條線，圈滿就是十二線', () => {
    expect(bingo.lines).toHaveLength(12);
    const card = Array.from({ length: 25 }, (_, i) => i + 1);
    expect(bingo.done(card, card)).toHaveLength(12);
    expect(bingo.done(card, [1, 2, 3, 4, 5])).toHaveLength(1);
  });
  it('會看線的人贏面差不多一半以上', () => {
    let [wins, games] = [0, 0];
    rounds(41, (random) => {
      const g = trayPlayer(bingo.rules, random);
      while (!g.s.over && g.time() < 400) {
        g.tick(0.2);
        if (g.s.turn || g.s.wait || g.s.result) continue;
        const free = g.s.mine.filter((n) => !g.s.called.includes(n));
        const n = free.reduce((a, b) => (bingo.worth(g.s.mine, g.s.called, b) > bingo.worth(g.s.mine, g.s.called, a) ? b : a));
        const i = g.s.mine.indexOf(n);
        g.down(bingo.LEFT + ((i % 5) + 0.5) * bingo.CELL, bingo.TOP + (Math.floor(i / 5) + 0.5) * bingo.CELL);
        g.up();
      }
      expect(g.s.over).toBe(true);
      wins += g.s.wins[0];
      games += bingo.GAMES;
      return 0;
    });
    stats('賓果勝率', [wins / games]);
    expect(wins / games).toBeGreaterThan(0.45);
    expect(wins / games).toBeLessThan(0.85);
  });
});

describe('飛行棋', () => {
  it('外圈 52 格繞一圈，走過頭要退回來', () => {
    expect(plane.ring).toHaveLength(52);
    plane.ring.forEach(([x, y], i) => { const [u, v] = plane.ring[(i + 1) % 52]!; expect(Math.max(Math.abs(u - x), Math.abs(v - y))).toBe(1); });
    expect(plane.route(54, 5)).toEqual([55, 56, 55, 54, 53]);
    expect([plane.bonus(4), plane.bonus(16), plane.bonus(5), plane.bonus(48), plane.bonus(0)]).toEqual([8, 28, 5, 48, 0]);
  });
  it('每局都玩得完，名次大約平均', () => {
    const ranks: number[] = [];
    const list = stats('飛行棋輪數', rounds(41, (random) => {
      const g = trayPlayer(plane.rules, random);
      while (!g.s.over && g.time() < 3000) {
        g.tick(0.1);
        plane.rules.space!(g.s, random);
      }
      expect(g.s.over).toBe(true);
      ranks.push(g.s.rank.indexOf(0));
      return g.s.rounds;
    }));
    between(list, 15, 60);
    expect(ranks.filter((r) => !r).length).toBeGreaterThan(3);
  });
});

describe('水中套圈圈', () => {
  it('第一台大部分的人套得完，圈圈不會跑出水箱', () => {
    const list = stats('水中套圈（套中）', rounds(21, (random) => {
      const g = trayPlayer(water.rules, random);
      while (!g.s.over && g.time() < 400) {
        g.tick(0.25 + random() * 0.45);
        const free = g.s.rings.filter((r) => r.pole < 0);
        if (!free.length) continue;
        const low = free.reduce((a, b) => (b.y > a.y ? b : a));
        if (low.y > 330 || random() < 0.3) g.choose(low.x < 240 ? 0 : 1);
        for (const r of g.s.rings) expect(r.x > water.L && r.x < water.RIGHT && r.y >= water.UP && r.y <= water.FLOOR).toBe(true);
      }
      expect(g.s.over).toBe(true);
      return g.s.total;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(5);
  });
});
