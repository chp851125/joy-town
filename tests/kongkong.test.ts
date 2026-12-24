import { describe, expect, it } from 'vitest';
import * as balloon from '../src/games/kongkong-balloon/logic';
import * as batting from '../src/games/kongkong-batting/logic';
import * as bungee from '../src/games/kongkong-bungee/logic';
import * as carrot from '../src/games/kongkong-carrot/logic';
import * as colors from '../src/games/kongkong-colors/logic';
import * as concert from '../src/games/kongkong-concert/logic';
import * as curry from '../src/games/kongkong-curry/logic';
import * as dance from '../src/games/kongkong-dance/logic';
import * as factory from '../src/games/kongkong-factory/logic';
import * as fencing from '../src/games/kongkong-fencing/logic';
import * as gifts from '../src/games/kongkong-gifts/logic';
import * as harvest from '../src/games/kongkong-harvest/logic';
import * as hopscotch from '../src/games/kongkong-hopscotch/logic';
import * as lift from '../src/games/kongkong-lift/logic';
import * as logs from '../src/games/kongkong-logs/logic';
import * as milk from '../src/games/kongkong-milk/logic';
import * as onsen from '../src/games/kongkong-onsen/logic';
import * as powder from '../src/games/kongkong-powder/logic';
import * as quiz from '../src/games/kongkong-quiz/logic';
import * as raft from '../src/games/kongkong-raft/logic';
import * as rocket from '../src/games/kongkong-rocket/logic';
import * as rodeo from '../src/games/kongkong-rodeo/logic';
import * as shirts from '../src/games/kongkong-shirts/logic';
import * as tube from '../src/games/kongkong-snow-tube/logic';
import * as stunt from '../src/games/kongkong-stunt/logic';
import * as trapeze from '../src/games/kongkong-trapeze/logic';
import { seeded } from '../src/game-kit/random';
import { human, late, median, play, shake } from './helpers/player';

const idle = { x: 320, y: 240, hold: false, way: 0, keys: 0 } as const;
const way = (off: number, dead: number) => (Math.abs(off) < dead ? 0 : off < 0 ? -1 : 1);
/** 普通玩家玩得到的長度：不會一開始就輸，也不會玩不完 */
const between = (list: number[], low: number, high: number) => {
  expect(median(list)).toBeGreaterThanOrEqual(low);
  expect(median(list)).toBeLessThanOrEqual(high);
};

