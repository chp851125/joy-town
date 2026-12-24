import { curly } from '../../art/characters';
import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const shapes = [
  [-14, -26, -40, -10, -31, 8, -22, 2, -22, 28, 22, 28, 22, 2, 31, 8, 40, -10, 14, -26, 0, -18],
  [-15, -24, 15, -24, 34, 26, -34, 26],
  [-12, -32, -18, -8, -32, 32, 32, 32, 18, -8, 12, -32, 0, -22],
  [-21, -26, 21, -26, 27, 30, 6, 30, 0, 0, -6, 30, -27, 30],
];
/** 畫一件衣服，還沒選的用虛線灰色代替 */
const cloth = (p: Pen, shape: number, color: number, pattern: number) => {
  const points = shapes[Math.max(0, shape)]!;
  const fill = color < 0 ? '#e8e0e3' : rules.rows[1].options[color]!;
  p.poly(points, fill, 0);
  p.ctx.save();
  p.ctx.clip();
  if (pattern === 1) for (let y = -30; y < 36; y += 13) for (let x = -40; x < 42; x += 14) p.ball(x + (y % 2 ? 7 : 0), y, 3.2, '#fff', 0);
  if (pattern === 2) for (let y = -28; y < 36; y += 12) p.line([-44, y, 44, y], '#fff', 5);
  if (pattern === 3) for (let i = -40; i < 44; i += 13) { p.line([i, -40, i, 40], '#fff', 3); p.line([-44, i, 44, i], '#fff', 3); }
  p.ctx.restore();
  p.poly(points, '', 3.5);
};
export default quick(rules, {
  art: { me: curly(), g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]! },
  half: 72,
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，做好 ${s.made} 件`,
  end: (s) => [s.hearts > 0 ? '關燈打烊' : '客人都走光了', `做好 ${s.made} 件衣服。${s.made > 12 ? '捲捲的毛也被縫進去了一點。' : '布料還剩很多，可以做窗簾。'}`],
  draw(p, s, art, clock) {
    const faces = [art.g0, art.g1, art.g2, art.g3, art.g4];
    p.bg('#e3f0d4');
    for (let i = 0; i < 6; i++) p.box(i * 116, 0, 58, 480, 0, '#dbeac9', 0);
    p.box(16, 16, 288, 218, 20, '#fffdf8', 4);
    faces[s.who]!(80, 130, 1.15);
    p.text('我想要這件', 206, 42, 20);
    p.at(210, 122, () => cloth(p, s.want[0]!, s.want[1]!, s.want[2]!), 1.45);
    const left = Math.max(0, s.patience / s.full);
    p.box(40, 206, 240, 13, 6, '#eee', 0);
    if (left > 0.04) p.box(40, 206, 240 * left, 13, 6, left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    p.box(-10, 400, 330, 90, 0, '#c98f60', 4);
    art.me(74, 330, 1.05);
    p.box(150, 248, 156, 152, 16, '#fff', 4);
    p.at(228, 320, () => cloth(p, s.now[0]!, s.now[1]!, s.now[2]!), s.phase === 'show' ? 1.6 + Math.sin(clock * 10) * 0.08 : 1.45);
    p.text(s.phase === 'show' ? '完成！' : '製作中', 228, 384, 17);
    rules.rows.forEach((row, r) => {
      p.text(row.name, 326, 60 + r * 88, 17, O, 'left');
      row.options.forEach((option, i) => {
        const b = rules.cell(r, i);
        const on = s.now[r] === i;
        p.box(b.x, b.y, b.w, b.h, 12, on ? '#ffe27a' : '#fff', on ? 5 : 3);
        if (r === 1) p.box(b.x + 14, b.y + 12, 42, 38, 6, option, 3);
        else p.at(b.x + 35, b.y + 31, () => (r ? cloth(p, 1, 1, i) : cloth(p, i, -1, 0)), 0.72);
      });
    });
    const on = s.phase === 'sew';
    p.text(on ? '針走到綠色時按一下，縫三次' : '照單子選好三樣', 475, 326, 18);
    p.box(rules.sew.x, rules.sew.y, rules.sew.w, rules.sew.h, 14, on ? '#fff' : '#e6e6dc', 4);
    p.box(rules.sew.x + 74, rules.sew.y + 5, 150, 36, 8, '#ffe9a8', 0);
    p.box(rules.sew.x + 119, rules.sew.y + 5, 60, 36, 8, '#9be8ae', 0);
    const x = rules.sew.x + 10 + 278 * rules.needleAt(s);
    if (on) { p.line([x, rules.sew.y - 6, x, rules.sew.y + 52], O, 6); p.ball(x, rules.sew.y - 8, 7, '#ff6f86', 3); }
    s.stitches.forEach((q, i) => p.star(416 + i * 60, 424, 20, q === 10 ? '#ffd23f' : q === 6 ? '#ffe9a8' : '#d9d2d5'));
  },
});
