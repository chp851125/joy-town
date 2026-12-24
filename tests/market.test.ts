import { describe, expect, it } from 'vitest';
import * as buffet from '../src/games/buffet-plate/logic';
import * as cutlet from '../src/games/chicken-cutlet/logic';
import * as cotton from '../src/games/cotton-candy/logic';
import * as egg from '../src/games/egg-cake/logic';
import * as tofu from '../src/games/tofu-pudding/logic';
import * as yam from '../src/games/yam-balls/logic';
import * as rolls from '../src/games/ball-line/logic';
import * as cans from '../src/games/can-toss/logic';
import * as marbles from '../src/games/marble-board/logic';
import * as nails from '../src/games/nail-strike/logic';
import * as pitch from '../src/games/pitch-grid/logic';
import * as shrimps from '../src/games/shrimp-catch/logic';
import * as ring from '../src/games/goldfish-ring/logic';
import * as deluxe from '../src/games/takoyaki-deluxe/logic';
import { seeded } from '../src/game-kit/random';
import { median, play, shake } from './helpers/player';

/** 普通玩家玩得到的長度：不會一開始就輸，也不會玩不完 */
const between = (list: number[], low: number, high: number) => {
  expect(median(list)).toBeGreaterThanOrEqual(low);
  expect(median(list)).toBeLessThanOrEqual(high);
};
const middle = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

