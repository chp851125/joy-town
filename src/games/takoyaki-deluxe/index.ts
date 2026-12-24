import { O } from '../../art/draw';
import { tako } from '../../art/props';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const { SIDE, GRACE } = rules;
/** 醬汁瓶、美乃滋、海苔、柴魚、煉乳 */
const bottle = (p: Pen, i: number) => {
  if (i === 0) { p.poly([-6, -13, 6, -13, 6, -7, 9, -2, 9, 14, -9, 14, -9, -2, -6, -7], '#9c4f34', 2.5); p.box(-6, 1, 12, 7, 1, '#ffe9c9', 0); }
  if (i === 1) { p.poly([-3, -15, 3, -15, 4, -8, 9, -2, 10, 14, -10, 14, -9, -2, -4, -8], '#fff3c4', 2.5); p.box(-8, 3, 16, 5, 1, '#ff7f96', 0); }
  if (i === 2) { p.oval(0, 0, 13, 9, '#6fbf73', 2.5); for (const [x, y] of [[-4, -1], [4, 3], [3, -4]] as const) p.ball(x, y, 2, '#3f8f55', 0); }
  if (i === 3) { p.poly([-13, 6, -6, -8, 0, -3, 5, -10, 13, -5, 9, 1, 12, 8, 3, 5, -2, 10, -6, 5], '#f3b98c', 2.5); p.line([-6, 1, 7, -3], '#c97f58', 2); }
  if (i === 4) { p.box(-10, -11, 20, 23, 4, '#8fd3ff', 2.5); p.box(-8, -4, 16, 9, 1, '#fff', 0); p.ball(0, 0.5, 3, '#ff7f96', 0); }
};
export default quick(rules, {
  art: { raw: tako(0, 0, 1, true) },
  half: 20,
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，賣出 ${s.served} 盒`,
  end: (s) => [s.hearts > 0 ? '收攤囉' : '客人都走光了', `賣出 ${s.served} 盒，賺到 ${s.score} 元。${s.served > 7 ? '柴魚片還在跳舞。' : '醬汁瓶還有一大半。'}`],
  draw(p, s, art, clock) {
    p.bg('#4b4a8f');
    p.box(-10, 40, 660, 9, 4, '#e0a468');
    s.orders.forEach((o, i) => {
      if (!o) return;
      const x = 16 + i * 207;
      const left = Math.max(0, o.left / o.max);
      const jig = left < 0.25 ? Math.sin(clock * 40) * 2 : 0;
      const ok = rules.fits(s, o);
      p.box(x + jig, 46, 194, 104, 10, ok ? '#fff1a8' : '#fffdf8', ok ? 5 : 3);
      p.box(x + 84 + jig, 36, 26, 20, 5, '#ffd23f');
      p.ball(x + 32, 82, 14, '#f0ad58');
      p.text(`× ${o.count}`, x + 54, 83, 23, O, 'left');
      if (ok) p.text('可以交了', x + 180, 83, 15, '#c2410c', 'right');
      o.need.forEach((q, n) => p.at(x + 32 + n * 38, 115, () => bottle(p, q), 0.9));
      p.box(x + 14, 135, 166, 8, 4, '#e4dce0', 0);
      if (left > 0.03) p.box(x + 14, 135, 166 * left, 8, 4, left < 0.3 ? '#ff5d73' : '#6cc46a', 0);
    });
    for (let i = 0; i < 10; i++) {
      p.ctx.beginPath();
      p.ctx.roundRect(i * 64, -10, 64, 42, [0, 0, 28, 28]);
      p.ctx.fillStyle = i % 2 ? '#fff' : '#ff6f61';
      p.ctx.fill();
      p.ctx.lineWidth = 3;
      p.ctx.strokeStyle = O;
      p.ctx.stroke();
    }
    p.box(-5, 166, 650, 330, 0, '#ff8a7a', 0);
    p.box(-10, 157, 660, 14, 6, '#e0a468');
    p.box(16, 177, 320, 292, 24, '#75606c');
    s.holes.forEach((h, i) => {
      const { x, y } = rules.holeAt(i);
      p.ball(x, y, 39, '#554450', 0);
      if (h.stage === 'empty') return;
      const ready = rules.isReady(h);
      const top = y - (ready ? Math.abs(Math.sin(clock * 6)) * 4 : 0);
      if (h.stage === 'second' && ready) art.raw(x, top, 2.3);
      else p.ball(x, top, 34, h.stage === 'burnt' ? '#4d3b42' : h.stage === 'batter' || h.t < 0.5 ? '#fff0bd' : '#f3c67a', 5);
      if (h.stage === 'burnt') p.face(x, y, 1.6, 'sad');
      if (h.stage === 'first') {
        if (h.t >= 0.5) p.oval(x, top, 25, 22, '#fff0bd', 0);
        p.ball(x, top, 11, '#ff8fa3');
      }
      if (h.stage === 'second' && !ready) p.arc(x, top, 24, 3.6, 5.8, '#ffffff90', 6);
      if (h.stage !== 'first' && h.stage !== 'second') return;
      const amount = ready ? (h.t - SIDE) / GRACE : h.t / SIDE;
      p.arc(x, y, 42, -Math.PI / 2, -Math.PI / 2 + Math.min(1, amount) * Math.PI * 2, ready ? '#ff5d73' : '#ffd23f', 7);
      if (ready && h.stage === 'first') {
        p.arc(x, top, 20, Math.PI * 0.9, Math.PI * 2.05, O, 13);
        p.arc(x, top, 20, Math.PI * 0.9, Math.PI * 2.05, '#fff', 6);
        p.poly([x + 8, top + 4, x + 32, top + 4, x + 20, top + 20], '#fff');
      }
    });
    /* 紙盒：直接看得到加了什麼 */
    p.poly([352, 190, 624, 190, 612, 274, 364, 274], '#fff3dc');
    p.poly([352, 190, 624, 190, 620, 214, 356, 214], '#ffe0b0');
    for (let i = 0; i < rules.BOX; i++) {
      const x = 384 + i * 41;
      if (i >= s.box) {
        p.ctx.setLineDash([5, 6]);
        p.ball(x, 238, 16, '', 2);
        p.ctx.setLineDash([]);
        continue;
      }
      p.ball(x, 238, 18, '#f0ad58');
      if (s.tops.includes(0)) p.oval(x, 230, 14, 8, '#9c4f34', 2);
      if (s.tops.includes(4)) p.line([x - 9, 236, x - 3, 242, x + 3, 236, x + 9, 242], '#fff', 4);
      if (s.tops.includes(1)) p.line([x - 11, 230, x - 5, 226, x, 231, x + 5, 226, x + 11, 230], '#fff3a8', 3.5);
      if (s.tops.includes(2)) for (const d of [-7, 0, 7]) p.ball(x + d, 234 - Math.abs(d), 2.4, '#3f8f55', 0);
      if (s.tops.includes(3)) p.poly([x - 8, 224, x - 2, 214 + Math.sin(clock * 9 + i) * 2, x + 1, 224, x + 8, 216 + Math.cos(clock * 9 + i) * 2, x + 6, 227], '#f3b98c', 2);
    }
    p.text(`盒子裡 ${s.box} 顆`, 487, 202, 15);
    rules.toppings.forEach((name, i) => {
      const b = rules.topAt(i);
      const on = s.tops.includes(i);
      p.box(b.x, b.y, b.w, b.h, 12, on ? '#ffd23f' : '#fff', on ? 5 : 3);
      p.at(b.x + 20, b.y + 27, () => bottle(p, i), 0.95);
      p.text(name, b.x + 57, b.y + 28, name.length > 2 ? 14 : 17);
    });
    p.box(rules.REDO.x, rules.REDO.y, rules.REDO.w, rules.REDO.h, 12, '#fff');
    p.text('重裝', rules.REDO.x + 43, rules.REDO.y + 28, 17);
    const ready = s.orders.some((o) => o && rules.fits(s, o));
    p.box(rules.SERVE.x, rules.SERVE.y, rules.SERVE.w, rules.SERVE.h, 16, ready ? '#7ddc9a' : '#e9e2e6', ready ? 5 : 3);
    p.text('交給客人', 487, 441, 25);
  },
});
