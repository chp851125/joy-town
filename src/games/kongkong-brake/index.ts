import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `第 ${Math.min(s.round + 1, rules.ROUNDS)}／${rules.ROUNDS} 次，${rules.roads[s.road]!.name}`,
  end: (s) => ['考完了', `六次一共 ${s.score} 分，完美 ${s.perfect} 次。${s.score > 420 ? '教練終於張開眼睛。' : '教練說他用走的回去。'}`],
  draw(p, s, art, clock) {
    const road = rules.roads[s.road]!;
    p.bg('#ffd9b8');
    p.ball(110, 96, 44, '#ffb35c', 0);
    p.poly([0, 330, 120, 210, 250, 320, 380, 230, 470, 330], '#f2b48f', 0);
    /* 懸崖和海 */
    p.box(-10, 420, 660, 70, 0, '#6fc9f5', 0);
    for (let i = 0; i < 6; i++) p.line([560 + (i % 2) * 36, 432 + i * 9, 580 + (i % 2) * 36, 432 + i * 9], '#fff', 3);
    p.poly([-10, 330, 570, 330, 552, 380, 566, 430, 545, 490, -10, 490], '#b98a5f', 4);
    p.box(-10, 316, 582, 26, 0, road.color, 4);
    if (s.road === 1) for (let i = 0; i < 5; i++) p.oval(60 + i * 105, 329, 32, 5, '#9fc4e8', 0);
    if (s.road === 2) for (let i = 0; i < 7; i++) p.line([40 + i * 78, 334, 62 + i * 78, 324], '#fff', 4);
    p.box(rules.LINE - 3, 316, 8, 26, 0, '#fff', 0);
    p.line([rules.LINE, 312, rules.LINE, 226], O, 5);
    p.poly([rules.LINE, 226, rules.LINE - 46, 240, rules.LINE, 256], '#ff5d73', 3.5);
    if (s.braking) p.line([Math.max(-20, s.x - 150), 318, s.x - 20, 318], '#5b3a4870', 5);
    /* 車頭在 x，掉下去時往前翻 */
    const f = s.fall;
    const [x, y] = [s.x + f * 90, 314 + f * f * 330];
    const lean = f ? Math.min(1.7, f * 1.6) : s.braking && s.v ? 0.07 : 0;
    p.at(x - 52, y, () => {
      const wheel = s.x / 17;
      p.line([-32, -18, 4, -50, 34, -18], '#ff7f96', 9);
      p.line([-32, -18, 34, -18], '#ff7f96', 7);
      p.line([34, -18, 28, -62], O, 6);
      art.me(-6, -4, 0.98, { a: [30, -4], b: [36, 2], c: [Math.cos(wheel) * 9 - 2, 44 + Math.sin(wheel) * 6], d: [Math.cos(wheel + Math.PI) * 9 + 6, 44 + Math.sin(wheel + Math.PI) * 6], r: 0.06, ...(f ? { a: [-36, -36], b: [38, -36], dizzy: true } : {}) });
      for (const d of [-32, 34]) {
        p.ball(d, -18, 18, '#fff', 5);
        p.line([d - Math.cos(wheel) * 13, -18 - Math.sin(wheel) * 13, d + Math.cos(wheel) * 13, -18 + Math.sin(wheel) * 13], O, 2.5);
      }
    }, 1, lean);
    if (s.braking && s.v) for (let i = 0; i < 4; i++) p.ball(s.x - 104 - i * 15, 310 - ((clock * 90 + i * 9) % 24), 8 - i, '#ffffffb0', 0);
    p.box(200, 24, 240, 54, 16, '#fff', 4);
    p.text(road.name, 320, 52, 27);
    p.label('按一下煞車，停在白線前面', 260, 452, 23);
  },
});
