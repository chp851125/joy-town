import { describe, expect, it } from 'vitest';
import * as apples from '../src/games/mochi-apples/logic';
import * as brick from '../src/games/brick-breaker/logic';
import * as cave from '../src/games/cave-flight/logic';
import * as climb from '../src/games/mochi-climb/logic';
import * as drop from '../src/games/block-drop/logic';
import * as glide from '../src/games/plop-glide/logic';
import * as pinball from '../src/games/pinball/logic';
import * as road from '../src/games/road-crossing/logic';
import * as ski from '../src/games/ski/logic';
import * as snake from '../src/games/snake/logic';
import * as space from '../src/games/star-shooter/logic';
import * as stairs from '../src/games/mochi-stairs/logic';
import * as tennis from '../src/games/mochi-table-tennis/logic';
import * as whack from '../src/games/whack/logic';
import { seeded } from '../src/game-kit/random';
import { human, median, rounds, run, shake, stats } from './helpers/player';

describe('貪食蛇', () => {
  it('不能直接往後轉，連按兩個方向都算數', () => {
    const s = snake.create(seeded(1));
    expect(snake.turn(s, 'left')).toBe(false);
    expect(snake.turn(s, 'up')).toBe(true);
    expect(snake.turn(s, 'left')).toBe(true);
    expect(snake.turn(s, 'down')).toBe(false);
  });
  it('吃到蘋果會變長，撞牆就結束', () => {
    const s = snake.create(seeded(1));
    s.apple = s.body[0]! + 1;
    expect(snake.step(s, 1, seeded(1))).toBe('eat');
    expect(s.body).toHaveLength(4);
    run(30, (dt) => s.over || void snake.step(s, dt, seeded(2)));
    expect(s.over).toBe(true);
  });
  it('普通玩家能吃到不少', () => {
    const list = stats('貪食蛇', rounds(20, (random) => {
      const s = snake.create(random);
      run(400, (dt) => {
        if (!s.timer) {
          const [x, y] = [s.body[0]! % snake.W, Math.floor(s.body[0]! / snake.W)];
          const [ax, ay] = [s.apple % snake.W, Math.floor(s.apple / snake.W)];
          const ways = ([['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]] as const)
            .filter(([, dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < snake.W && y + dy < snake.H && !s.body.includes((y + dy) * snake.W + x + dx))
            .sort((a, b) => Math.abs(x + a[1] - ax) + Math.abs(y + a[2] - ay) - Math.abs(x + b[1] - ax) - Math.abs(y + b[2] - ay));
          if (ways[0] && random() > 0.02) snake.turn(s, ways[0][0]);
        }
        snake.step(s, dt, random);
        return s.over;
      });
      return s.eaten;
    }));
    expect(median(list)).toBeGreaterThan(10);
  });
});

describe('打磚塊', () => {
  it('每一關的磚塊都在畫面裡', () => {
    for (let i = 0; i < brick.levels.length; i++) for (const b of brick.create(i).bricks) expect(b.x + brick.BW <= 640 && b.y + brick.BH < 300).toBe(true);
  });
  it('普通玩家過得了第一關，也不會玩不完', () => {
    const list = stats('打磚塊關卡', rounds(12, (random) => {
      let s = brick.create();
      const look = human(0.16, () => {
        const b = s.balls.reduce((a, c) => (c.y * Math.sign(c.vy) > a.y * Math.sign(a.vy) ? c : a), s.balls[0]!);
        return b.x + shake(random, 70);
      });
      run(420, (dt, time) => {
        if (s.stuck) brick.launch(s);
        const goal = look(time);
        s.paddle += Math.max(-620 * dt, Math.min(620 * dt, goal - s.paddle));
        if (brick.step(s, dt, random).some((e) => e.type === 'clear')) s = brick.create(s.level + 1, s.hearts, s.score);
        return s.hearts <= 0;
      });
      return s.level + 1;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(2);
  });
});

describe('點心落落', () => {
  it('排滿一層會收走，果凍會往下滲', () => {
    const s = drop.create(seeded(3));
    s.grid.fill(-1);
    for (let x = 0; x < drop.W - 1; x++) s.grid[(drop.H - 1) * drop.W + x] = 0;
    s.now = { kind: drop.JELLY, x: 7, y: 3, cells: [[0, 0], [1, 0], [0, 1]] };
    expect(drop.drop(s, seeded(1))).toEqual([drop.H - 1]);
    expect(s.lines).toBe(1);
  });
  it('靠牆也能轉', () => {
    const s = drop.create(seeded(3));
    s.now = { kind: 0, x: 0, y: 5, cells: [[0, -1], [0, 0], [0, 1]] };
    expect(drop.rotate(s)).toBe(true);
    expect(drop.fits(s, s.now)).toBe(true);
  });
  it('會看洞的玩家可以收很多層', () => {
    const list = stats('點心落落層數', rounds(10, (random) => {
      const s = drop.create(random);
      for (let n = 0; n < 220 && !s.over; n++) {
        let best = -Infinity;
        let plan = [0, 0];
        for (let r = 0; r < 4; r++) for (let x = 0; x < drop.W; x++) {
          const t: drop.State = { ...s, grid: [...s.grid], bag: [...s.bag, 0, 1], now: { ...s.now, cells: [...s.now.cells] } };
          for (let i = 0; i < r; i++) drop.rotate(t);
          while (t.now.x < x && drop.shift(t, 1));
          while (t.now.x > x && drop.shift(t, -1));
          const lines = drop.drop(t, seeded(1)).length;
          let [holes, tall, rough, last] = [0, 0, 0, -1];
          for (let cx = 0; cx < drop.W; cx++) {
            let top = drop.H;
            for (let y = 0; y < drop.H; y++) {
              if (t.grid[y * drop.W + cx]! >= 0) top = Math.min(top, y);
              else if (top < y) holes++;
            }
            tall += drop.H - top;
            if (last >= 0) rough += Math.abs(last - top);
            last = top;
          }
          const score = lines * 8 - holes * 9 - tall * 0.6 - rough * 1.4 - Number(t.over) * 1000 + shake(random, 6);
          if (score > best) [best, plan] = [score, [r, x]];
        }
        for (let i = 0; i < plan[0]!; i++) drop.rotate(s);
        while (s.now.x < plan[1]! && drop.shift(s, 1));
        while (s.now.x > plan[1]! && drop.shift(s, -1));
        drop.drop(s, random);
      }
      return s.lines;
    }));
    expect(median(list)).toBeGreaterThan(15);
  });
});

describe('噗通夜空射擊', () => {
  it('每五波一隻大瞌睡蟲', () => {
    expect(space.waveOf(5, seeded(1)).map((x) => x.kind)).toEqual(['boss']);
    expect(space.waveOf(4, seeded(1)).length).toBeGreaterThan(space.waveOf(1, seeded(1)).length);
  });
  it('普通玩家能打到第一隻大瞌睡蟲附近', () => {
    const list = stats('夜空射擊波數', rounds(12, (random) => {
      const s = space.create(random);
      const look = human(0.2, () => {
        const danger = [...s.bullets, ...s.enemies.filter((e) => e.y > s.y - 190)].filter((b) => Math.abs(b.x - s.x) < 58 && Math.abs(b.y - s.y) < 170);
        if (danger.length) {
          const d = danger.reduce((sum, b) => sum + Math.sign(s.x - b.x || 1), 0);
          const x = s.x + Math.sign(d || 1) * 90;
          return { x: x < 40 ? 160 : x > 600 ? 480 : x, y: 420 };
        }
        const e = s.enemies.filter((q) => q.y > 0).sort((a, b) => b.y - a.y)[0];
        return { x: (e?.x ?? 320) + shake(random, 40), y: 420 };
      });
      run(300, (dt, time) => (space.step(s, dt, look(time), random), s.hearts <= 0));
      return s.wave;
    }));
    expect(median(list)).toBeGreaterThanOrEqual(4);
    expect(list[0]).toBeLessThan(40);
  });
});

describe('捲捲過馬路', () => {
  it('草地一定留得出路', () => {
    const s = road.create(seeded(5));
    for (const lane of s.lanes) if (lane.kind === 'grass') expect(lane.trees.length).toBeLessThan(road.W);
  });
  it('會看車的玩家走得遠', () => {
    const list = stats('過馬路步數', rounds(16, (random) => {
      const s = road.create(random);
      let wait = 0;
      run(240, (dt) => {
        road.step(s, dt, random);
        if ((wait -= dt) > 0) return Boolean(s.over);
        const ok = (row: number, x: number, late: number) => {
          const lane = road.laneOf(s, row);
          if (!lane || x < road.LEFT + 20 || x > road.LEFT + road.W * road.C - 20) return false;
          if (lane.kind === 'grass') return !lane.trees.includes(road.column(x));
          const near = (t: number) => lane.list.some((m) => {
            const left = road.leftOf(m) + lane.speed * t;
            return lane.kind === 'road' ? x + 26 > left && x - 26 < left + m.w : x > left + 8 && x < left + m.w - 8;
          });
          return lane.kind === 'road' ? !near(0) && !near(late) && !near(late / 2) : near(0) && near(0.08);
        };
        const lane = road.laneOf(s, s.row)!;
        const here = lane.kind === 'river' ? s.x < 90 || s.x > 550 : false;
        if (ok(s.row + 1, s.x, 0.5) && random() > 0.03) {
          road.hop(s, 'up');
          wait = 0.22 + random() * 0.15;
        } else if (!ok(s.row, s.x, 0.4) || here || random() < 0.04) {
          const way = s.x > 320 ? 'left' : 'right';
          if (ok(s.row, s.x + (way === 'left' ? -road.C : road.C), 0.4)) road.hop(s, way);
          else if (s.row && ok(s.row - 1, s.x, 0.4)) road.hop(s, 'down');
          wait = 0.22;
        }
        return Boolean(s.over);
      });
      return s.best;
    }));
    expect(median(list)).toBeGreaterThan(18);
  });
});

describe('麻糬下樓梯', () => {
  it('普通玩家能走到地下二十樓', () => {
    const list = stats('下樓梯樓層', rounds(20, (random) => {
      const s = stairs.create(random);
      const look = human(0.14, () => {
        const list = s.steps.filter((q) => q.y > s.y + stairs.FEET + 6).sort((a, b) => a.y - b.y);
        const next = list.slice(0, 2).find((q) => q.kind !== 'spike') ?? list[0];
        if (!next) return 0;
        /* 在平台上就先走出去，空中就對準下一階 */
        let goal = next.x + next.w / 2;
        if (!s.on) goal += shake(random, 30);
        else if (goal > s.on.x - 10 && goal < s.on.x + s.on.w + 10) goal = goal < s.on.x + s.on.w / 2 ? s.on.x - 30 : s.on.x + s.on.w + 30;
        if (goal < 12) goal = s.on ? s.on.x + s.on.w + 30 : 20;
        if (goal > 628) goal = s.on ? s.on.x - 30 : 620;
        return Math.abs(goal - s.x) < 8 ? 0 : Math.sign(goal - s.x);
      });
      run(300, (dt, time) => (stairs.step(s, dt, look(time), random), Boolean(s.over)));
      return s.floor;
    }));
    expect(median(list)).toBeGreaterThan(20);
  });
});

describe('麻糬上樓梯', () => {
  it('普通玩家能跳到二十樓以上', () => {
    const list = stats('上樓梯樓層', rounds(20, (random) => {
      const s = climb.create(random);
      const look = human(0.13, () => {
        const below = s.y - climb.FEET;
        const up = s.steps.filter((q) => !q.gone && q.floor > s.floor && q.y < below + (s.vy > 0 ? (s.vy * s.vy) / 2300 : 0) - 4).sort((a, b) => b.y - a.y)[0];
        const goal = up ?? s.steps.filter((q) => !q.gone && q.y < below - 2).sort((a, b) => b.y - a.y)[0];
        if (!goal) return 0;
        const d = goal.x + goal.w / 2 + shake(random, 24) - s.x - s.vx * 0.06;
        return Math.abs(d) < 10 ? 0 : Math.sign(d);
      });
      run(300, (dt, time) => (climb.step(s, dt, look(time), random), s.over));
      return s.floor;
    }));
    expect(median(list)).toBeGreaterThan(20);
  });
});

describe('小雞飛山洞', () => {
  it('普通玩家能飛一陣子', () => {
    const list = stats('飛山洞距離', rounds(20, (random) => {
      const s = cave.create();
      const look = human(0.1, () => {
        const wall = cave.wallAt(s, s.x + 60);
        return s.y + s.vy * 0.2 > (wall.top + wall.bottom) / 2 + shake(random, 50);
      });
      run(200, (dt, time) => (cave.step(s, dt, look(time), random), s.over));
      return cave.score(s);
    }));
    expect(median(list)).toBeGreaterThan(100);
  });
  it('不按就會掉下去', () => {
    const s = cave.create();
    const seconds = run(10, (dt) => (cave.step(s, dt, false, seeded(1)), s.over));
    expect(seconds).toBeLessThan(3);
  });
});

describe('噗通滑翔', () => {
  it('會抬頭比放著不管飛得遠', () => {
    const fly = (skill: boolean) => rounds(24, (random) => {
      const s = glide.create();
      let hold = false;
      run(240, (dt) => {
        if (s.mode === 'angle' && s.t > 1 && Math.abs(s.angle - 0.75) < 0.12) glide.press(s);
        if (s.mode === 'power' && s.power > 0.8) glide.press(s);
        if (skill) hold = s.vy < -40 && s.vx > 130 ? true : s.vy > 60 ? false : hold;
        glide.step(s, dt, hold, random);
        return s.mode === 'over';
      });
      expect(s.mode).toBe('over');
      return glide.meters(s);
    });
    const [good, lazy] = [stats('滑翔（會玩）', fly(true)), stats('滑翔（放著）', fly(false))];
    expect(median(good)).toBeGreaterThan(median(lazy) * 1.2);
  });
});

describe('麻糬滑雪', () => {
  it('普通玩家能滑一分鐘左右', () => {
    const list = stats('滑雪秒數', rounds(20, (random) => {
      const s = ski.create();
      const look = human(0.18, () => {
        const block = s.things.filter((t) => (t.kind === 'tree' || t.kind === 'rock') && t.y > s.y && t.y < s.y + 230 && Math.abs(t.x - s.x) < 50).sort((a, b) => a.y - b.y)[0];
        if (block) return block.x + (s.x >= block.x ? 80 : -80);
        const gate = s.things.find((t) => t.kind === 'gate' && t.y > s.y && t.y < s.y + 330);
        return (gate?.x ?? s.x + (320 - s.x) * 0.2) + shake(random, 24);
      });
      return run(240, (dt, time) => (ski.step(s, dt, Math.max(40, Math.min(600, look(time))), random), s.hearts <= 0));
    }));
    expect(median(list)).toBeGreaterThan(30);
  });
});

describe('彈珠台', () => {
  it('球不會跑到外面或卡住', () => {
    const list = stats('彈珠台分數', rounds(10, (random) => {
      const s = pinball.create();
      let lost = 0;
      const seconds = run(180, (dt) => {
        if (s.mode === 'wait') {
          s.charge = 0.55 + random() * 0.45;
          pinball.launch(s);
        }
        const near = s.y > 385 && s.y < 440 && s.vy > 0;
        s.press = [near && s.x < 305 && random() > 0.12, near && s.x >= 305 && random() > 0.12];
        pinball.step(s, dt);
        if (!(s.x > 130 && s.x < 540 && s.y > -20)) lost++;
        return s.mode === 'over';
      });
      expect(lost).toBe(0);
      expect(seconds).toBeGreaterThan(8);
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(200);
  });
});

describe('麻糬桌球', () => {
  it('普通玩家有輸有贏', () => {
    const list = stats('桌球得分差', rounds(24, (random) => {
      const s = tennis.create();
      const look = human(0.2, () => (s.way === -1 ? s.aim + shake(random, 0.42) : s.me * 0.6));
      run(400, (dt, time) => {
        const goal = look(time);
        s.me += Math.max(-1.7 * dt, Math.min(1.7 * dt, goal - s.me));
        tennis.step(s, dt, random);
        return tennis.isOver(s);
      });
      expect(tennis.isOver(s)).toBe(true);
      return s.score[0] - s.score[1];
    }));
    expect(list.filter((x) => x > 0).length).toBeGreaterThan(6);
    expect(list.filter((x) => x < 0).length).toBeGreaterThan(1);
  });
});

describe('麻糬接蘋果', () => {
  it('一次倒越多越划算', () => expect(apples.worth(10, 0)).toBeGreaterThan(apples.worth(5, 0) * 2));
  it('普通玩家能倒好幾籃', () => {
    const list = stats('接蘋果分數', rounds(20, (random) => {
      const s = apples.create();
      const look = human(0.2, () => {
        if (s.basket >= 7 || (s.time < 4 && s.basket)) return 600;
        const a = s.apples.filter((q) => q.kind !== 'worm' && q.y < 330).sort((x, y) => y.y - x.y)[0];
        return (a?.x ?? s.x) + shake(random, 24);
      });
      run(61, (dt, time) => (apples.step(s, dt, look(time), random), !s.time));
      return s.score;
    }));
    expect(median(list)).toBeGreaterThan(120);
  });
});

describe('打地鼠', () => {
  it('打到麻糬會扣分，但不會變負的', () => {
    const s = whack.create();
    Object.assign(s.holes[0]!, { kind: 'mochi', t: 0.4, stay: 1.3, hits: 1 });
    expect(whack.whack(s, 0)?.points).toBe(-30);
    expect(s.score).toBe(0);
  });
  it('普通玩家打得到一半以上', () => {
    const list = stats('打地鼠命中率', rounds(16, (random) => {
      const s = whack.create();
      let busy = 0;
      run(61, (dt) => {
        whack.step(s, dt, random);
        if ((busy -= dt) > 0) return !s.time;
        const i = s.holes.findIndex((h) => h.kind && !h.bonk && h.t > 0.35 && (h.kind !== 'mochi' || random() < 0.02));
        if (i >= 0) {
          whack.whack(s, i);
          busy = 0.32;
        }
        return !s.time;
      });
      return s.hit / (s.hit + s.missed);
    }));
    expect(median(list)).toBeGreaterThan(0.5);
  });
});
