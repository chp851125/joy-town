import { careLook } from '../../game-kit/care';
import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { plan, rules, teeth } from './logic';

export const tall = true;
const skins = [['#a99ad6', '#8f7fc4'], ['#8fd07a', '#6fb85c'], ['#ffb0c4', '#f08fab']];
const food = ['#7ccf6a', '#ff8f6b', '#ffd23f'];
export default tray(rules, careLook(plan, {
  bg: '#cdeef5',
  panel: '#b5e0ec',
  icons: [
    (p) => (p.line([2, 4, 16, 18], O, 12), p.line([2, 4, 16, 18], '#8fc7ff', 7), p.line([2, 4, -8, -6, -4, -12], O, 6), p.line([2, 4, -8, -6, -4, -12], '#e6e9f5', 3)),
    (p) => (p.line([0, 0, 18, 10], O, 8), p.line([0, 0, 10, 18], O, 8), p.line([0, 0, 18, 10], '#d9dfee', 4), p.line([0, 0, 10, 18], '#d9dfee', 4)),
    (p) => (p.line([2, 2, 20, 20], O, 10), p.line([2, 2, 20, 20], '#ff8fab', 5), p.at(-4, -4, () => (p.box(-13, -6, 26, 9, 3, '#fff', 2.5), p.box(-13, -12, 26, 7, 2, '#8fc7ff', 2.5)), 1, 0.78)),
    (p) => (p.poly([-4, 2, 4, -4, 20, 14, 14, 20], '#ffd23f', 2.5), p.ball(-10, -8, 5, '#7bd3ee', 2), p.ball(-3, -14, 3, '#7bd3ee', 1.5), p.ball(-15, 0, 3, '#7bd3ee', 1.5)),
    (p) => (p.line([0, 0, 18, 18], O, 9), p.line([0, 0, 18, 18], '#c9a0f5', 5), p.ball(-3, -3, 7, '#fff', 2.5)),
  ],
  scene(p, s, clock) {
    const [skin, dark] = skins[s.client]!;
    p.oval(240, 248, 236, 232, skin!, 5);
    for (const x of [160, 320]) p.oval(x, 34, 15, 9, dark!, 0);
    p.box(44, 66, 392, 350, 90, '#c9506a', 5);
    p.box(58, 200, 364, 90, 44, '#8f3350', 0);
    p.oval(240, 268 + Math.sin(clock * 2) * 3, 110, 44, '#ff8fa3', 4);
    p.line([240, 246, 240, 292], '#e0708a', 4);
    /* 牙齦 */
    p.box(64, 80, 352, 40, 20, '#ff9fb0', 0);
    p.box(64, 364, 352, 40, 20, '#ff9fb0', 0);
    teeth.forEach((t, i) => {
      if (s.client !== 1) return p.box(t.x, t.y, t.w, t.h, 16, '#fffdf8', 3.5);
      const [top, tip] = i < 5 ? [t.y, t.y + t.h] : [t.y + t.h, t.y];
      const m = i < 5 ? 1 : -1;
      p.poly([t.x, top, t.x + t.w, top, t.x + t.w, tip - 34 * m, t.x + t.w / 2, tip, t.x, tip - 34 * m], '#fffdf8', 3.5);
    });
  },
  thing(p, s, step, i) {
    const x = s.steps[step]!;
    if (x.tool === 0) {
      const k = 1 - i.done * 0.5;
      p.poly([-18 * k, 0, -12 * k, -9 * k, 2, -11 * k, 16 * k, -5 * k, 18 * k, 6 * k, 6, 11 * k, -11 * k, 9 * k], '#b98a4a', 3);
      p.ball(-4, -1, 2.5, '#8f6530', 0);
      p.ball(6, 2, 2, '#8f6530', 0);
    } else if (x.tool === 1) {
      p.box(-6, -17, 12, 34, 6, food[i.look]!, 3);
      p.line([0, -10, 0, 8], '#ffffff90', 2.5);
    } else {
      p.ball(0, 0, 16, '#5b3a48', 0);
      p.ball(0, 0, 16 * i.done, '#fffdf8', 0);
    }
  },
  end: () => ['牙醫下班', '三張嘴巴都亮晶晶。收據開給河馬，牠說要算食物的錢。'],
}));
