import { describe, expect, it } from 'vitest';
import * as stitch from '../src/games/cross-stitch/logic';
import * as ear from '../src/games/ear-cleaning/logic';
import * as hoof from '../src/games/hoof-trim/logic';
import * as nose from '../src/games/nose-hair/logic';
import * as paint from '../src/games/paint-mix/logic';
import * as piggy from '../src/games/piggy-bath/logic';
import * as pimple from '../src/games/pimple-pop/logic';
import * as rust from '../src/games/rust-restore/logic';
import * as teeth from '../src/games/teeth-cleaning/logic';
import * as turtle from '../src/games/turtle-clean/logic';
import * as wax from '../src/games/wax-crack/logic';
import { seeded } from '../src/game-kit/random';
import { median, rounds, shake, stats, trayPlayer } from './helpers/player';

describe.each([['洗牙', teeth.rules], ['修牛蹄', hoof.rules], ['洗海龜', turtle.rules], ['小豬洗澎澎', piggy.rules], ['除鏽翻新', rust.rules]])('%s', (name, rules) => {
  it('用錯工具會提醒，不會有進度', () => {
    const { s, choose, down, move } = trayPlayer(rules, seeded(1));
    choose((s.steps[0]!.tool + 1) % 4);
    down(60, 60);
    for (let y = 60; y < 440; y += 30) move(y % 60 ? 440 : 40, y);
    expect([s.step, s.score]).toEqual([0, 0]);
  });
  it('照順序做就能完成全部客人，兩到八分鐘', () => {
    const list = stats(`${name}秒數`, rounds(2, (random) => {
      const { s, choose, down, up, move, tick, time } = trayPlayer(rules, random);
      while (!s.over && time() < 900) {
        if (s.rest > 0) {
          tick(0.1);
          continue;
        }
        const [client, step] = [s.client, s.step];
        const now = s.steps[step]!;
        choose(now.tool);
        tick(0.6);
        const same = () => s.client === client && s.step === step && s.rest <= 0;
        if (!same()) continue;
        if (now.mask) {
          for (let y = 10; y < 480 && same(); y += 20) {
            const row = Array.from({ length: now.mask.w }, (_, i) => i).filter((i) => [0, 1, 2].some((k) => now.mask!.dirty[(Math.floor(y / 8) + k) * now.mask!.w + i]));
            if (!row.length) continue;
            down(row[0]! * 8, y);
            move(row.at(-1)! * 8 + 8, y + shake(random, 8), 700);
            up();
          }
          continue;
        }
        tick(0.35);
        const i = now.items.find((x) => x.done < 1)!;
        down(i.x + shake(random, 8), i.y + shake(random, 8));
        if (now.kind === 'pull') move(i.x + 90, i.y + 90);
        if (now.kind === 'hold') tick(1.1);
        if (now.kind === 'turn') for (let a = 0; a < 12 && same() && i.done < 1; a += 0.3) move(i.x + Math.cos(a) * 30, i.y + Math.sin(a) * 30);
        up();
      }
      expect(s.over).toBe(true);
      return time();
    }));
    expect(list[0]).toBeGreaterThan(60);
    expect(list.at(-1)).toBeLessThan(480);
  });
});

describe('擠粉刺', () => {
  const setup = (kind: pimple.Kind) => {
    const player = trayPlayer(pimple.rules, seeded(2));
    return { ...player, p: player.s.pores.find((x) => x.kind === kind)! };
  };
  it('沒熱敷拔不出來，熱敷後拉長就出來', () => {
    const { p, choose, down, up, move, tick } = setup('black');
    choose(1);
    down(p.x, p.y);
    move(p.x + 100, p.y);
    up();
    expect(p.done).toBe(false);
    choose(0);
    down(p.x, p.y);
    tick(1);
    up();
    choose(1);
    down(p.x, p.y);
    move(p.x + 100, p.y);
    expect(p.done).toBe(true);
  });
  it('壓到剛好放開最漂亮，壓太久會紅，要冰敷', () => {
    const { s, p, choose, down, up, tick } = setup('white');
    p.open = 1;
    choose(2);
    down(p.x, p.y);
    tick(0.95);
    up();
    expect([p.done, p.red, s.perfect]).toEqual([true, 0, 1]);
    const other = s.pores.find((x) => x.kind === 'big')!;
    other.open = 1;
    down(other.x, other.y);
    tick(3);
    up();
    expect(other.done).toBe(true);
    expect(other.red).toBe(1);
    choose(3);
    down(other.x, other.y);
    tick(1);
    expect(other.red).toBe(0);
  });
});

