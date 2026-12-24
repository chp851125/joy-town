import { describe, expect, it } from 'vitest';
import * as archery from '../src/games/archery/logic';
import * as bath from '../src/games/bathhouse/logic';
import * as burger from '../src/games/kongkong-burger/logic';
import * as cake from '../src/games/curly-cake/logic';
import * as claw from '../src/games/gem-claw/logic';
import * as cork from '../src/games/cork-shooter/logic';
import * as dress from '../src/games/curly-dress-up/logic';
import * as fishing from '../src/games/fishing/logic';
import * as ramen from '../src/games/curly-ramen/logic';
import * as ring from '../src/games/ring-toss/logic';
import * as salon from '../src/games/curly-salon/logic';
import * as tower from '../src/games/tower-defense/logic';
import { seeded } from '../src/game-kit/random';
import { human, median, rounds, run, shake, stats } from './helpers/player';

describe('捲捲煮泡麵', () => {
  it('跟單子不一樣就不收', () => {
    const s = ramen.create();
    s.orders[0] = { guest: 0, soup: 1, toppings: [2], patience: 20, full: 20 };
    s.bowl = { soup: 1, quality: 1, toppings: [] };
    expect(ramen.serve(s, 0)).toBe(-1);
    ramen.addTopping(s, 2);
    expect(ramen.serve(s, 0)).toBeGreaterThan(20);
  });
  it('一次做一件事的玩家也撐得完一天', () => {
    const list = stats('煮泡麵 送出', rounds(20, (random) => {
      const s = ramen.create();
      let busy = 0;
      run(200, (dt) => {
        ramen.step(s, dt, random);
        if ((busy -= dt) > 0) return ramen.isOver(s);
        busy = 0.55 + random() * 0.4;
        const orders = s.orders.map((o, seat) => ({ o, seat })).filter((q) => q.o).sort((a, b) => a.o!.patience - b.o!.patience);
        const target = orders.find((q) => q.o!.soup === s.bowl?.soup);
        if (s.bowl && target) {
          const need = target.o!.toppings.find((x) => !s.bowl!.toppings.includes(x));
          need === undefined ? ramen.serve(s, target.seat) : ramen.addTopping(s, need);
        } else if (s.bowl) s.bowl = undefined;
        else {
          const done = s.pots.findIndex((p) => p && ramen.stateOf(p) !== 'raw');
          const want = orders.find((q) => s.pots.filter((p) => p?.soup === q.o!.soup).length < orders.filter((x) => x.o!.soup === q.o!.soup).length);
          const empty = s.pots.indexOf(null);
          if (want && empty >= 0) {
            s.soup = want.o!.soup;
            ramen.usePot(s, empty);
          } else if (done >= 0) ramen.usePot(s, done);
        }
        return ramen.isOver(s);
      });
      return s.hearts > 0 ? s.served : -s.served;
    }));
    expect(list.filter((x) => x > 0).length).toBeGreaterThan(8);
  });
});

describe('噗通澡堂', () => {
  it('普通玩家撐得完一天的不少', () => {
    const list = stats('澡堂 招待', rounds(20, (random) => {
      const s = bath.create();
      let busy = 0;
      run(200, (dt) => {
        bath.step(s, dt, random);
        if ((busy -= dt) > 0) return bath.isOver(s);
        busy = 0.6 + random() * 0.5;
        const list = s.queue.map((g, q) => ({ g, q })).sort((a, b) => a.g.patience - b.g.patience);
        for (const { g, q } of list) {
          const i = s.pools.findIndex((p) => !p.guest && bath.fits(p.heat - 1, g.want));
          if (i >= 0) return void bath.enter(s, q, i);
        }
        const cold = s.pools.findIndex((p) => p.guest && p.heat < bath.wants[p.guest.want]!.low + 1);
        const urgent = list[0]?.g;
        const free = s.pools.findIndex((p) => !p.guest);
        if (cold >= 0) bath.pour(s, cold, true);
        else if (urgent && free >= 0) bath.pour(s, free, s.pools[free]!.heat < bath.wants[urgent.want]!.high - 2);
        return bath.isOver(s);
      });
      return s.hearts > 0 ? s.served : -s.served;
    }));
    expect(list.filter((x) => x > 0).length).toBeGreaterThan(8);
  });
});

describe('捲捲做蛋糕', () => {
  it('全部記對有加分，做完八張就結束', () => {
    const random = seeded(2);
    const s = cake.create(random);
    let done = false;
    for (let n = 0; n < 400 && !done; n++) {
      done = cake.step(s, 0.5, random);
      while (s.phase === 'make') cake.choose(s, s.order[s.part]!);
    }
    expect(done).toBe(true);
    expect(s.perfect).toBe(cake.ROUNDS);
    expect(s.score).toBeGreaterThan(cake.ROUNDS * 100);
  });
});

