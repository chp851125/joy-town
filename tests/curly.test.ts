import { describe, expect, it } from 'vitest';
import * as chocolate from '../src/games/curly-chocolate/logic';
import * as lesson from '../src/games/curly-class/logic';
import * as makeup from '../src/games/curly-makeup/logic';
import * as outing from '../src/games/curly-outing/logic';
import * as pets from '../src/games/curly-pets/logic';
import * as pizza from '../src/games/curly-pizza/logic';
import * as potion from '../src/games/curly-potion/logic';
import * as sauce from '../src/games/curly-sauce/logic';
import * as sushi from '../src/games/curly-sushi/logic';
import * as tailor from '../src/games/curly-tailor/logic';
import { seeded } from '../src/game-kit/random';
import { late, median, play, shake } from './helpers/player';

const between = (list: number[], low: number, high: number) => {
  expect(median(list)).toBeGreaterThanOrEqual(low);
  expect(median(list)).toBeLessThanOrEqual(high);
};
const middle = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

describe('捲捲系列', () => {
  it('迴轉壽司：拿沒人點的會扣心', () => {
    const random = seeded(1);
    const s = sushi.create(random);
    sushi.press(s, 0, random, { x: s.plates[2]!.x, y: sushi.BELT });
    expect(s.hearts).toBe(2);
    between(play('迴轉壽司', sushi, 120, (rnd) => {
      let next = 1;
      return (q, _, time) => {
        if (time < next) return;
        next = time + 0.8 + rnd() * 0.6;
        const want = q.guests.flatMap((g) => g?.want ?? []);
        const plate = q.plates.find((x) => x.x > 40 && x.x < 600 && want.includes(x.kind));
        if (plate) sushi.press(q, 0, rnd, { x: plate.x + shake(rnd, 20), y: sushi.BELT });
      };
    }), 250, 2000);
  });
  it('巧克力工廠：在噴嘴下面灌對口味', () => {
    const s = chocolate.create(seeded(1));
    s.molds[0]!.x = chocolate.NOZZLE;
    chocolate.digit(s, s.molds[0]!.want + 1);
    expect(s.score).toBe(15);
    between(play('巧克力工廠', chocolate, 130, (random) => {
      const press = late(random, 0.08);
      return (q, _, __, dt) => {
        const m = q.molds.find((x) => x.got < 0);
        if (press(m, !!m && m.x < chocolate.NOZZLE + q.speed * 0.08, dt)) chocolate.digit(q, random() < 0.985 ? m!.want + 1 : 1);
      };
    }), 500, 2500);
  });
  it('上課偷吃：一直吃會被抓，看驚嘆號就沒事', () => {
    expect(median(play('上課一直吃', lesson, 80, () => (_, input) => void (input.hold = true)))).toBeLessThan(90);
    between(play('上課偷吃', lesson, 80, (random) => {
      let [see, wait] = ['write', 0];
      return (q, input, _, dt) => {
        if (q.mode !== see) [see, wait] = [q.mode, 0.24 + random() * 0.2];
        if ((wait -= dt) < 0) input.hold = q.mode === 'write';
      };
    }), 80, 400);
  });
  it('中餐館配醬：每天的搭配不會自己變，配對才有分', () => {
    const random = seeded(2);
    const s = sauce.create(random);
    sauce.digit(s, 1, random);
    expect(s.phase).toBe('serve');
    expect(s.menu).toContain(s.now);
    sauce.digit(s, s.pairs[s.now]! + 1, random);
    expect(s.score).toBeGreaterThan(9);
    between(play('中餐館配醬', sauce, 900, (rnd) => {
      let think = 0;
      return (q, _, __, dt) => {
        if (q.phase !== 'serve') return void (think = 0.8 + rnd() * 0.8);
        /* 菜越多越容易記錯 */
        if ((think -= dt) < 0) sauce.digit(q, rnd() < 1 - Math.max(0, q.menu.length - 3) * 0.02 ? q.pairs[q.now]! + 1 : 1, rnd);
      };
    }), 250, 3000);
  });
  it('魔藥鍋：十種組合都不一樣，都煮得出來', () => {
    expect(new Set(potion.forms.map((f) => f.mix.join())).size).toBe(10);
    const s = potion.create(seeded(1));
    for (const f of potion.forms) {
      for (const i of f.mix) potion.digit(s, i + 1);
      potion.digit(s, 6);
      for (let i = 0; i < 90; i++) potion.step(s, 1 / 60);
    }
    expect(s.found).toHaveLength(10);
    expect(s.score).toBe(1000);
    for (let i = 0; i < 180; i++) potion.step(s, 1 / 60);
    expect(s.over).toBe(true);
  });
  it('出門找東西：清單上的都在房間裡，而且沒有被完全蓋住', () => {
    const random = seeded(3);
    const s = outing.create(random);
    for (let level = 1; level < 12; level++) {
      s.time = 45;
      for (const kind of s.list) {
        const t = s.things.filter((x) => x.kind === kind);
        expect(t).toHaveLength(1);
        outing.press(s, 0, random, t[0]);
      }
      expect(s.wait).toBeGreaterThan(0);
      for (let i = 0; i < 120 && s.level === level; i++) outing.step(s, 1 / 60, random);
    }
    between(play('出門找東西', outing, 900, (rnd) => {
      let think = 2;
      return (q, _, __, dt) => {
        if (q.wait || (think -= dt) > 0) return;
        /* 東西越多找越久 */
        think = 0.8 + rnd() * 0.12 * q.things.length;
        const t = rnd() < 0.05 ? q.things[0]! : q.things.find((x) => !x.found && q.list.includes(x.kind))!;
        outing.press(q, 0, rnd, t);
      };
    }), 100, 1500);
  });
  it('化妝：一模一樣分數最高', () => {
    between(play('化妝', makeup, 200, (random) => {
      let think = 0;
      return (q, _, __, dt) => {
        if (q.phase !== 'paint' || (think -= dt) > 0) return;
        think = 0.7 + random() * 0.6;
        const i = q.now.indexOf(-1);
        if (i < 0) makeup.press(q, 0, random, middle(makeup.done));
        else makeup.press(q, 0, random, middle(makeup.cell(i, random() < 0.88 ? q.want[i]! : 0)));
      };
    }), 350, 850);
  });
  it('裁縫店：選對三樣、縫三次就完成', () => {
    const random = seeded(1);
    const s = tailor.create(random);
    for (const x of s.want) tailor.digit(s, x + 1);
    expect(s.phase).toBe('sew');
    for (let i = 0; i < 3; i++) tailor.press(s, 0, random);
    expect(s.made).toBe(1);
    between(play('裁縫店', tailor, 120, (rnd) => {
      let think = 1.2;
      return (q, _, __, dt) => {
        if (q.phase === 'show') return void (think = 1 + rnd() * 0.6);
        if ((think -= dt) > 0) return;
        if (q.phase === 'pick') {
          const row = q.now.indexOf(-1);
          tailor.press(q, 0, rnd, middle(tailor.cell(row, rnd() < 0.96 ? q.want[row]! : 0)));
          think = 0.6 + rnd() * 0.4;
        } else if (Math.abs(tailor.needleAt(q) - 0.5 + shake(rnd, 0.1)) < 0.08) {
          tailor.press(q, 0, rnd);
          think = 0.4;
        }
      };
    }), 350, 1500);
  });
  it('寵物美容：工具順序不對刷不動', () => {
    const random = seeded(1);
    const s = pets.create(random);
    pets.digit(s, 2);
    for (const q of pets.patches) pets.step(s, 0.01, random, { ...q, hold: true, way: 0, keys: 0 });
    expect(s.done.every((x) => x === 0)).toBe(true);
    pets.digit(s, 1);
    for (const q of pets.patches) pets.step(s, 0.01, random, { ...q, hold: true, way: 0, keys: 0 });
    expect(s.stage).toBe(1);
    between(play('寵物美容隻數', pets, 120, (rnd) => {
      let wait = 1;
      return (q, input, _, dt) => {
        if (q.rest || (wait -= dt) > 0) return;
        if (q.tool !== q.stage) {
          pets.digit(q, q.stage + 1);
          input.hold = false;
          wait = 0.7 + rnd() * 0.3;
          return;
        }
        input.hold = true;
        const next = pets.patches.filter((_, i) => q.done[i]! <= q.stage).sort((a, b) => Math.hypot(a.x - input.x, a.y - input.y) - Math.hypot(b.x - input.x, b.y - input.y))[0];
        if (!next) return;
        const far = Math.hypot(next.x - input.x, next.y - input.y) || 1;
        input.x += ((next.x - input.x) / far) * Math.min(far, 520 * dt);
        input.y += ((next.y - input.y) / far) * Math.min(far, 520 * dt);
      };
    }, (q) => q.count), 4, 12);
  });
  it('做披薩：數量不對不能烤，烤到綠色區才算好', () => {
    const random = seeded(1);
    const s = pizza.create(random);
    pizza.press(s, 0, random);
    expect(s.phase).toBe('top');
    between(play('做披薩', pizza, 140, (rnd) => {
      let think = 1.5;
      return (q, _, __, dt) => {
        if (q.phase === 'show') return void (think = 1.2);
        if (q.phase === 'bake') {
          if (q.heat > 0.66 + shake(rnd, 0.1)) pizza.press(q, 0, rnd);
          return;
        }
        if ((think -= dt) > 0) return;
        think = 0.45 + rnd() * 0.25;
        const need = q.order.findIndex((n, i) => pizza.count(q, i) < n);
        if (need < 0) pizza.press(q, 0, rnd);
        else if (q.tool !== need) pizza.press(q, 0, rnd, middle(pizza.trays[need]!));
        else {
          const [a, far] = [rnd() * 6.28, rnd() * 100];
          pizza.press(q, 0, rnd, { x: pizza.PIE.x + Math.cos(a) * far, y: pizza.PIE.y + Math.sin(a) * far });
        }
      };
    }), 250, 1000);
  });
});
