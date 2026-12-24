import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { CW, CH, SHELF } = rules;
const colors = ['#ff7f96', '#6fc9f5', '#7ddc9a', '#ffd23f', '#c9a0f5'];
export default quick(rules, {
  status: (s) => `第 ${s.stage + 1}／${rules.stages.length} 關　剩 ${s.bags} 個沙包，還有 ${rules.left(s)} 罐`,
  end: (s) => [s.cleared >= rules.stages.length ? '全部清光！' : '沙包丟完了', `清了 ${s.cleared} 座罐子塔，拿到 ${s.score} 分。${s.cleared > 2 ? '老闆疊罐子疊到手痠。' : '最上面那罐說風有點大。'}`],
  draw(p, s, _art, clock, input) {
    p.bg('#ffcf8a');
    for (let i = 0; i < 10; i++) p.box(i * 64, 0, 64, SHELF, 0, i % 2 ? '#ffe0ad' : '#ffd39a', 0);
    for (let i = 0; i < 10; i++) {
      p.ctx.beginPath();
      p.ctx.roundRect(i * 64, -10, 64, 46, [0, 0, 28, 28]);
      p.ctx.fillStyle = i % 2 ? '#fff' : '#4aa8d8';
      p.ctx.fill();
      p.ctx.lineWidth = 4;
      p.ctx.strokeStyle = O;
      p.ctx.stroke();
    }
    p.box(-10, SHELF, 660, 22, 4, '#b57a42', 4);
    p.box(-10, SHELF + 22, 660, 160, 0, '#d98f5c', 4);
    for (const c of s.cans) {
      if (c.y > 520) continue;
      p.at(c.x, c.y, () => {
        p.box(-CW / 2, -CH / 2, CW, CH, 7, colors[(c.row + c.col) % 5]!, 3.5);
        p.box(-CW / 2 + 1.5, -CH / 2 + 11, CW - 3, 32, 0, '#fffdf8', 0);
        p.face(0, -4, 0.95, c.gone ? 'wow' : 'flat');
        p.oval(0, -CH / 2 + 2, CW / 2 - 1, 5, '#dfe6f0', 3);
      }, 1, c.a);
    }
    if (s.fly) {
      const { t, x, y } = s.fly;
      const at = { x: 320 + (x - 320) * t, y: 470 + (y - 470) * t - Math.sin(t * Math.PI) * 70 };
      p.at(at.x, at.y, () => { p.box(-20, -16, 40, 32, 12, '#ff6f61', 4); p.line([-12, 0, 12, 0], '#fff', 3); }, 1.5 - t * 0.6, clock * 8);
    } else if (s.bags > 0 && s.wait <= 0) {
      const w = rules.sway(s);
      const [x, y] = [input.x + w.x, input.y + w.y];
      p.arc(x, y, 26, 0, 7, O, 7);
      p.arc(x, y, 26, 0, 7, '#ff5d73', 3.5);
      p.line([x - 36, y, x - 14, y, x - 14, y], '#ff5d73', 4);
      p.line([x + 14, y, x + 36, y], '#ff5d73', 4);
      p.line([x, y - 36, x, y - 14], '#ff5d73', 4);
      p.line([x, y + 14, x, y + 36], '#ff5d73', 4);
    }
    for (let i = 0; i < s.bags; i++) p.at(50 + i * 54, 430, () => { p.box(-20, -16, 40, 32, 12, '#ff6f61', 4); p.line([-12, 0, 12, 0], '#fff', 3); });
    p.box(400, 412, 210, 30, 15, '#fff', 4);
    if (s.hold && s.power > 0.08) p.box(404, 416, 202 * s.power, 22, 11, s.power > 0.8 ? '#7ddc9a' : '#ffd23f', 0);
    p.label(s.hold ? '集滿再放開' : '按住集力', 505, 392, 18);
  },
});