describe('捲捲換裝', () => {
  it('每個主題都拿得到五顆星，什麼都不穿只有一顆左右', () => {
    for (const { tags } of dress.themes) {
      const best = dress.slots.map((x) => x.options.map((_, i) => i).sort((a, b) => dress.rate([], tags) + x.options[b]!.tags.filter((t) => tags.includes(t)).length - x.options[a]!.tags.filter((t) => tags.includes(t)).length)[0]!);
      expect(dress.starsOf(dress.rate(best, tags))).toBe(5);
      expect(dress.starsOf(dress.rate(dress.slots.map(() => 0), tags))).toBeLessThanOrEqual(2);
    }
  });
});

describe('捲捲美髮店', () => {
  it('沿著線慢慢剪，手抖一點也有好成績', () => {
    const list = stats('美髮店 平均', rounds(12, (random) => {
      const s = salon.create(random);
      for (;;) {
        for (let i = 0; i < salon.N; i++) {
          const a = salon.angleOf(i);
          const d = s.goal[i]! + 3 + shake(random, 6);
          salon.cut(s, Math.cos(a) * d, Math.sin(a) * d);
        }
        s.color = s.wantColor;
        salon.step(s, 30);
        salon.finish(s);
        if (!salon.next(s, random)) break;
      }
      return s.score / salon.ROUNDS;
    }));
    expect(median(list)).toBeGreaterThan(70);
  });
  it('完全沒剪拿不到分', () => {
    const s = salon.create(seeded(1));
    expect(salon.rate(s)).toBeLessThan(30);
  });
});

describe('空空疊漢堡', () => {
  it('普通玩家疊得到十層左右', () => {
    const list = stats('漢堡 層數', rounds(30, (random) => {
      const s = burger.create(random);
      run(400, (dt) => {
        const before = s.swing.x - s.stack.at(-1)!.x;
        burger.move(s, dt);
        const now = s.swing.x - s.stack.at(-1)!.x;
        /* 看到對準才按，按下去差了幾格 */
        if (Math.sign(before) !== Math.sign(now)) {
          for (let late = Math.abs(shake(random, 5)); late > 0; late--) burger.move(s, dt);
          burger.drop(s, random);
        }
        return s.over;
      });
      return s.stack.length - 1;
    }));
    expect(median(list)).toBeGreaterThan(7);
    expect(median(list)).toBeLessThan(80);
  });
});