describe('夜市', () => {
  it('全配章魚燒：數量和配料都對才能交', () => {
    const random = seeded(3);
    const s = deluxe.create(random);
    const o = s.orders[0]!;
    s.box = o.count;
    expect(deluxe.fits(s, o)).toBe(false);
    for (const top of o.need) deluxe.press(s, 0, random, middle(deluxe.topAt(top)));
    deluxe.press(s, 0, random, middle(deluxe.SERVE));
    expect(s.served).toBe(1);
    expect(s.box).toBe(0);
    between(play('全配章魚燒', deluxe, 110, (rnd) => {
      let next = 0;
      return (q, _, time) => {
        if (time < next) return;
        next = time + 0.28 + rnd() * 0.16;
        const tap = (at: { x: number; y: number }) => deluxe.press(q, 0, rnd, at);
        const o = q.orders.filter((x) => x).sort((a, b) => a!.left - b!.left)[0];
        if (o && q.box === o.count) {
          const top = o.need.find((x) => !q.tops.includes(x));
          return void tap(middle(top === undefined ? deluxe.SERVE : deluxe.topAt(top)));
        }
        if (o && q.box > o.count) return void tap(middle(deluxe.REDO));
        const i = q.holes.findIndex((h) => h.stage === 'burnt' || (deluxe.isReady(h) && (h.stage === 'first' || o)));
        const j = i < 0 ? q.holes.findIndex((h) => h.stage === 'batter' || h.stage === 'empty') : i;
        if (j >= 0) tap(deluxe.holeAt(j));
      };
    }), 300, 900);
  });
  it('圓盆撈金魚：倒進碗裡才算，普通玩家拿得到銅賞', () => {
    const random = seeded(1);
    const s = ring.create(random);
    s.hold = s.fish.pop();
    s.net = { x: 100, y: 100 };
    ring.release(s, random);
    expect(s.caught).toBe(0);
    s.hold = s.fish.pop();
    s.net = { ...ring.BOWL };
    ring.release(s, random);
    expect(s.caught).toBe(1);
    between(play('圓盆撈金魚', ring, 100, (rnd) => {
      let next = 0;
      let to = { x: 300, y: 200 };
      return (q, input, time) => {
        if (time >= next) {
          next = time + 0.2;
          if (q.hold) {
            to = { x: ring.BOWL.x, y: ring.BOWL.y };
            if (ring.inBowl(q.net)) ring.release(q, rnd);
          } else {
            const f = q.on ?? q.fish.find((x) => x.kind < 2)!;
            const now = ring.spot(f, q.time);
            to = { x: now.x + shake(rnd, 45) - Math.sin(f.a) * 12, y: now.y + shake(rnd, 45) + Math.cos(f.a) * 12 };
            if (!q.down && Math.hypot(q.net.x - now.x, q.net.y - now.y) < 40) ring.press(q, 0);
          }
        }
        input.x += (to.x - input.x) * 0.12;
        input.y += (to.y - input.y) * 0.12;
      };
    }, (q) => q.caught), 4, 16);
  });
  it('敲釘子：兩下極佳就到底', () => {
    const s = nails.create(seeded(1));
    for (let i = 0; i < 2; i++) {
      nails.press(s, 0);
      s.power = s.zone;
      nails.release(s);
    }
    expect(s.score).toBeGreaterThanOrEqual(40);
    between(play('敲釘子', nails, 300, (rnd) => {
      let ready = -1;
      return (q, _, time, dt) => {
        if (q.wait > 0) return;
        if (!q.up) return void nails.press(q, 0);
        if (ready < 0 && Math.abs(q.power - q.zone) < nails.width(q) && q.t > 0.3) ready = Math.max(0, 0.02 + shake(rnd, 0.09));
        if (ready >= 0 && (ready -= dt) < 0) {
          ready = -1;
          nails.release(q);
        }
        void time;
      };
    }), 120, 480);
  });
  it('棒球九宮格：十二球之內，普通玩家連得成幾條線', () => {
    expect(pitch.linesOf([true, true, true, false, false, false, false, false, false])).toBe(1);
    between(play('棒球九宮格', pitch, 90, (rnd) => (q, input) => {
      const to = pitch.cell(Math.max(0, q.open.findIndex((x) => !x)));
      if (!q.aim) Object.assign(input, { x: to.x + shake(rnd, 34), y: to.y - 8 + shake(rnd, 34) });
      if (q.fly) return;
      if (!q.aim) pitch.press(q, 0);
      else if (q.t > 0.72 + shake(rnd, 0.1)) pitch.release(q, rnd);
    }), 100, 700);
  });
  it('珠仔台：每顆都會停，普通玩家大約拿銅賞', () => {
    between(play('珠仔台', marbles, 150, (rnd) => {
      let goal = 0.6;
      return (q) => {
        if (q.ball) return;
        if (!q.hold) {
          goal = 0.35 + rnd() * 0.6;
          marbles.press(q, 0);
        } else if (q.pull >= goal) marbles.release(q, rnd);
      };
    }), 110, 420);
  });
  it('丟罐子：抽掉底層上面會倒，普通玩家過得了一兩關', () => {
    const s = cans.create();
    s.hold = true;
    s.power = 1;
    s.x = 320 - cans.sway(s).x;
    s.y = cans.SHELF - 30 - cans.sway(s).y;
    cans.release(s, () => 0.5);
    for (let i = 0; i < 40; i++) cans.step(s, 1 / 60, () => 0.5, { x: 320, y: 290, hold: false, way: 0, keys: 0 });
    expect(cans.left(s)).toBeLessThan(5);
    between(play('丟罐子', cans, 200, (rnd) => {
      let off = { x: 0, y: 0 };
      return (q, input) => {
        const stand = q.cans.filter((c) => !c.gone).sort((a, b) => a.row - b.row || Math.abs(a.x - 320) - Math.abs(b.x - 320))[0];
        if (!stand) return;
        const w = cans.sway(q);
        Object.assign(input, { x: stand.x - w.x * 0.6 + off.x, y: stand.y - w.y * 0.6 + off.y });
        if (q.fly || q.wait > 0) return;
        if (!q.hold) {
          off = { x: shake(rnd, 26), y: shake(rnd, 22) };
          cans.press(q, 0);
        } else if (q.power >= 1) cans.release(q, rnd);
      };
    }), 80, 900);
  });
  it('推球連線：十二顆球最多填十二洞，普通玩家連得到線', () => {
    expect(rolls.lines).toHaveLength(10);
    between(play('推球連線', rolls, 120, (rnd) => (q, input) => {
      if (q.roll) return;
      const free = Array.from({ length: 16 }, (_, i) => i).filter((i) => !q.full[i]);
      const score = (i: number) => Math.max(...rolls.lines.filter((l) => l.includes(i)).map((l) => l.filter((x) => q.full[x]).length));
      const to = free.sort((a, b) => score(b) - score(a))[0]!;
      input.x = rolls.hole(to).x;
      const want = (3 - Math.floor(to / 4) + 0.5) / 4;
      if (!q.hold) return void (Math.abs(q.x - input.x) < 4 && rolls.press(q, 0));
      if (q.t > 0.1 && Math.abs(q.power - want) < 0.05 + rnd() * 0.05) rolls.release(q, rnd);
    }, (q) => q.made), 1, 5);
  });
  it('釣蝦：掙扎時停住就不會斷線', () => {
    between(play('釣蝦', shrimps, 100, (rnd) => {
      let next = 0;
      let to = { x: 320, y: 300 };
      return (q, input, time) => {
        if (time >= next) {
          next = time + 0.22 + rnd() * 0.08;
          if (q.on) to = q.jerk > 0 ? { x: q.x, y: q.y } : { x: q.x, y: q.y - 30 - rnd() * 26 };
          else {
            const near = q.list.reduce((a, b) => (Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b));
            const tail = shrimps.tailOf(near);
            if (Math.hypot(tail.x - q.x, tail.y - q.y) < 22) shrimps.press(q, 0);
            to = { x: tail.x + near.vx * 0.2 + shake(rnd, 14), y: tail.y + shake(rnd, 14) };
          }
        }
        input.x += (to.x - input.x) * 0.2;
        input.y += (to.y - input.y) * 0.2;
      };
    }, (q) => q.caught), 5, 22);
  });
  it('炸地瓜球：普通玩家的節奏感撐得過好幾鍋', () => {
    between(play('炸地瓜球', yam, 400, (rnd) => {
      const off = new Map<yam.Note, number>();
      return (q) => {
        const n = q.notes.find((x) => !x.done);
        if (!n || q.rest > 0) return;
        if (!off.has(n)) off.set(n, shake(rnd, 0.13 + q.batch * 0.012));
        if (q.t >= n.at + off.get(n)!) yam.press(q, 0, rnd, yam.ball(n.ball));
      };
    }), 300, 6000);
  });
  it('捲棉花糖：照單做、大小接近就有高分', () => {
    between(play('捲棉花糖', cotton, 200, (rnd) => {
      let next = 0;
      let off = 0;
      return (q, _, time) => {
        if (q.phase === 'spin') return void (q.size >= q.goal + off && cotton.release(q));
        if (time < next) return;
        next = time + 0.7;
        const tap = (b: { x: number; y: number; w: number; h: number }) => cotton.press(q, 0, rnd, middle(b));
        if (q.phase === 'sugar') {
          if (q.sugar !== q.want.sugar) return void tap(cotton.sugarAt(q.want.sugar));
          off = shake(rnd, 0.1);
          cotton.press(q, 0, rnd, cotton.MACHINE);
        } else if (q.phase === 'deco') tap(q.ear !== q.want.ear ? cotton.partAt(q.want.ear) : q.face !== q.want.face ? cotton.partAt(3 + q.want.face) : cotton.DONE);
      };
    }), 420, 600);
  });
  it('炸雞排：一局賣得出好幾塊', () => {
    between(play('炸雞排', cutlet, 110, (rnd) => {
      let next = 0;
      return (q, input, time) => {
        if (q.phase === 1) {
          input.hold = true;
          const c = cutlet.crumbs[cutlet.crumbs.findIndex((_, i) => !q.coat.includes(i))];
          if (c) Object.assign(input, { x: input.x + (cutlet.MEAT.x + c.x - input.x) * 0.15, y: input.y + (cutlet.MEAT.y + c.y - input.y) * 0.15 });
          return;
        }
        input.hold = false;
        if (q.phase === 2) return void (q.fry > cutlet.FRY.best + shake(rnd, 0.4) && cutlet.press(q, 0, rnd));
        if (time < next) return;
        next = time + (q.phase === 0 ? 0.17 : 0.55);
        if (q.phase === 0) return void cutlet.press(q, 0, rnd);
        const need = [0, 1, 2, 3].find((i) => q.want.spice.includes(i) !== q.spice.includes(i));
        cutlet.press(q, 0, rnd, middle(need !== undefined ? cutlet.spiceAt(need) : q.cut !== q.want.cut ? cutlet.CUT : cutlet.SERVE));
      };
    }), 300, 1100);
  });
  it('豆花老樣子：記性普通的人也端得出十幾碗', () => {
    between(play('豆花', tofu, 400, (rnd) => {
      let next = 0;
      let guess: number[] | undefined;
      let now: tofu.Guest | undefined;
      return (q, _, time) => {
        if (time < next || !q.guest) return;
        next = time + 0.6;
        if (now !== q.guest) {
          now = q.guest;
          const right = q.taste[now.who]!;
          guess = now.say || rnd() > 0.05 + q.met * 0.02 ? right : [right[0]!];
        }
        const need = [0, 1, 2, 3, 4, 5].find((i) => guess!.includes(i) !== q.bowl.includes(i));
        tofu.press(q, 0, rnd, middle(need === undefined ? tofu.SERVE : tofu.topAt(need)));
      };
    }, (q) => q.served), 9, 60);
  });
  it('雞蛋糕：麵糊量要對，普通玩家不會太早打烊', () => {
    expect(egg.good({ shape: 0, fill: 0.4, flavor: 0, stage: 0, t: 0 })).toBe(false);
    between(play('雞蛋糕', egg, 110, (rnd) => {
      let next = 0;
      let stop = 0.8;
      return (q, _, time) => {
        if (q.pour >= 0) return void (q.molds[q.pour]!.fill > stop && egg.release(q));
        if (time < next) return;
        next = time + 0.32 + rnd() * 0.15;
        const ready = q.molds.findIndex((m) => m.stage && m.t > egg.SIDE);
        if (ready >= 0) return void egg.press(q, 0, rnd, egg.moldAt(ready));
        const need = [0, 1, 2, 3].find((f) => q.orders.reduce((a, o) => a + (o?.flavor === f ? o.count : 0), 0) > q.bag[f]! + q.molds.filter((m) => m.stage && m.flavor === f).length);
        const free = q.molds.findIndex((m) => !m.stage);
        if (need === undefined || free < 0) return;
        if (q.flavor !== need) return void egg.digit(q, need + 1);
        stop = 0.84 + shake(rnd, 0.16);
        egg.press(q, 0, rnd, egg.moldAt(free));
      };
    }), 180, 700);
  });
  it('自助餐：估得差不多就有不錯的分數，超過會很慘', () => {
    between(play('自助餐', buffet, 220, (rnd) => {
      let next = 0;
      let guess = 0;
      let round = 0;
      return (q, _, time) => {
        if (q.round !== round) [round, guess] = [q.round, 10];
        if (time < next || q.phase !== 'pick') return;
        next = time + 1.2;
        const i = Math.floor(rnd() * q.menu.length);
        const about = buffet.cost(q.menu[i]!) * (0.8 + rnd() * 0.4);
        if (guess + about < q.budget + 3) {
          guess += about;
          buffet.digit(q, i + 1, rnd);
        } else if (rnd() < 0.3) buffet.press(q, 0, rnd, middle(buffet.PAY));
      };
    }), 150, 460);
  });
});
