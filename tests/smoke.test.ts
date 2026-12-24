import { beforeAll, describe, expect, it, vi } from 'vitest';
import { thumbs } from '../src/art/thumbs';
import { seeded } from '../src/game-kit/random';
import type { CreateGame, Kit } from '../src/game-kit/types';
import { arrange, locate, type Layout } from '../src/game-kit/arrange';
import { phone } from '../src/lib/phone';

/** 每款遊戲都用假的畫布亂按一陣子，確定不會壞掉、數字不會算壞。 */
const games = import.meta.glob<{ default: CreateGame; tall?: boolean }>('../src/games/*/index.ts');
const infos = import.meta.glob<{ howTo: string[] }>('../src/content/games/*.json', { eager: true, import: 'default' });
const ids = Object.keys(games).map((x) => x.split('/').at(-2)!);
const bad: string[] = [];
let where = '';
const context = (): CanvasRenderingContext2D => {
  const state: Record<string, unknown> = {};
  const make = () => ({ addColorStop() {} });
  return new Proxy(state, {
    get(_, name: string) {
      if (name in state) return state[name];
      if (name === 'measureText') return () => ({ width: 10 });
      if (name.startsWith('create')) return make;
      return (...values: unknown[]) => {
        if (values.some((x) => typeof x === 'number' && !Number.isFinite(x))) bad.push(`${where} ${name}(${values.join()})`);
        if (name === 'fillText' && /undefined|NaN/.test(String(values[0]))) bad.push(`${where} 文字「${values[0]}」`);
      };
    },
    set: (_, name: string, value) => {
      if (typeof value === 'number' && Number.isNaN(value)) bad.push(`${where} ${name} = NaN`);
      if (value === undefined) bad.push(`${where} ${name} = undefined`);
      return Reflect.set(state, name, value);
    },
  }) as unknown as CanvasRenderingContext2D;
};
beforeAll(() => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: context }) });
});

const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'KeyZ', 'KeyF', 'KeyN', 'Digit1', 'Digit2', 'Digit5', 'Backspace'];
describe.each(ids)('%s', (id) => {
  it('有介紹和縮圖', () => {
    expect(thumbs[id], '縮圖').toBeTruthy();
    expect(infos[`../src/content/games/${id}.json`]?.howTo.length).toBeGreaterThan(0);
  });
  it.each(['電腦', '手機直式'])('%s亂按也不會壞', async (screen) => {
    const { default: create, tall: hasTall } = await games[`../src/games/${id}/index.ts`]!();
    const tall = screen !== '電腦';
    if (tall && !hasTall) return;
    const [w, h] = tall ? [480, 720] : [640, 480];
    const random = seeded(7);
    vi.spyOn(Math, 'random').mockImplementation(random);
    bad.length = 0;
    where = id;
    const held = new Set<string>();
    let over = false;
    const kit: Kit = {
      tall,
      w,
      h,
      ctx: context(),
      sprite: async (svg) => {
        expect(svg).not.toMatch(/NaN|undefined/);
        return (...values) => void (values.some((x) => x !== undefined && !Number.isFinite(x)) && bad.push(`${id} sprite(${values.join()})`));
      },
      sound() {},
      held,
      best: () => 0,
      hud(score, status) {
        if (!Number.isFinite(score) || /undefined|NaN/.test(status)) bad.push(`${id} hud ${score} ${status}`);
      },
      end(score, title, message) {
        if (!Number.isFinite(score) || !title || /undefined|NaN/.test(title + message)) bad.push(`${id} end ${score} ${title} ${message}`);
        over = true;
      },
    };
    const game = await create(kit);
    game.start();
    game.draw();
    let [x, y, pressed] = [320, 240, false];
    for (let frame = 0; frame < 3600; frame++) {
      if (over) {
        over = pressed = false;
        held.clear();
        game.start();
      }
      const roll = random();
      const at = () => ({ x, y, touch: false });
      if (roll < 0.12 && !pressed) {
        [x, y] = [random() * w, random() * h];
        game.move?.(at());
        pressed = true;
        game.down?.(at());
        game.fingers?.([at(), { x: random() * w, y: random() * h, touch: true }]);
      } else if (roll < 0.35) {
        [x, y] = [x + (random() - 0.5) * 160, y + (random() - 0.5) * 160];
        game.move?.(at());
      } else if (roll < 0.5 && pressed) {
        pressed = false;
        game.up?.(at());
        game.fingers?.([]);
      } else if (roll < 0.53) {
        const code = keys[Math.floor(random() * keys.length)]!;
        held.has(code) ? held.delete(code) : held.add(code);
        if (!over) game.key?.(code);
      } else if (roll < 0.535 && !pressed) game.alt?.(at());
      if (over) continue;
      game.update(1 / 30);
      if (frame % 6 === 0) game.draw();
    }
    expect([...new Set(bad)].slice(0, 5)).toEqual([]);
  });
});

describe('手機直拿的版面', () => {
  const pieces = (x: Layout): (readonly number[])[] => (typeof x[0] === 'number' ? [x as readonly number[]] : (x as readonly Layout[]).flatMap(pieces));
  it.each(Object.entries(phone))('%s 每一塊都在畫面裡，也排得進螢幕', (id, layout) => {
    expect(ids).toContain(id);
    for (const [x, y, w, h] of pieces(layout)) {
      expect(Math.min(x!, y!)).toBeGreaterThanOrEqual(0);
      expect(x! + w!).toBeLessThanOrEqual(640);
      expect(y! + h!).toBeLessThanOrEqual(480);
    }
    const parts = arrange(layout, 390, 616);
    for (const { piece, x, y, scale } of parts) {
      expect(Math.min(x, y)).toBeGreaterThan(-0.01);
      expect(x + piece[2] * scale).toBeLessThan(390.01);
      expect(y + piece[3] * scale).toBeLessThan(616.01);
      /* 點在那一塊的正中間，要對回遊戲裡同一個地方 */
      const at = locate(parts, x + (piece[2] * scale) / 2, y + (piece[3] * scale) / 2);
      expect(at.x).toBeCloseTo(piece[0] + piece[2] / 2);
      expect(at.y).toBeCloseTo(piece[1] + piece[3] / 2);
    }
  });
});