describe('套圈圈', () => {
  it('普通玩家十個圈套得到幾個', () => {
    const list = stats('套圈圈 分數', rounds(30, (random) => {
      const s = ring.create();
      const random2 = random;
      let goal = 0;
      let power = 0;
      run(120, (dt) => {
        if (!s.holding && !s.ring && s.left) {
          const peg = s.pegs[Math.floor(random2() * 3)]!;
          power = (peg.z - 0.18) / 0.85 + shake(random2, 0.1);
          goal = peg.x + peg.vx * (0.8 + power / 0.75) + shake(random2, 0.1);
          ring.press(s);
        }
        if (s.holding && s.charge >= power) ring.release(s, goal);
        ring.update(s, dt);
        return ring.isOver(s);
      });
      expect(ring.isOver(s)).toBe(true);
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(50);
  });
});

describe('射軟木塞', () => {
  it('普通玩家打得中不少', () => {
    const list = stats('軟木塞 打下', rounds(30, (random) => {
      const s = cork.create(random);
      run(120, (dt) => {
        const q = s.list.filter((x) => !x.fall && x.x > 70 && x.x < 650).sort((a, b) => a.hits - b.hits)[0];
        if (q && !s.reload && random() < 0.05) cork.shoot(s, q.x - 40 + cork.drift(q.row) * 0.28 + shake(random, 26), cork.shelves[q.row]! - cork.prizes[q.kind]!.r + shake(random, 26));
        cork.step(s, dt);
        return cork.isOver(s);
      });
      return s.down;
    }));
    expect(median(list)).toBeGreaterThan(4);
  });
});

describe('射箭場', () => {
  it('會抓落點的玩家大多射得中', () => {
    const list = stats('射箭 分數', rounds(20, (random) => {
      const s = archery.create(random);
      run(200, (dt) => {
        if (!s.arrow && s.left) {
          let best = { d: 999, a: 0 };
          for (let a = -1; a < 0.3; a += 0.01) {
            const arrow = archery.launch(0.95, a);
            while (arrow.x < s.target.x && arrow.y < 480) archery.fly(arrow, s.wind, 1 / 60);
            const d = Math.abs(arrow.y - s.target.y);
            if (d < best.d) best = { d, a };
          }
          const a = best.a + shake(random, 0.05);
          archery.shoot(s, Math.cos(a) * 123, Math.sin(a) * 123);
        }
        archery.step(s, dt, random);
        return !s.left && !s.arrow;
      });
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(200);
  });
});

describe('釣魚', () => {
  it('會放線休息的玩家釣得到幾條，一直硬拉會斷線', () => {
    const fish = (skill: boolean) => rounds(16, (random) => {
      const s = fishing.create();
      let hold = false;
      run(91, (dt) => {
        if (s.mode === 'idle' || (s.mode === 'bite' && s.t < 0.55)) fishing.press(s, random);
        if (s.mode === 'cast' && s.charge > 0.7) fishing.release(s, random);
        if (s.mode === 'reel') hold = !skill || (hold ? s.tension < 0.72 : s.tension < 0.35);
        fishing.step(s, dt, hold, random);
        return !s.time;
      });
      return s.caught.length;
    });
    const [good, hard] = [stats('釣魚（會玩）', fish(true)), stats('釣魚（硬拉）', fish(false))];
    expect(median(good)).toBeGreaterThan(4);
    expect(median(good)).toBeGreaterThan(median(hard));
  });
});

describe('撈寶石', () => {
  it('會挑值錢的東西夾，過得了前兩關', () => {
    const list = stats('撈寶 關卡', rounds(20, (random) => {
      let s = claw.create(random);
      const ready = human(0.05, () => s.things.some((t) => t.value > 50 && Math.abs(Math.atan2(t.x - claw.ORIGIN.x, t.y - claw.ORIGIN.y) - s.angle + shake(random, 0.12)) < 0.05));
      run(600, (dt, time) => {
        if (s.mode === 'swing' && ready(time)) claw.fire(s);
        claw.step(s, dt);
        if (s.phase === 'clear') s = claw.create(random, s.level + 1, s.money);
        return s.phase === 'over';
      });
      return s.level;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(3);
    expect(median(list)).toBeLessThan(14);
  });
});

describe('守住點心桌', () => {
  it('路上不能蓋塔，錢不夠也不行', () => {
    const s = tower.create();
    expect(tower.build(s, 0, [...tower.maps[0]!.road][3]!)).toBe(false);
    s.gold = 10;
    expect(tower.build(s, 0, 0)).toBe(false);
  });
  const defend = (skill: boolean, map = 0) => rounds(8, (random) => {
    const s = tower.create(map);
    const near = (at: number) => [...tower.maps[map]!.road].filter((r) => Math.hypot((r % tower.W) - (at % tower.W), Math.floor(r / tower.W) - Math.floor(at / tower.W)) < 2.6).length;
    const spots = Array.from({ length: tower.W * tower.H }, (_, i) => i).filter((i) => tower.canBuild(s, i)).sort((a, b) => near(b) - near(a) + (random() - 0.5) * 4);
    run(900, (dt) => {
      if (tower.isIdle(s)) {
        for (let n = 0; n < 20 && (skill || s.towers.length < 2); n++) {
          const weak = s.towers.find((t) => t.level < 3);
          if (s.towers.length > 4 && weak && tower.upgrade(s, weak)) continue;
          if (!tower.build(s, [0, 2, 1, 4, 3][s.towers.length % 5]!, spots[s.towers.length]!)) break;
        }
        tower.nextWave(s);
      }
      tower.step(s, dt);
      return tower.isWon(s) || s.lives <= 0;
    });
    return tower.isWon(s) ? 99 : s.wave;
  });
  it('會蓋塔又升級就守得住，只蓋兩座會輸', () => {
    expect(median(stats('塔防（會玩）', defend(true)))).toBeGreaterThan(8);
    expect(median(stats('塔防（兩座）', defend(false)))).toBeLessThan(12);
  });
  it.each([1, 2])('第 %i 張地圖會玩也守得住，只蓋兩座會輸', (map) => {
    expect(median(stats(`塔防地圖 ${map}（會玩）`, defend(true, map)))).toBeGreaterThan(8);
    expect(median(stats(`塔防地圖 ${map}（兩座）`, defend(false, map)))).toBeLessThan(12);
  });
  it('硬殼會擋掉一部分傷害，但不會完全打不動', () => {
    expect(tower.hurt(3, 9)).toBeLessThan(9);
    expect(tower.hurt(3, 5)).toBeGreaterThan(0);
    expect(tower.hurt(0, 9)).toBe(9);
  });
});