describe('空空原版系列', () => {
  it('灌牛奶：連按會嗆到，看著量表按喝得完幾瓶', () => {
    const s = milk.create(seeded(1));
    for (let i = 0; i < 5; i++) milk.press(s);
    expect(s.chokes).toBe(1);
    expect(milk.press(s)).toEqual([]);
    const list = play('灌牛奶', milk, 60, (random) => {
      let next = 0;
      return (q, _, time) => {
        if (time < next || q.choke > 0.6) return;
        milk.press(q);
        next = time + 0.16 + random() * 0.08;
      };
    });
    between(list, 700, 1800);
  });
  it('坐纜車：椅子到了才坐得下去', () => {
    const s = lift.create(seeded(1));
    lift.press(s);
    expect(s.hearts).toBe(2);
    between(play('坐纜車', lift, 300, (random) => {
      const press = late(random, 0.07);
      return (q, _, __, dt) => {
        const c = q.chairs.find((x) => x.rider < 0 && x.x > lift.SEAT - 40);
        if (press(c, !!c && c.x - lift.SEAT < c.v * 0.07, dt)) lift.press(q);
      };
    }), 15, 200);
  });
  it('騎牛：不動會摔，會拉就能撐', () => {
    expect(median(play('騎牛不動', rodeo, 120, () => () => {}))).toBeLessThan(60);
    between(play('騎牛', rodeo, 300, (random) => {
      const see = human(0.17, () => 1);
      let last = -1;
      return (q, _, time) => {
        see(time);
        if (time - last < 0.17 + random() * 0.08) return;
        const lean = q.tilt + q.spin * 0.35;
        if (Math.abs(lean) < 0.12) return;
        last = time;
        rodeo.press(q, lean > 0 ? -1 : 1);
      };
    }), 200, 1500);
  });
  it('搶答：題目的答案沒有寫錯邊，兩個選項不一樣', () => {
    const random = seeded(3);
    for (let i = 0; i < 400; i++) {
      const q = quiz.make(i % 30, random);
      expect(q.options[0]).not.toBe(q.options[1]);
      const sum = /^(\d+) (＋|×) (\d+)/.exec(q.text);
      if (sum) expect(Number(q.options[q.right])).toBe(sum[2] === '＋' ? +sum[1]! + +sum[3]! : +sum[1]! * +sum[3]!);
      if (q.text === '哪個比較大？') expect(Number(q.options[q.right])).toBeGreaterThan(Number(q.options[1 - q.right]!));
    }
    between(play('搶答', quiz, 400, (rnd) => {
      let think = 0;
      let seen: unknown;
      return (q, _, __, dt) => {
        if (q.q !== seen) [seen, think] = [q.q, 1.4 + rnd() * 1];
        if ((think -= dt) < 0 && !q.rest) quiz.press(q, (rnd() < 0.95 ? q.q.right : 1 - q.q.right) ? 1 : -1);
      };
    }), 12, 60);
  });
  it('熱舞：照順序和拍子舉手才算', () => {
    const s = dance.create(seeded(1));
    Object.assign(s, { phase: 'copy', t: 0 });
    dance.press(s, (-s.moves[0]!) as 1 | -1);
    expect(s.hearts).toBe(2);
    between(play('熱舞', dance, 400, (random) => {
      let key = '';
      let off = 0;
      let slip = false;
      return (q) => {
        if (q.phase !== 'copy') return;
        const now = `${q.round}-${q.done}`;
        if (now !== key) [key, off, slip] = [now, shake(random, 0.2), random() < 0.015 * Math.max(0, q.moves.length - 3)];
        if (q.t >= q.done * q.beat + off) dance.press(q, (slip ? -q.moves[q.done]! : q.moves[q.done]!) as 1 | -1);
      };
    }), 15, 300);
  });
  it('打魔球：每顆都點到才算，球都在畫面裡', () => {
    const random = seeded(5);
    const s = batting.create(random);
    for (let i = 0; i < 30; i++) {
      s.hearts = 3;
      s.pitches = i;
      s.wait = 0.01;
      batting.step(s, 0.02, random);
      for (const b of s.balls) expect(b.x > 40 && b.x < 600 && b.y < 440).toBe(true);
    }
    between(play('打魔球', batting, 400, (rnd) => {
      let next = 0;
      return (q, _, time) => {
        if (q.wait || q.t / q.fly < batting.SPLIT) return void (next = time + 0.28);
        if (time < next) return;
        const b = q.balls.find((x) => !x.hit);
        if (!b) return;
        const at = batting.place(q, b);
        batting.press(q, 0, rnd, { x: at.x + shake(rnd, 40), y: at.y + shake(rnd, 40) });
        next = time + 0.24 + rnd() * 0.12;
      };
    }), 20, 300);
  });
  it('配色：答案一定是兩個顏色混出來的', () => {
    const s = colors.create(seeded(2));
    for (let i = 0; i < 40; i++) {
      expect([...s.pair].sort()).toEqual(colors.kids[s.answer]!.mix);
      s.streak = i;
      colors.digit(s, s.order.indexOf(s.answer) + 1);
      expect(s.hearts).toBe(3);
      colors.step(s, 1, seeded(i));
    }
    between(play('配色', colors, 400, (random) => {
      let think = 1.2;
      return (q, _, time, dt) => {
        if (q.rest) return void (think = Math.max(0.8, 1.5 - time / 90) + random() * 0.7);
        if ((think -= dt) < 0) colors.digit(q, random() < 0.96 ? q.order.indexOf(q.answer) + 1 : 1);
      };
    }), 200, 1200);
  });
  it('坐火箭：灌十下會爆炸，會閃就飛得遠', () => {
    const s = rocket.create(seeded(1));
    for (let i = 0; i < 9; i++) rocket.press(s);
    expect(s.over).toBe(false);
    rocket.press(s);
    expect(s.over).toBe(true);
    between(play('坐火箭', rocket, 400, (random) => {
      let pumps = 0;
      const look = human(0.14, () => 0 as number);
      const steer = { at: 0, to: 320 };
      return (q, input, time) => {
        if (q.mode === 'pump' && pumps < 7) return void (pumps++, rocket.press(q));
        look(time);
        if (time > steer.at) {
          steer.at = time + 0.14;
          const cost = (x: number) => q.rocks.reduce((sum, r) => sum + (!r.star && r.y > 40 && r.y < 420 && Math.abs(r.x + r.vx * ((380 - r.y) / q.speed) - x) < r.r + 26 ? 500 : 0), Math.abs(x - q.x));
          steer.to = [0, -40, 40, -80, 80, -130, 130, -190, 190].map((d) => q.x + d).filter((x) => x > 30 && x < 610).sort((a, b) => cost(a) - cost(b))[0]! + shake(random, 20);
        }
        input.way = way(steer.to - q.x, 12);
      };
    }), 200, 2500);
  });
  it('輪胎雪橇：永遠彈得到下一個雪堆', () => {
    const random = seeded(4);
    const s = tube.create(random);
    for (let i = 0; i < 120; i++) {
      expect(Math.abs(s.to.x - s.from.x) - s.to.w).toBeLessThan(330 * s.hop);
      s.x = s.to.x;
      s.t = 0.999;
      tube.step(s, 0.02, random, idle);
      expect(s.hearts).toBe(3);
    }
    between(play('輪胎雪橇', tube, 400, (rnd) => {
      let key = -1;
      let off = 0;
      return (q, input) => {
        if (key !== q.bounces) [key, off] = [q.bounces, shake(rnd, 52)];
        input.way = q.t < 0.15 ? 0 : way(q.to.x + off - q.x, 12);
      };
    }), 15, 300);
  });
  it('收割：每一排都有路可以過', () => {
    const random = seeded(6);
    const s = harvest.create(random);
    for (let i = 0; i < 4000; i++) {
      s.hearts = 3;
      harvest.step(s, 1 / 30, random, idle);
      for (const row of s.rows) expect(row.cells.some((c, n) => !/rock|crow/.test(c) && n < 9 && !/rock|crow/.test(row.cells[n + 1]!))).toBe(true);
    }
    between(play('收割', harvest, 400, (rnd) => {
      let at = 0;
      return (q, input, time) => {
        if (time < at) return;
        at = time + 0.2;
        const cost = (x: number) => q.rows.reduce((sum, r) => sum + (r.y < 390 && r.y > 120 ? r.cells.reduce((n, c, i) => n + (/rock|crow/.test(c) && Math.abs(68 + i * 56 - x) < 48 ? r.y : c === 'gold' && Math.abs(68 + i * 56 - x) < 40 ? -40 : 0), 0) : 0), Math.abs(x - q.x) * 0.3);
        input.x = Array.from({ length: 19 }, (_, i) => 70 + i * 28).sort((a, b) => cost(a) - cost(b))[0]! + shake(rnd, 14);
      };
    }), 150, 4000);
  });
  it('送禮物：丟進亮燈的煙囪才算', () => {
    between(play('送禮物', gifts, 80, (random) => {
      const press = late(random, 0.03);
      return (q, _, __, dt) => {
        const h = q.houses.find((x) => x.lit && !x.done && gifts.chimney(x).x > gifts.ME);
        if (!h) return;
        const c = gifts.chimney(h);
        const fall = Math.sqrt((2 * (c.y - gifts.SKY - 26)) / gifts.GRAVITY);
        if (press(h, c.x - gifts.ME < (60 + q.speed) * fall + 60 * 0 + q.speed * 0.03, dt)) gifts.press(q);
      };
    }), 100, 900);
  });
  it('擊劍：太早揮會落空', () => {
    const s = fencing.create(seeded(1));
    fencing.press(s, 1);
    expect(s.stun).toBeGreaterThan(0);
    between(play('擊劍', fencing, 400, (random) => {
      let next = 0;
      return (q, _, time) => {
        const e = q.enemies.filter((x) => !x.down && x.d < 118).sort((a, b) => (a.d - 46) / a.v - (b.d - 46) / b.v)[0];
        if (!e) return void (next = Math.max(next, time + 0.08));
        if (time < next) return;
        fencing.press(q, (random() < 0.97 ? e.side : -e.side) as 1 | -1);
        next = time + 0.2 + random() * 0.12;
      };
    }), 25, 400);
  });
  it('特技演員：趴下過招牌，跳起來過地雷', () => {
    between(play('特技演員', stunt, 400, (random) => {
      const press = late(random, 0.05);
      return (q, _, __, dt) => {
        const t = q.things.find((x) => !x.done && x.x > stunt.ME - 20 && x.kind !== 'star');
        if (press(t, !!t && t.x - stunt.ME < q.speed * (t.kind === 'sign' ? 0.26 : 0.27) + 30, dt)) stunt.press(q, (random() < 0.03 ? 1 : t!.kind === 'sign' ? -1 : 1));
      };
    }), 150, 3500);
  });
  it('生產線：好的放行，壞的拍掉', () => {
    const s = factory.create(seeded(1));
    s.items = [{ x: factory.GATE, kind: 0, flaw: 2, gone: 0 }];
    factory.press(s);
    expect([s.score, s.hearts]).toEqual([3, 3]);
    s.items = [{ x: factory.GATE, kind: 0, flaw: 0, gone: 0 }];
    factory.press(s);
    expect(s.hearts).toBe(2);
    between(play('生產線', factory, 400, (random) => {
      const press = late(random, 0.06);
      return (q, _, __, dt) => {
        const i = q.items.find((x) => x.flaw && !x.gone && x.x > factory.GATE - 50);
        if (press(i, !!i && i.x < factory.GATE + 20, dt)) factory.press(q);
      };
    }), 40, 900);
  });
  it('送氣球：大小對了才收', () => {
    const s = balloon.create(seeded(1));
    balloon.press(s);
    s.r = balloon.sizes[s.queue[0]!.want]!.r;
    balloon.release(s, seeded(1));
    expect(s.score).toBe(3);
    between(play('送氣球', balloon, 600, (random) => {
      let off = 0;
      let rest = 0;
      return (q, input, _, dt) => {
        if ((rest -= dt) > 0) return;
        if (!q.pumping) {
          off = shake(random, 11);
          input.hold = true;
          balloon.press(q);
        } else if (q.r >= balloon.sizes[q.queue[0]!.want]!.r + off) {
          balloon.release(q, random);
          input.hold = false;
          rest = 0.35;
        }
      };
    }), 25, 400);
  });
  it('套汗衫：接汗衫、閃褲子', () => {
    between(play('套汗衫', shirts, 400, (random) => {
      let at = 0;
      return (q, input, time) => {
        if (time < at) return;
        at = time + 0.18;
        const c = q.list.filter((x) => !x.pants && x.y < 350).sort((a, b) => (350 - a.y) / a.v - (350 - b.y) / b.v)[0];
        const pants = q.list.find((x) => x.pants && x.y > 240 && x.y < 372 && Math.abs(x.x - q.x) < 60);
        input.x = pants && (!c || c.y < 260) ? q.x + (q.x < pants.x ? -80 : 80) : (c?.x ?? 320) + shake(random, 30);
      };
    }), 15, 250);
  });
  it('倒粉：跟著管子就接得到', () => {
    between(play('倒粉', powder, 400, (random) => {
      const see = human(0.18, () => 0);
      let [at, to] = [0, 320];
      return (q, input, time) => {
        see(time);
        const near = q.flow.filter((f) => f.y > 250 && f.y < 350);
        if (time > at) [at, to] = [time + 0.18, (near.length ? near.reduce((a, f) => a + f.x, 0) / near.length : q.pipe) + shake(random, 22)];
        input.x = to;
      };
    }), 400, 8000);
  });
  it('演唱會場務：一次只能推一排', () => {
    expect(median(play('演唱會不動', concert, 100, () => () => {}))).toBeLessThan(300);
    between(play('演唱會場務', concert, 600, (random) => {
      let next = 0;
      return (q, _, time) => {
        if (time < next) return;
        next = time + 0.35 + random() * 0.15;
        concert.digit(q, 1 + q.rows.reduce((a, r, i) => (r.at + r.v > q.rows[a]!.at + q.rows[a]!.v ? i : a), 0));
      };
    }), 300, 3500);
  });
});

