import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const { C, X, Y, COLS, ROWS } = rules;
/** 裡面那層：圖案是深的，底是白的 */
const shade = (soap: number, x: number, y: number) => (rules.hidden(soap, x, y) ? ['#ff6f86', '#3fa9d8', '#8a5fc9', '#ffc23f'][soap]! : '#fffaf0');
interface Cube { x: number; y: number; vx: number; vy: number; a: number; va: number; color: string; floor: number }
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let cubes: Cube[] = [];
  let knife = { x: 560, y: 110 };
  let held = false;
  let clear = 0;
  let quiet = 0;
  const hud = () => kit.hud(s.score, `${rules.soaps[s.soap]!.name}香皂　剩 ${rules.left(s)} 塊`);
  const cut = (x: number, y: number) => {
    if (clear) return;
    const i = rules.cut(s, { x, y });
    if (i < 0) return;
    const inner = !s.cells[i];
    if (!inner && !s.cells.includes(2)) {
      fx.say(320, 110, '裡面藏了一張圖！');
      kit.sound('good');
    }
    const [cx, cy] = [i % COLS, Math.floor(i / COLS)];
    cubes.push({ x: X + (cx + 0.5) * C, y: Y + (cy + 0.5) * C, vx: (cx - 5.5) * 26 + Math.sin(i * 9) * 60, vy: -130 - ((i * 37) % 90), a: 0, va: Math.sin(i * 5) * 7, color: inner ? shade(s.soap, cx, cy) : rules.soaps[s.soap]!.colors[rules.tint(s.soap, cx, cy)]!, floor: 408 + ((i * 17) % 50) });
    if (cubes.length > 150) cubes.shift();
    if (quiet <= 0) {
      kit.sound('tap');
      quiet = 0.05;
    }
    if (!rules.left(s)) {
      clear = 1.8;
      kit.sound('great');
      fx.say(320, 210, '切得好整齊');
    }
    hud();
  };
  const go = (to: { x: number; y: number }) => {
    const n = Math.ceil(Math.hypot(to.x - knife.x, to.y - knife.y) / 10) || 1;
    if (held) for (let i = 1; i <= n; i++) cut(knife.x + ((to.x - knife.x) * i) / n, knife.y + ((to.y - knife.y) * i) / n);
    knife = { x: to.x, y: to.y };
  };
  return {
    start() {
      s = rules.create();
      cubes = [];
      clear = 0;
      held = false;
      fx.clear();
      hud();
    },
    update(dt) {
      quiet -= dt;
      fx.update(dt);
      for (const c of cubes) {
        if (c.y >= c.floor) continue;
        c.vy += 780 * dt;
        c.x = Math.max(24, Math.min(616, c.x + c.vx * dt));
        c.y = Math.min(c.floor, c.y + c.vy * dt);
        c.a += c.va * dt;
        if (c.y >= c.floor && c.vy > 160) {
          c.vy *= -0.3;
          c.vx *= 0.5;
          c.y -= 0.5;
        }
      }
      if (!clear || (clear -= dt) > 0) return;
      clear = 0;
      if (!rules.next(s)) return kit.end(s.score, '香皂切完了', '現在有五百多塊迷你香皂，每塊剛好洗一根手指。');
      hud();
    },
    draw() {
      const soap = rules.soaps[s.soap]!;
      p.bg('#fdeedd');
      p.box(-10, 372, 660, 130, 0, '#e8c08a', 5);
      p.box(X - 40, Y + ROWS * C, COLS * C + 80, 26, 10, '#c98b4c', 5);
      s.cells.forEach((on, i) => {
        if (!on) return;
        const above = (n: number) => (s.cells[n] ?? 0) >= on;
        const [cx, cy] = [i % COLS, Math.floor(i / COLS)];
        const [x, y] = [X + cx * C, Y + cy * C];
        p.box(x, y, C + 0.5, C + 0.5, 0, on === 1 ? shade(s.soap, cx, cy) : soap.colors[rules.tint(s.soap, cx, cy)]!, 0);
        p.box(x, y, C, C, 2, '', 1);
        if (!cy || !above(i - COLS)) {
          p.line([x + 2, y, x + C - 2, y], O, 4);
          p.line([x + 6, y + 7, x + C - 8, y + 7], '#ffffffb0', 3);
        }
        for (const d of [-1, 1]) if (cx + d < 0 || cx + d >= COLS || !above(i + d)) p.line([x + (d > 0 ? C : 0), y, x + (d > 0 ? C : 0), y + C], O, 4);
      });
      for (const c of cubes) p.at(c.x, c.y, () => {
        p.box(-13, -13, 26, 26, 5, c.color, 3);
        p.line([-7, -7, 5, -7], '#ffffffb0', 3);
      }, 1, c.a);
      p.at(knife.x, knife.y, () => {
        p.poly([0, 4, -4, -8, 88, -30, 88, -4], '#e3edf5');
        p.line([8, -4, 80, -14], '#fff', 3);
        p.box(86, -34, 66, 28, 10, '#ff8fab', 4);
      });
      fx.draw();
    },
    down(at) {
      knife = { x: at.x, y: at.y };
      held = true;
      go(at);
    },
    move: go,
    up: () => void (held = false),
  };
};
export default create;
