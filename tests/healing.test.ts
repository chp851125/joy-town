import { describe, expect, it } from 'vitest';
import * as apple from '../src/games/apple-peel/logic';
import * as carpet from '../src/games/carpet-wash/logic';
import * as egg from '../src/games/egg-peel/logic';
import * as film from '../src/games/screen-film/logic';
import * as pottery from '../src/games/pottery/logic';
import * as squishy from '../src/games/squishy/logic';
import { median, play, shake } from './helpers/player';
import * as bubbles from '../src/games/bubble-wrap/logic';
import * as dish from '../src/games/dish-wash/logic';
import * as garden from '../src/games/sand-garden/logic';
import * as scratch from '../src/games/scratch-card/logic';
import * as sheep from '../src/games/wool-shear/logic';
import * as soap from '../src/games/soap-cut/logic';
import * as tidy from '../src/games/tidy-up/logic';
import * as washer from '../src/games/pressure-washer/logic';
import * as windows from '../src/games/window-wipe/logic';
import { seeded } from '../src/game-kit/random';
import { cleaned, mask, rub, type Point } from '../src/game-kit/wipe';

/** 用 gap 的間隔來回掃過整塊區域，每秒大約移動 700 單位；回傳花了幾秒 */
const sweep = (w: number, h: number, gap: number, stroke: (a: Point, b: Point) => boolean) => {
  let seconds = 0;
  for (let round = 0; round < 4; round++)
    for (let y = gap / 2, right = true; y < h + gap; y += gap, right = !right)
      for (let i = 0; i < 20; i++) {
        const at = (n: number) => ({ x: right ? (w * n) / 20 : w - (w * n) / 20, y });
        seconds += w / 20 / 700;
        if (stroke(at(i), at(i + 1))) return seconds;
      }
  return Infinity;
};

it('擦過的地方才會乾淨', () => {
  const m = mask(100, 100);
  rub(m, { x: 0, y: 50 }, { x: 100, y: 50 }, 25);
  expect(cleaned(m)).toBeGreaterThan(0.45);
  expect(cleaned(m)).toBeLessThan(0.6);
  expect(rub(m, { x: 0, y: 50 }, { x: 100, y: 50 }, 25)).toBe(0);
});

describe('高壓清洗', () => {
  it.each(washer.SCENES.map((x, i) => [x, i] as const))('%s 一兩分鐘內洗得完，黏的要用窄噴頭', (_, scene) => {
    const s = washer.create();
    for (let i = 0; i < scene; i++) washer.next(s);
    const wide = sweep(640, 480, 50, (a, b) => {
      washer.spray(s, a, b, 'wide');
      return s.dust.left < s.dust.total * 0.01;
    });
    expect(washer.isClear(s)).toBe(false);
    const narrow = sweep(640, 480, 26, (a, b) => {
      washer.spray(s, a, b, 'narrow');
      return washer.isClear(s);
    });
    expect(wide + narrow).toBeLessThan(90);
  });
});

describe('擦窗戶', () => {
  it('先抹泡泡再刮，一扇窗不到一分鐘', () => {
    const s = windows.create();
    const soap = sweep(windows.W, windows.H, 60, (a, b) => windows.stroke(s, a, b) === 'soaped');
    expect(s.step).toBe('wipe');
    const wipe = sweep(windows.W, windows.H, 56, (a, b) => windows.stroke(s, a, b) === 'clean');
    expect(soap + wipe).toBeLessThan(40);
    expect(windows.progress(s)).toBe(1);
  });
});

describe('洗碗', () => {
  it('刷完再沖，一個盤子很快', () => {
    const s = dish.create(seeded(1));
    const seconds = sweep(dish.R * 2, dish.R * 2, 40, (a, b) => dish.stroke(s, a, b) === 'scrubbed') + sweep(dish.R * 2, dish.R * 2, 70, (a, b) => dish.stroke(s, a, b) === 'clean');
    expect(seconds).toBeLessThan(25);
  });
});