describe('空空運動遊樂場', () => {
  it('急流泛舟：會看前面就漂得遠', () => {
    between(play('急流泛舟', raft, 400, (random) => {
      let at = 0;
      return (q, input, time) => {
        if (time < at) return;
        at = time + 0.13;
        const ahead = raft.bankAt(q, raft.ME - 90);
        let to = ahead.mid;
        const t = q.things.filter((x) => x.kind !== 'fruit' && x.y < raft.ME && x.y > raft.ME - 190).sort((a, b) => b.y - a.y)[0];
        if (t && Math.abs(t.x - to) < t.r + 48) to = t.x + (t.x > ahead.mid ? -1 : 1) * (t.r + 52);
        input.way = way(to + shake(random, 16) - q.x - q.vx * 0.42, 14);
      };
    }), 200, 6000);
  });
  it('跳獨木：跳錯邊就結束', () => {
    const s = logs.create(seeded(1));
    logs.press(s, (-s.path[0]!) as 1 | -1, seeded(1));
    expect(s.over).toBe(true);
    between(play('跳獨木', logs, 400, (random) => {
      let next = 0.5;
      return (q, _, time) => {
        if (time < next) return;
        logs.press(q, (random() < 0.988 ? q.path[0]! : -q.path[0]!) as 1 | -1, random);
        next = time + 0.27 + random() * 0.12;
      };
    }), 25, 300);
  });
  it('丟咖哩：算好提前量才會進盤子', () => {
    between(play('丟咖哩', curry, 400, (random) => {
      const press = late(random, 0.04);
      return (q, _, __, dt) => {
        const v = q.guests.at(-1)?.v ?? 0;
        const g = q.guests.find((x) => !x.served && !x.full && x.x > curry.PLATE);
        if (press(g, !!g && g.x - curry.PLATE < v * (curry.FLY + 0.04), dt)) curry.press(q);
      };
    }), 20, 300);
  });
  it('空中飛人：每一對鞦韆都等得到能跳的時候', () => {
    const random = seeded(8);
    for (let i = 0; i < 40; i++) {
      const s = trapeze.create(random);
      s.score = i * 3;
      let best = 999;
      for (let q = 0; q < 1800; q++) {
        trapeze.step(s, 1 / 60, random);
        best = Math.min(best, trapeze.distance(s));
      }
      expect(best).toBeLessThan(trapeze.reach(s));
    }
    between(play('空中飛人', trapeze, 600, (rnd) => {
      const press = late(rnd, 0.1);
      return (q, _, __, dt) => {
        if (press(q.me, !q.fly && !q.move && trapeze.distance(q) < trapeze.reach(q) - 12, dt)) trapeze.press(q);
      };
    }), 12, 200);
  });
  it('水上跳格子：單腳雙腳要分清楚', () => {
    const s = hopscotch.create(seeded(1));
    hopscotch.press(s, s.stumps[1] === 1 ? 1 : -1, seeded(1));
    expect(s.hearts).toBe(2);
    between(play('水上跳格子', hopscotch, 400, (random) => {
      let next = 0.5;
      return (q, _, time) => {
        if (time < next || q.safe) return;
        const right = q.stumps[1] === 1 ? -1 : 1;
        hopscotch.press(q, (random() < 0.98 ? right : -right) as 1 | -1, random);
        next = time + 0.28 + random() * 0.14;
      };
    }), 40, 500);
  });
  it('拔蘿蔔：一直拉會斷，懂得鬆手就拔得起來', () => {
    expect(median(play('拔蘿蔔硬拉', carrot, 80, () => (_, input) => void (input.hold = true)))).toBeLessThan(200);
    between(play('拔蘿蔔', carrot, 80, (random) => {
      let limit = 0.8;
      return (q, input) => {
        if (input.hold && q.strain > limit) [input.hold, limit] = [false, 0.76 + shake(random, 0.16)];
        else if (!input.hold && q.strain < 0.3) input.hold = true;
      };
    }), 200, 900);
  });
  it('溫泉彈跳：越準彈越高', () => {
    const [good, poor] = [onsen.create(seeded(1)), onsen.create(seeded(1))];
    Object.assign(good, { y: 0, vy: -300 });
    Object.assign(poor, { y: 58, vy: -300 });
    onsen.press(good);
    onsen.press(poor);
    expect(good.vy).toBeGreaterThan(poor.vy);
    between(play('溫泉彈跳', onsen, 600, (random) => {
      let key = -1;
      let off = 0;
      return (q) => {
        if (key !== q.bounces) [key, off] = [q.bounces, shake(random, 0.085)];
        if (q.vy < 0 && q.y + q.vy * off < 4) onsen.press(q);
      };
    }), 60, 600);
  });
  it('高空彈跳：碰到水沒有分數，五次就結束', () => {
    expect(bungee.worth(0)).toBe(0);
    expect(bungee.worth(1)).toBeGreaterThan(bungee.worth(10));
    between(play('高空彈跳', bungee, 200, (random) => {
      let off = 0;
      return (q, input) => {
        if (q.mode === 'ready') {
          off = 4 + shake(random, 9);
          input.hold = false;
          bungee.press(q);
        } else if (q.mode === 'fall' && q.y + (q.v * q.v) / (2 * q.brake) > q.height - off) input.hold = true;
      };
    }), 200, 480);
  });
});
