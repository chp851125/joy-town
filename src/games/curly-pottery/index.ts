import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

/** 三種器皿在高度 t（0 到 1）的半徑 */
const wide = [(t: number) => 74 - t * 18, (t: number) => 44 + Math.sin(t * 3) * 42, (t: number) => 58 + Math.cos(t * 6.2) * 22];
const H = 230;
const pot = (p: Pen, shape: number, bands: rules.Band[], all: boolean, clock: number) => {
  const r = wide[shape]!;
  const outline: number[] = [];
  for (let i = 0; i <= 24; i++) outline.push(r(i / 24), (i / 24) * H);
  for (let i = 24; i >= 0; i--) outline.push(-r(i / 24), (i / 24) * H);
  if (shape === 0) p.arc(74, 90, 38, -1.5, 1.7, O, 20);
  if (shape === 0) p.arc(74, 90, 38, -1.5, 1.7, '#fffaf0', 12);
  p.poly(outline, '#fffaf0', 5);
  for (const b of bands) {
    const [y, w] = [b.at * H, r(b.at)];
    if (all || b.done) { p.line([-w + 7, y, w - 7, y], rules.paints[b.color]!.color, 20); for (let i = 0; i < 4; i++) p.ball(Math.sin(clock * 3 + i * 1.57) * (w - 14), y, 3.5, '#fff', 0); }
    else {
      p.ctx.setLineDash([8, 9]);
      p.line([-w + 5, y, w - 5, y], rules.paints[b.color]!.color, 6);
      p.ctx.setLineDash([]);
    }
  }
  p.oval(0, 0, r(0), 13, '#d9c9b4', 5);
  p.poly(outline, '', 5);
};
export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，畫好 ${s.made} 個`,
  end: (s) => [s.hearts > 0 ? '今天的窯滿了' : '顏料打翻了', `畫好 ${s.made} 個，${s.perfect} 圈畫得很直。剩下那幾圈，捲捲說是「手感」。`],
  draw(p, s, art, clock) {
    p.bg('#dff0dc');
    for (const y of [120, 250]) p.box(-10, y, 160, 12, 3, '#b57a42', 3);
    for (let i = 0; i < Math.min(6, s.made); i++) p.at(30 + (i % 3) * 44, (i < 3 ? 120 : 250) - 44, () => pot(p, i % 3, [{ at: 0.3, color: i % 4, done: true }, { at: 0.7, color: (i + 2) % 4, done: true }], true, 0), 0.19);
    p.box(-10, 344, 660, 160, 0, '#d9b08a', 4);
    p.oval(320, 340, 130, 22, '#a9b0c9', 5);
    p.at(320, 96, () => pot(p, s.shape, s.bands, false, clock));
    const y = 96 + s.brush * H;
    const x = 320 + wide[s.shape]!(s.brush);
    p.line([x + 10, y, x + 130, y - 34], O, 15);
    p.line([x + 10, y, x + 130, y - 34], '#e8c08a', 9);
    p.poly([x - 2, y, x + 26, y - 14, x + 30, y + 4], '#5b4a66', 4);
    art.cook(566, 90, 1.2, Math.sin(clock * 4) * 0.04);
    rules.buttons.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 16, rules.paints[i]!.color, 4);
      p.text(rules.paints[i]!.name, b.x + b.w / 2, b.y + 31, 23);
    });
    p.label('畫筆經過虛線時，按同一個顏色', 320, 38, 20);
  },
});