describe('剃羊毛', () => {
  it('外層剃完才剃得到裡面，四隻都剃得完', () => {
    const s = sheep.create();
    const first = sheep.shave(s, sheep.body);
    expect(first.every((t) => t.layer === 1)).toBe(true);
    for (let n = 0; n < sheep.guests.length; n++) {
      const seconds = sweep(640, 480, 36, (a, b) => {
        for (let i = 0; i <= 3; i++) sheep.shave(s, { x: a.x + ((b.x - a.x) * i) / 3, y: a.y });
        return !sheep.left(s);
      });
      expect(seconds).toBeLessThan(60);
      expect(sheep.next(s)).toBe(n < sheep.guests.length - 1);
    }
  });
});

describe('切香皂', () => {
  it('外皮切完才看得到圖，再切一次才切得完', () => {
    const s = soap.create();
    const at = (x: number, y: number) => ({ x: soap.X + (x + 0.5) * soap.C, y: soap.Y + (y + 0.5) * soap.C });
    expect(soap.cut(s, at(3, 2))).toBe(-1);
    expect(soap.cut(s, at(0, 0))).toBe(0);
    expect(soap.cut(s, at(0, 0))).toBe(-1);
    for (let n = 0; n < 2; n++) for (let y = 0; y < soap.ROWS; y++) for (let x = 0; x < soap.COLS; x++) if (n || x || y) expect(soap.cut(s, at(x, y))).toBeGreaterThanOrEqual(0);
    expect(soap.left(s)).toBe(0);
  });
});

describe('戳泡泡紙', () => {
  it('每顆都戳得到，泡泡不會重疊', () => {
    const s = bubbles.create(seeded(1));
    for (const a of s.bubbles) for (const b of s.bubbles) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(bubbles.R * 2);
    for (const b of [...s.bubbles]) expect(bubbles.pop(s, b.x, b.y)).toBe(b);
    expect(bubbles.isClear(s)).toBe(true);
    expect(s.gifts).toBe(6);
  });
});

describe('刮刮樂', () => {
  it('中獎一定剛好三個一樣，沒中就不會湊到三個', () => {
    let wins = 0;
    const random = seeded(3);
    for (let i = 0; i < 400; i++) {
      const { symbols, win } = scratch.symbols(random);
      const most = Math.max(...scratch.prizes.map((_, k) => symbols.filter((x) => x === k).length));
      expect(symbols).toHaveLength(9);
      expect(most).toBe(win < 0 ? 2 : 3);
      wins += Number(win >= 0);
    }
    expect(wins / 400).toBeGreaterThan(0.4);
  });
});

describe('枯山水', () => {
  it('擺多一點、耙滿一點，分數比較高', () => {
    const s = garden.create();
    expect(garden.score(s)).toBe(0);
    garden.draw(s, { x: 0, y: 200 }, { x: 470, y: 200 });
    garden.place(s, 0, { x: 100, y: 100 });
    expect(garden.score(s)).toBeGreaterThan(15);
    expect(garden.place(s, 0, { x: -5, y: 100 })).toBe(false);
    expect(garden.pickUp(s, { x: 105, y: 100 })?.kind).toBe(0);
  });
});

describe('收拾房間', () => {
  it('放對影子才會收好，同款的影子可以互換', () => {
    for (let room = 0; room < tidy.rooms.length; room++) {
      const s = tidy.create(seeded(room), room);
      for (const item of s.items) {
        expect(item.x > 20 && item.x < 620 && item.y < 460).toBe(true);
        expect(tidy.drop(s, item)).toBe(false);
      }
      for (const item of s.items) {
        const free = s.items.filter((q) => !q.done && q.kind === item.kind).at(-1)!;
        Object.assign(item, { x: free.home.x + 10, y: free.home.y });
        if (tidy.rooms[room]!.turn) {
          expect(tidy.drop(s, item)).toBe(false);
          for (let n = 0; n < 4 && Math.abs(Math.sin(item.a / 2)) > 0.01; n++) tidy.rotate(item);
        }
        expect(tidy.drop(s, item)).toBe(true);
      }
      expect(tidy.isClear(s)).toBe(true);
    }
  });
});

