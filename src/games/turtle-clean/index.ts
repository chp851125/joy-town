import { O } from '../../art/draw';
import { careLook } from '../../game-kit/care';
import { tray } from '../../game-kit/tray';
import { plan, rules } from './logic';

export const tall = true;
const colors = [['#8fd8b0', '#d99a5a', '#f0be82'], ['#8fd07a', '#8a7a4a', '#b5a468'], ['#a9b8a0', '#7a5f5a', '#a5827a']];
export default tray(rules, careLook(plan, {
  bg: '#8fdcec',
  panel: '#6cc8de',
  icons: [
    (p) => (p.line([0, 0, 18, 10], O, 8), p.line([0, 0, 10, 18], O, 8), p.line([0, 0, 18, 10], '#d9dfee', 4), p.line([0, 0, 10, 18], '#d9dfee', 4)),
    (p) => (p.line([4, 4, 20, 20], O, 10), p.line([4, 4, 20, 20], '#ffa95c', 5), p.at(-3, -3, () => (p.box(-14, -4, 28, 10, 3, '#ffa95c', 2.5), p.box(-13, -12, 26, 8, 2, '#fff6e6', 2.5)), 1, 0.78)),
    (p) => (p.line([4, 4, 20, 20], O, 10), p.line([4, 4, 20, 20], '#ff7f96', 5), p.poly([-16, -10, -10, -16, 6, -2, -2, 6], '#e6e9f5', 2.5)),
    (p) => (p.poly([-4, 2, 4, -4, 20, 14, 14, 20], '#ffd23f', 2.5), p.ball(-10, -8, 5, '#fff', 2), p.ball(-3, -14, 3, '#fff', 1.5), p.ball(-15, 0, 3, '#fff', 1.5)),
    (p) => (p.box(-14, -12, 28, 24, 7, '#ffb0c4', 2.5), p.line([-8, -4, 6, -6], '#fff', 3), p.line([-6, 4, 8, 3], '#fff', 3)),
  ],
  scene(p, s, clock) {
    const [skin, dark, light] = colors[s.client]!;
    for (let i = 0; i < 5; i++) p.line([20 + i * 100, 40 + (i % 3) * 170, 45 + i * 100, 34 + (i % 3) * 170, 70 + i * 100, 40 + (i % 3) * 170], '#ffffff90', 4);
    const swim = Math.sin(clock * 2) * 0.1;
    for (const m of [-1, 1]) {
      p.at(240 + m * 150, 130, () => p.oval(m * 30, 0, 62, 26, skin!, 5), 1, m * (-0.5 + swim));
      p.at(240 + m * 130, 370, () => p.oval(m * 20, 0, 40, 20, skin!, 5), 1, m * (0.6 - swim));
    }
    p.oval(240, 62, 46, 48, skin!, 5);
    p.face(240, 54, 1.4, s.rest > 0 ? 'smile' : 'flat');
    if (s.client === 2) p.line([222, 38, 234, 40], '#fff', 5), p.line([246, 40, 258, 38], '#fff', 5);
    p.oval(240, 246, 190, 172, dark!, 5);
    p.oval(240, 246, 172, 154, light!, 0);
    /* 龜殼花紋 */
    const hex = (x: number, y: number, r: number) => p.poly(Array.from({ length: 6 }, (_, i) => [x + Math.cos((i * Math.PI) / 3) * r, y + Math.sin((i * Math.PI) / 3) * r * 0.9]).flat(), dark! + '70', 4);
    hex(240, 246, 52);
    for (let i = 0; i < 6; i++) hex(240 + Math.cos(i * 1.047 + 0.52) * 100, 246 + Math.sin(i * 1.047 + 0.52) * 90, 44);
  },
  thing(p, s, step, i) {
    const { tool } = s.steps[step]!;
    if (tool === 0) {
      p.at(0, 0, () => {
        for (let k = -2; k <= 2; k++) p.line([k * 15, -36, k * 15 + 6, 0, k * 15, 36], '#3f7fb5', 4), p.line([-38, k * 15, 0, k * 15 + 6, 38, k * 15], '#5aa9f0', 4);
      }, 1, i.a);
      return;
    }
    const k = i.r / 18;
    p.at(0, 0, () => {
      p.ball(0, 0, 21, '#e8dcc6', 3);
      for (let n = 0; n < 7; n++) p.line([Math.cos(n * 0.9) * 11, Math.sin(n * 0.9) * 11, Math.cos(n * 0.9) * 19, Math.sin(n * 0.9) * 19], '#b5a488', 2.5);
      p.oval(0, 0, 9, 7, '#6d5147', 2.5);
      p.line([-4, 0, 4, 0], '#ffd6b0', 3);
    }, k * (1 + Math.sin(i.done * 40) * 0.05), i.a + i.done * 0.5);
  },
  end: () => ['海灘收工', '三隻都游回去了。龜爺爺說下次預約是八十年後。'],
}));