describe('掏耳朵', () => {
  it('運到出口才算，撞到牆會痛', () => {
    const { s, down, up, move } = trayPlayer(ear.rules, seeded(3));
    const x = s.wax.find((i) => !i.hard)!;
    down(x.x, x.y);
    move(ear.middle(x.y, s.bend) + 90, x.y);
    expect([x.done, s.ouch]).toEqual([false, 1]);
    up();
    down(x.x, x.y);
    for (let y = x.y; y > 20; y -= 12) move(ear.middle(Math.max(ear.TOP, y), s.bend), y);
    expect([x.done, s.ouch]).toEqual([true, 1]);
  });
  it('硬的要先滴軟', () => {
    const { s, choose, down, up, tick } = trayPlayer(ear.rules, seeded(3));
    const x = s.wax.find((i) => i.hard)!;
    down(x.x, x.y);
    expect(s.carry).toBe(-1);
    up();
    choose(1);
    down(x.x, x.y);
    tick(1);
    up();
    choose(0);
    down(x.x, x.y);
    expect(s.wax[s.carry]).toBe(x);
  });
});

describe('脆皮捏捏', () => {
  it('蠟片剛好拼滿整個捏捏', () => {
    const area = wax.shatter(seeded(1)).reduce((sum, { shape }) => {
      let a = 0;
      for (let i = 0; i < shape.length; i += 2) a += shape[i]! * shape[(i + 3) % shape.length]! - shape[(i + 2) % shape.length]! * shape[i + 1]!;
      return sum + Math.abs(a) / 2;
    }, 0);
    expect(area / (Math.PI * wax.RX * wax.RY)).toBeCloseTo(1, 1);
  });
  it('第一下裂開，第二下掉下來，五個都剝完就結束', () => {
    const { s, down, up, tick, time } = trayPlayer(wax.rules, seeded(1));
    const x = s.shards[0]!;
    down(x.x, x.y);
    up();
    expect(x.hits).toBe(1);
    while (!s.over && time() < 600) {
      const next = s.shards.find((i) => i.hits < 2) ?? { x: 240, y: 240 };
      down(next.x, next.y);
      tick(0.12);
      up();
      tick(0.12);
    }
    expect(s.over).toBe(true);
    expect(time()).toBeGreaterThan(40);
  });
});

describe('十字繡', () => {
  it('圖都是 16×16，號碼都有顏色', () => {
    for (const { name, rows, colors } of stitch.patterns) {
      expect(rows, name).toHaveLength(16);
      for (const row of rows) expect(row, name).toMatch(new RegExp(`^[1-${colors.length}]{16}$`));
      for (let i = 1; i <= colors.length; i++) expect(rows.join(''), name).toContain(String(i));
    }
  });
  it('只能繡選到的號碼，繡完自動換色，兩張繡完結束', () => {
    const { s, down, up, move, tick, time } = trayPlayer(stitch.rules, seeded(1));
    const other = Array.from({ length: 256 }, (_, i) => i).find((i) => stitch.want(s, i) !== 0)!;
    down(16 + (other % 16) * 28 + 14, 16 + Math.floor(other / 16) * 28 + 14);
    up();
    expect(s.done[other]).toBe(0);
    while (!s.over && time() < 900)
      for (let y = 30; y < 470; y += 28) {
        down(20, y);
        move(460, y, 1200);
        up();
        tick(0.1);
      }
    expect(s.over).toBe(true);
    expect(s.score).toBeGreaterThan(600);
  });
});

describe('調色', () => {
  it('照配方加就一定 100%，差很多分數就低', () => {
    const { s, choose } = trayPlayer(paint.rules, seeded(5));
    s.recipe.forEach((n, i) => Array.from({ length: n }, () => choose(i)));
    choose(6);
    expect(s.last).toBe(100);
    expect(paint.match(paint.mix([1, 0, 0, 0, 0]), paint.mix([0, 0, 1, 0, 0]))).toBeLessThan(30);
    expect(paint.match(paint.mix([1, 1, 0, 0, 0]), paint.mix([2, 3, 0, 0, 0]))).toBeGreaterThan(75);
  });
  it('黃加藍是綠色', () => {
    const [r, g, b] = paint.mix([0, 1, 1, 0, 0]);
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
  });
});

describe('拔鼻毛', () => {
  it('慢慢拉會打噴嚏，乾脆地拉就沒事', () => {
    const { s, down, move, tick } = trayPlayer(nose.rules, seeded(1));
    const h = s.hairs[0]!;
    down(h.x, h.y + 20);
    move(h.x, h.y + 20 + h.need + 4, 1400);
    expect([s.count, s.blown]).toEqual([1, 0]);
    const next = s.hairs[0]!;
    down(next.x, next.y + 20);
    tick(3);
    expect(s.blown).toBe(1);
  });
  it('普通玩家一分鐘可以拔二十根以上', () => {
    const list = stats('拔鼻毛根數', rounds(8, (random) => {
      const { s, down, up, move, tick } = trayPlayer(nose.rules, random);
      while (!s.over) {
        tick(0.35 + random() * 0.4);
        const h = s.hairs[0];
        if (!h || s.sneeze > 0) continue;
        down(h.x + shake(random, 20), h.y + 20);
        move(h.x, h.y + 190, 500 + random() * 500);
        up();
      }
      return s.count;
    }));
    expect(median(list)).toBeGreaterThan(20);
  });
});
