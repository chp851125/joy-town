import { O } from '../../art/draw';
import { careLook } from '../../game-kit/care';
import { tray } from '../../game-kit/tray';
import { plan, rules } from './logic';

export const tall = true;
const skins = [['#ffc2d2', '#ff9fb8'], ['#ffe0e6', '#ffb0c0'], ['#8f7f92', '#b59db0']];
export default tray(rules, careLook(plan, {
  bg: '#d9f0c9',
  panel: '#bfe3a9',
  icons: [
    (p) => (p.line([0, 0, 18, 10], O, 8), p.line([0, 0, 10, 18], O, 8), p.line([0, 0, 18, 10], '#d9dfee', 4), p.line([0, 0, 10, 18], '#d9dfee', 4)),
    (p) => (p.line([4, 4, 14, 12, 12, 22], O, 11), p.line([4, 4, 14, 12, 12, 22], '#6cc46a', 6), p.ball(-8, -8, 5, '#7bd3ee', 2), p.ball(-1, -13, 3, '#7bd3ee', 1.5), p.ball(-14, 0, 3, '#7bd3ee', 1.5)),
    (p) => (p.box(-15, -10, 30, 21, 9, '#ff9fd0', 2.5), p.ball(-10, -13, 6, '#fff', 2), p.ball(2, -15, 4, '#fff', 2), p.line([-6, 1, 6, 1], '#fff', 3)),
    (p) => (p.box(-14, -12, 28, 24, 5, '#fff', 2.5), p.box(-14, -4, 28, 7, 0, '#6fc9f5', 2)),
    (p) => (p.ball(0, 0, 14, '#fff6e6', 2.5), p.ball(3, -3, 5, '#ff8fab', 2.5)),
  ],
  scene(p, s, clock) {
    const [skin, dark] = skins[s.client]!;
    p.oval(240, 430, 220, 46, '#b98a62', 0);
    p.oval(240, 424, 190, 34, '#a27450', 0);
    for (const x of [150, 330]) p.box(x - 26, 380, 52, 56, 18, skin!, 5), p.box(x - 26, 418, 52, 18, 9, dark!, 3);
    for (const m of [-1, 1]) p.poly([240 + m * 50, 104, 240 + m * 118, 62, 240 + m * 108, 158], dark!, 5);
    p.oval(240, 276, 172, 146, skin!, 5);
    p.oval(240, 176, 112, 96, skin!, 5);
    p.oval(240, 250, 108, 60, skin!, 0);
    if (s.client === 1) p.oval(150, 320, 40, 32, '#c99a8f', 0), p.oval(340, 260, 34, 40, '#c99a8f', 0), p.oval(290, 130, 28, 22, '#c99a8f', 0);
    p.oval(240, 340, 80, 56, '#ffffff50', 0);
    const happy = s.rest > 0 || Math.sin(clock * 0.8) > 0.9;
    for (const x of [196, 284]) happy ? p.arc(x, 172, 10, Math.PI, 0, O, 4) : p.ball(x, 168, 8, O, 0);
    p.oval(172, 200, 14, 9, '#ff8fa8', 0);
    p.oval(308, 200, 14, 9, '#ff8fa8', 0);
    p.oval(240, 206, 36, 26, dark!, 4);
    for (const x of [228, 252]) p.oval(x, 206, 5, 9, O, 0);
  },
  thing(p, _s, step, i) {
    if (step === 0) {
      for (let n = 0; n < 9; n++) p.line([0, 0, Math.cos(n * 0.7 + i.a) * 18, Math.sin(n * 0.7 + i.a) * 18], O, 5), p.line([0, 0, Math.cos(n * 0.7 + i.a) * 16, Math.sin(n * 0.7 + i.a) * 16], '#c9a24a', 3);
      p.ball(0, 0, 10, '#c9a24a', 2.5);
      return;
    }
    const r = 14 + Math.min(1, i.done) * 18;
    if (i.done < 1) p.arc(0, 0, 30, 0, Math.PI * 2, '#ffffff', 3);
    if (i.done > 0) for (let n = 0; n < 6; n++) p.ball(Math.cos(n) * r * 0.6, Math.sin(n) * r * 0.5, r * 0.5, '#ffffffd0', 0);
  },
  top(p, s) {
    if (s.rest <= 0) return;
    p.poly([240, 88, 200, 62, 200, 112], '#ff6f86', 4);
    p.poly([240, 88, 280, 62, 280, 112], '#ff6f86', 4);
    p.ball(240, 88, 11, '#ffd23f', 4);
  },
  end: () => ['洗澎澎結束', '三隻都香噴噴。十分鐘後牠們又在泥巴裡，這是命運。'],
}));
