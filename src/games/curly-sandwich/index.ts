import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

/** 每種料的側面，寬 150 高 22 */
const fill: ((p: Pen) => void)[] = [
  (p) => p.poly([-76, 0, -60, -9, -42, 2, -24, -9, -6, 2, 12, -9, 30, 2, 48, -9, 64, 2, 78, -4, 70, 9, -70, 9], '#7ed07a', 3.5),
  (p) => { for (const x of [-46, 0, 46]) p.box(x - 23, -8, 46, 16, 7, '#ff6b5e', 3.5); },
  (p) => p.poly([-74, -8, 74, -8, 60, 6, 44, -2, 30, 12, 8, 0, -34, 4, -74, 2], '#ffd23f', 3.5),
  (p) => { p.box(-72, -7, 144, 14, 7, '#ff9fb0', 3.5); p.line([-54, 0, 40, 0], '#ffd3dc', 3); },
  (p) => { p.oval(0, 2, 74, 8, '#fff', 3.5); p.oval(4, -5, 22, 9, '#ffb52e', 3.5); },
  (p) => { for (const x of [-54, -18, 18, 54]) p.box(x - 17, -6, 34, 12, 6, '#a9dc7a', 3.5); },
  (p) => { p.box(-70, -8, 140, 17, 8, '#e8b9a0', 3.5); for (let i = 0; i < 7; i++) p.line([-56 + i * 18, -3, -48 + i * 18, 4], '#c98f78', 3); },
  (p) => { for (const x of [-48, -16, 16, 48]) p.poly([x - 14, 7, x, -10, x + 14, 7], '#ff5d73', 3.5); },
];
const bread = (p: Pen, x: number, y: number, s = 1) => p.at(x, y, () => { p.box(-78, -11, 156, 22, 9, '#e0a860', 4); p.box(-70, -7, 140, 14, 6, '#ffe9c4', 0); }, s);
export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，做好 ${s.made} 份`,
  end: (s) => [s.hearts > 0 ? '早餐店打烊' : '客人改吃飯糰', `做好 ${s.made} 份，偷看 ${s.peeks} 次。草莓配鮪魚是真的有人點。`],
  draw(p, s, art, clock) {
    p.bg('#fff0c4');
    for (let i = 0; i < 8; i++) p.box(i * 84 - 10, 0, 42, 300, 0, '#ffe8ac', 0);
    p.box(-10, 296, 660, 200, 0, '#e8b98a', 4);
    const { x, y, w, h } = rules.CARD;
    p.box(x, y, w, h, 16, s.look > 0 ? '#fffdf8' : '#ff9fb8', 4);
    if (s.look > 0) {
      bread(p, x + w / 2, y + h - 26, 0.8);
      s.want.forEach((k, i) => p.at(x + w / 2, y + h - 56 - i * 29, () => fill[k]!(p), 0.8));
      p.text(`由下往上　${s.want.length} 層`, x + w / 2, y + 20, 15);
    } else {
      p.text('？', x + w / 2, y + 100, 80, '#fff');
      p.text('點我再看一次', x + w / 2, y + 196, 18, '#fff');
    }
    art.cook(572, 130, 1.25, Math.sin(clock * 5) * 0.05);
    p.oval(380, 292, 130, 18, '#fff', 4);
    bread(p, 380, 270);
    s.got.forEach((k, i) => p.at(380, 246 - i * 22, () => fill[k]!(p)));
    if (s.wait > 0) bread(p, 380, 244 - s.got.length * 22);
    else p.label(`第 ${s.got.length + 1} 層`, 380, 60, 24);
    rules.buttons.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 14, '#fff', 4);
      p.at(b.x + 40, b.y + 27, () => fill[i]!(p), 0.38);
      p.text(rules.fillings[i]!, b.x + 104, b.y + 28, 18, O);
    });
  },
});
