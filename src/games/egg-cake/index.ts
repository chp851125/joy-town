import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const tints = ['#fff0bd', '#c96a6a', '#8a5a44', '#ffc23f'];
/** 四種模型的外形，scale 1 約 76 單位寬 */
const shape = (p: Pen, kind: number, fill: string, lw = 4) => {
  if (kind === 0) { p.ball(-20, -22, 13, fill, lw); p.ball(20, -22, 13, fill, lw); p.ball(0, 2, 32, fill, lw); }
  if (kind === 1) { p.poly([20, 0, 42, -20, 42, 20], fill, lw); p.oval(-6, 0, 32, 24, fill, lw); }
  if (kind === 2) { p.box(-38, -8, 76, 28, 10, fill, lw); p.box(-22, -28, 42, 24, 9, fill, lw); p.ball(-20, 22, 9, fill, lw); p.ball(20, 22, 9, fill, lw); }
  if (kind === 3) p.star(0, 3, 40, fill, lw);
};
export default quick(rules, {
  art: { g0: guests[1]!, g1: guests[2]!, g2: guests[0]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，賣出 ${s.sold} 袋`,
  end: (s) => [s.hearts > 0 ? '爐子關火' : '客人都走光了', `賣出 ${s.sold} 袋，賺到 ${s.score} 元。${s.sold > 7 ? '小熊形狀的最快被搶光。' : '邊邊的脆皮最好吃，你偷偷留著了。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffe0b8');
    s.orders.forEach((o, i) => {
      if (!o) return;
      const x = 14 + i * 204;
      p.box(x, 12, 196, 126, 16, '#fffdf8', 4);
      [art.g0, art.g1, art.g2][i]!(x + 44, 64, 0.72);
      p.at(x + 112, 54, () => shape(p, i, tints[o.flavor]!, 5), 0.6);
      p.text(`× ${o.count}`, x + 164, 56, 24);
      p.text(rules.flavors[o.flavor]!, x + 134, 96, 20);
      p.box(x + 14, 118, 168, 9, 4, '#e4dce0', 0);
      if (o.left > 0.5) p.box(x + 14, 118, (168 * o.left) / o.max, 9, 4, o.left < 7 ? '#ff5d73' : '#6cc46a', 0);
    });
    p.box(18, 164, 460, 302, 26, '#5f5a72', 6);
    p.box(18, 306, 460, 14, 0, '#4c485e', 0);
    s.molds.forEach((m, i) => {
      const { x, y } = rules.moldAt(i);
      p.at(x, y, () => {
        shape(p, m.shape, '#453f55', 4);
        if (!m.fill) return;
        const brown = m.t > rules.SIDE + rules.GRACE ? '#4a3030' : m.stage === 2 ? '#e8a84a' : m.stage === 1 && m.t > rules.SIDE ? '#f3c878' : tints[m.flavor]!;
        p.at(0, 0, () => shape(p, m.shape, brown, 4), Math.min(1.08, 0.3 + m.fill * 0.72));
        if (m.stage === 2) { p.ball(0, 0, 8, tints[m.flavor]!, 2.5); if (m.t > rules.SIDE) p.face(0, 2, 1); }
      });
      if (m.stage) {
        const ready = m.t >= rules.SIDE;
        const v = ready ? (m.t - rules.SIDE) / rules.GRACE : m.t / rules.SIDE;
        p.arc(x, y, 50, -Math.PI / 2, -Math.PI / 2 + Math.min(1, v) * Math.PI * 2, ready ? '#ff5d73' : '#ffd23f', 6);
        if (ready && v < 1) for (const d of [-14, 0, 14]) p.line([x + d, y - 44 - ((clock * 30 + d) % 12), x + d + 4, y - 54 - ((clock * 30 + d) % 12)], '#ffffffc0', 4);
      }
      if (s.pour === i) {
        p.line([x + 6, y - 70, x + 2, y - 6], tints[m.flavor]!, 9);
        p.box(x - 10, y - 118, 64, 48, 10, '#dfe6f0', 4);
        p.box(x + 58, y - 40, 16, 84, 8, '#fff', 3);
        p.box(x + 60, y + 42 - 80 * 0.94, 12, 80 * 0.16, 0, '#4fc07a', 0);
        p.line([x + 54, y + 42 - 80 * Math.min(1, m.fill), x + 78, y + 42 - 80 * Math.min(1, m.fill)], '#ff5d73', 5);
      }
    });
    rules.flavors.forEach((name, i) => {
      const b = rules.flavorAt(i);
      p.box(b.x, b.y, b.w, b.h, 14, s.flavor === i ? '#ffd23f' : '#fff', s.flavor === i ? 5 : 3);
      p.ball(b.x + 26, b.y + 32, 15, tints[i]!, 3);
      p.text(name, b.x + 84, b.y + (s.bag[i] ? 24 : 33), name.length > 2 ? 18 : 21);
      if (s.bag[i]) p.text(`做好 ${s.bag[i]} 個`, b.x + 84, b.y + 47, 14, '#c2410c');
    });
    p.text('按住模子倒麵糊', 559, 156, 15, O);
  },
});
