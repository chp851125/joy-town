import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { careLook } from '../../game-kit/care';
import { tray } from '../../game-kit/tray';
import { plan, rules } from './logic';

export const tall = true;
/** 外型要蓋得住 logic 裡的 shapes */
const pan = (p: Pen, metal: string) => (p.line([300, 170, 430, 40], O, 70), p.line([300, 170, 430, 40], metal, 60), p.ball(200, 270, 158, metal, 5));
const car = (p: Pen, metal: string) => (p.box(122, 102, 226, 130, 40, metal, 5), p.box(42, 192, 396, 146, 40, metal, 5), p.box(127, 180, 216, 40, 0, metal, 0));
const pot = (p: Pen, metal: string) => (p.line([90, 220, 40, 200, 34, 270, 60, 320, 100, 320], O, 24), p.line([90, 220, 40, 200, 34, 270, 60, 320, 100, 320], metal, 14), p.line([340, 304, 436, 188], O, 70), p.line([340, 304, 436, 188], metal, 60), p.oval(230, 270, 148, 138, metal, 5));
const things = [pan, car, pot];
export default tray(rules, careLook(plan, {
  bg: '#f0d3ae',
  panel: '#e0b98a',
  icons: [
    (p) => (p.line([-14, -14, 4, 4], O, 8), p.line([-14, -14, 4, 4], '#e6e9f5', 4), p.line([6, 6, 18, 18], O, 14), p.line([6, 6, 18, 18], '#ffd23f', 9)),
    (p) => (p.poly([-10, -2, -2, -10, 14, 2, 20, 18, 12, 20, 4, 12], '#8a8fa8', 2.5), p.ball(-14, -12, 2.5, '#fff6e6', 0), p.ball(-18, -6, 2, '#fff6e6', 0), p.ball(-8, -17, 2, '#fff6e6', 0)),
    (p) => (p.line([0, 0, 18, 18], O, 9), p.line([0, 0, 18, 18], '#d98a5a', 5), p.at(-3, -3, () => p.box(-14, -8, 28, 15, 4, '#8a8fa8', 2.5), 1, -0.78)),
    (p) => (p.line([4, 4, 20, 20], O, 10), p.line([4, 4, 20, 20], '#d98a5a', 5), p.at(-4, -4, () => (p.box(-12, -2, 24, 9, 2, '#8a8fa8', 2.5), p.box(-11, -14, 22, 12, 3, '#ff7f96', 2.5)), 1, -0.78)),
  ],
  scene(p, s) {
    for (let i = 0; i < 6; i++) p.line([0, 40 + i * 84, 480, 40 + i * 84], '#e0b98a', 5);
    p.oval(240, 440, 210, 24, '#d3a878', 0);
    things[s.client]!(p, '#c9d0de');
    if (s.client === 1) for (const x of [130, 350]) p.ball(x, 350, 46, '#4a4358', 5), p.ball(x, 350, 20, '#e6e9f5', 4);
    if (s.client === 2) p.oval(230, 134, 60, 18, '#c9d0de', 5), p.ball(230, 108, 14, '#ffd23f', 4);
  },
  thing(p, s, step, i) {
    if (s.steps[step]!.kind === 'tap') {
      if (i.done >= 1) return;
      const r = 26 * (1 - i.done * 0.6);
      p.oval(0, 0, r, r * 0.8, '#8a93a8', 0);
      p.arc(0, 2, r * 0.8, 0.3, 2.8, '#eef1f8', 4);
      return;
    }
    p.at(0, 0, () => {
      p.ball(0, 0, 16, i.look ? '#a8623a' : '#ffd23f', 3);
      p.line([-9, 0, 9, 0], O, 4);
      p.line([0, -9, 0, 9], O, 4);
    }, i.look ? 1 + i.done * 0.35 : 1.35 - i.done * 0.35, i.a);
  },
  top(p, s) {
    if (s.client === 1) {
      p.box(150, 126, 76, 58, 12, '#dff6ff', 4);
      p.box(244, 126, 76, 58, 12, '#dff6ff', 4);
      p.ball(420, 250, 13, '#ffe08a', 4);
    }
    /* 鎖好的新螺絲 */
    if (s.step >= 4) for (const i of s.steps[4]!.items) if (i.done >= 1) p.at(i.x, i.y, () => (p.ball(0, 0, 14, '#ffd23f', 3), p.line([-7, 0, 7, 0], O, 3.5), p.line([0, -7, 0, 7], O, 3.5)), 1, i.a);
  },
  end: () => ['工作室打烊', '三件老東西都重新上班了。平底鍋問：蛋呢？'],
}));
