import { O } from '../../art/draw';
import { careLook } from '../../game-kit/care';
import { tray } from '../../game-kit/tray';
import { plan, rules } from './logic';

export const tall = true;
const hide = ['#fffdf8', '#e0a468', '#a9785a'];
export default tray(rules, careLook(plan, {
  bg: '#f3e2b8',
  panel: '#e6cf98',
  icons: [
    (p) => (p.poly([-4, 2, 4, -4, 20, 14, 14, 20], '#ffd23f', 2.5), p.ball(-10, -8, 5, '#7bd3ee', 2), p.ball(-3, -14, 3, '#7bd3ee', 1.5), p.ball(-15, 0, 3, '#7bd3ee', 1.5)),
    (p) => (p.line([0, 0, 18, 10], O, 8), p.line([0, 0, 10, 18], O, 8), p.line([0, 0, 18, 10], '#d9dfee', 4), p.line([0, 0, 10, 18], '#d9dfee', 4)),
    (p) => (p.line([4, 4, 20, 20], O, 11), p.line([4, 4, 20, 20], '#d98a5a', 6), p.poly([-14, 0, 0, -14, 8, -2, -2, 8], '#e6e9f5', 2.5)),
    (p) => (p.line([6, 6, 20, 20], O, 11), p.line([6, 6, 20, 20], '#7ddc9a', 6), p.ball(-2, -2, 13, '#b9c2d6', 2.5), p.ball(-2, -2, 4, '#5b3a48', 0)),
    (p) => (p.line([0, 0, 18, 18], O, 9), p.line([0, 0, 18, 18], '#d98a5a', 5), p.at(-3, -3, () => p.box(-14, -8, 28, 15, 4, '#8a8fa8', 2.5), 1, -0.78)),
    (p) => (p.line([2, 2, 20, 20], O, 9), p.line([2, 2, 20, 20], '#fff', 4), p.oval(-4, -4, 11, 8, '#ffe08a', 2.5, 0.78)),
  ],
  scene(p, s) {
    const color = hide[s.client]!;
    /* 腳踝從下面伸上來 */
    p.box(110, 330, 260, 200, 60, color, 5);
    if (!s.client) p.oval(180, 440, 46, 30, O, 0);
    if (s.client === 2) {
      p.oval(240, 232, 176, 186, '#8a6a52', 5);
      p.oval(240, 226, 160, 172, '#f7e6c8', 4);
      p.poly([240, 150, 300, 350, 240, 390, 180, 350], '#eab9a4', 4);
      p.line([240, 200, 240, 372], '#c98f7a', 4);
      if (s.step >= 4) {
        const shoe: number[] = [];
        for (let i = 0; i <= 20; i++) shoe.push(240 + Math.cos(2.5 + (i / 20) * 4.42) * 140, 236 + Math.sin(2.5 + (i / 20) * 4.42) * 142);
        p.line(shoe, O, 46);
        p.line(shoe, '#aab4cc', 38);
      }
      return;
    }
    for (const [x, m] of [[158, 1], [322, -1]] as const) {
      p.oval(x, 240, 98, 170, '#6d5147', 5);
      p.oval(x, 236, 84, 158, '#f7e6c8', 4);
      p.oval(x + 8 * m, 330, 52, 46, '#eab9a4', 0);
      p.line([x + 50 * m, 130, x + 56 * m, 210, x + 44 * m, 280], '#e3cba4', 4);
    }
  },
  thing(p, _s, step, i) {
    if (step === 1) p.at(0, 0, () => (p.poly([-14, 4, -8, -12, 8, -13, 16, 0, 7, 13, -8, 12], '#8a8fa8', 3), p.line([-4, -5, 4, -6], '#c3c9da', 3)), 1, i.a);
    else {
      p.ball(0, 0, 12, '#5b3a48', 0);
      const h = 34 * (1 - Math.min(1, i.done));
      p.line([0, 0, -h * 0.4, -h], O, 9);
      p.line([0, 0, -h * 0.4, -h], '#e6e9f5', 5);
      p.oval(-h * 0.4, -h, 10, 6, '#e6e9f5', 2.5);
    }
  },
  end: () => ['今天修完了', '三隻腳都整理好了。牛沒說什麼，但是走路有節奏。'],
}));
