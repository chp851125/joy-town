import { describe, expect, it } from 'vitest';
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
  it('上面壓著的切不到，由上往下切得完', () => {
    const s = soap.create();
    const at = (x: number, y: number) => ({ x: soap.X + (x + 0.5) * soap.C, y: soap.Y + (y + 0.5) * soap.C });
    expect(soap.cut(s, at(3, 2))).toBe(-1);
    for (let y = 0; y < soap.ROWS; y++) for (let x = 0; x < soap.COLS; x++) expect(soap.cut(s, at(x, y))).toBeGreaterThanOrEqual(0);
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
        expect(tidy.drop(s, item)).toBe(true);
      }
      expect(tidy.isClear(s)).toBe(true);
    }
  });
});