describe('療癒第二批', () => {
  it('洗碗：有焦塊的盤子要多刷一次', () => {
    const s = dish.create(seeded(2), 3);
    const run = (gap: number, word: string) => sweep(dish.R * 2, dish.R * 2, gap, (a, b) => dish.stroke(s, a, b) === word);
    const seconds = run(40, 'scrubbed') + run(20, 'scoured') + run(70, 'clean');
    expect(seconds).toBeLessThan(35);
  });
  it('擦窗戶：有貼紙的窗戶撕完才能抹泡泡', () => {
    const s = windows.create(3);
    expect(windows.stroke(s, { x: 0, y: 0 }, { x: 90, y: 90 })).toBe('');
    for (const q of [...s.stickers]) windows.peel(s, q);
    expect(s.step).toBe('soap');
  });
  it('洗地毯：四步都做完，一張不到一分鐘', () => {
    const s = carpet.create();
    let seconds = 0;
    for (const x of carpet.steps) seconds += sweep(carpet.W, carpet.H, x.r * 1.5, (a, b) => carpet.stroke(s, a, b));
    expect(carpet.isClean(s)).toBe(true);
    expect(seconds).toBeLessThan(60);
  });
  it('剝茶葉蛋：每片殼都敲得到、剝得掉', () => {
    for (let n = 0; n < egg.EGGS; n++) {
      const s = egg.create(n);
      for (const q of s.pieces) expect(egg.pieceAt(s, egg.center(q))).toBe(q);
      for (const q of s.pieces) egg.crack(s, egg.center(q));
      expect(s.step).toBe('peel');
      expect(s.taps).toBeLessThan(s.pieces.length);
      for (const q of s.pieces) expect(egg.peel(s, q)).toBe(true);
      expect(s.step).toBe('done');
    }
  });
  it('削水果皮：跟得有點慢的玩家，四顆都削得完', () => {
    const list = play('削水果皮', apple, 200, (random) => {
      let to = 200;
      let next = 0;
      return (s, input, time) => {
        if (time >= next) [to, next] = [s.want + shake(random, 18), time + 0.18];
        input.y += (to - input.y) * 0.15;
        input.hold = true;
      };
    });
    expect(median(list)).toBeGreaterThan(260);
  });
  it('貼手機膜：沒對準不能貼，氣泡推得完', () => {
    const s = film.create(seeded(4));
    sweep(film.W, film.H, 40, (a, b) => film.wipe(s, a, b));
    expect(s.step).toBe('align');
    expect(film.stick(s)).toBeUndefined();
    s.film = { x: 4, y: -3 };
    expect(film.stick(s)).toBeCloseTo(5);
    for (let n = 0; n < 40 && s.step === 'push'; n++) {
      const q = s.bubbles[0]!;
      for (let i = 0, y = q.y; i < 40; i++, y += 12) film.push(s, { x: q.x, y }, { x: q.x, y: y + 12 });
    }
    expect(s.step).toBe('done');
  });
  it('捏捏樂：脆皮先裂再掉，掉光才開始揉', () => {
    const s = squishy.create();
    const at = (c: squishy.Cell) => ({ x: squishy.BODY.x + c.x, y: squishy.BODY.y + c.y });
    expect(squishy.squeeze(s, at(s.cells[0]!))!.fell).toHaveLength(0);
    expect(squishy.squeeze(s, at(s.cells[0]!))!.fell.length).toBeGreaterThan(0);
    let taps = 0;
    for (const c of s.cells) while (c.hp > 0 && taps++ < 200) squishy.squeeze(s, at(c));
    expect(squishy.left(s)).toBe(0);
    expect(taps).toBeLessThan(90);
  });
  it('轉盤陶藝：照著虛線捏，很快就會像', () => {
    for (let n = 0; n < pottery.goals.length; n++) {
      const s = pottery.create(n);
      const before = pottery.likeness(s);
      for (let i = 0; i < 60 * 25; i++) {
        const row = Math.floor(i / 15) % pottery.N;
        pottery.press(s, pottery.CX + pottery.goals[n]!.want[row]!, pottery.TOP + row * pottery.STEP, 1 / 60);
      }
      expect(before).toBeLessThan(0.6);
      expect(pottery.likeness(s)).toBeGreaterThan(0.8);
    }
  });
});
