import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const food = (p: Pen, i: number) => {
  if (i === 0) for (const x of [-26, 0, 26]) { p.oval(x, 4, 16, 11, '#fff6e6', 3); p.arc(x, 0, 9, Math.PI + 0.4, -0.4, O, 2); }
  if (i === 1) for (const y of [-10, 4, 18]) p.box(-32, y - 7, 64, 14, 7, '#e8a94f', 3);
  if (i === 2) { p.oval(0, 4, 36, 23, '#e9dccb', 3.5); p.oval(0, 0, 17, 9, '#c4574f', 0); p.line([-10, -6, 12, -8], '#7ddc9a', 4); }
  if (i === 3) { p.oval(0, 2, 36, 18, '#b5603a', 3.5); for (const x of [-18, -4, 10, 22]) p.line([x, -11, x - 5, 14], '#e8a77a', 4); }
  if (i === 4) { p.ball(0, 0, 25, '#fff6e6', 3.5); for (const x of [-12, -4, 4, 12]) p.line([0, -21, x, -4], O, 2.5); }
  if (i === 5) for (const [x, y] of [[-20, 0], [14, -6], [4, 16]]) p.box(x! - 18, y! - 10, 36, 20, 4, '#f3e0b8', 3);
  if (i === 6) for (const x of [-20, 4]) { p.oval(x, 2, 19, 11, '#f0b45f', 3, -0.3); p.poly([x + 16, -4, x + 29, -13, x + 26, 3], '#ff7a5c', 3); }
  if (i === 7) for (const x of [-20, -7, 6, 19]) { p.line([x, 18, x, -2], '#d9f0c0', 8); p.oval(x, -8, 11, 13, '#6cc46a', 3); }
};
export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　第 ${s.day} 天，還有 ${s.left} 道`,
  end: (s) => ['醬料打翻了', `撐到第 ${s.day} 天。${s.day > 5 ? '捲捲閉著眼睛也能配。' : '客人說蒜泥配什麼都好，算你對。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffd1c2');
    for (let i = 0; i < 8; i++) p.box(i * 84 - 10, 0, 42, 480, 0, '#ffc6b4', 0);
    if (s.phase === 'learn') {
      p.box(40, 24, 560, 330, 20, '#fffdf8', 5);
      p.text(`第 ${s.day} 天的搭配`, 320, 54, 28);
      s.menu.forEach((dish, i) => {
        const [x, y] = [52 + (i % 4) * 136, 88 + Math.floor(i / 4) * 128];
        p.box(x, y, 128, 118, 14, '#fff3e2', 3);
        p.at(x + 64, y + 36, () => food(p, dish), 0.85);
        p.text(rules.dishes[dish]!, x + 64, y + 72, 17);
        const sauce = rules.sauces[s.pairs[dish]!]!;
        p.box(x + 14, y + 86, 100, 24, 10, sauce.color, 3);
        p.text(sauce.name, x + 64, y + 99, 16, s.pairs[dish]! < 2 ? '#fff' : O);
      });
      p.label(`記好了嗎？${Math.ceil(s.t)}`, 320, 372, 22, '#ff5d73');
    } else {
      art.cook(110, 128, 1.4);
      p.box(180, 30, 280, 54, 18, '#fff', 4);
      p.text(`${rules.dishes[s.now]}要配什麼？`, 320, 58, 27);
      p.box(-10, 290, 660, 80, 0, '#c4574f', 4);
      p.oval(320, 268, 132, 40, '#fff', 5);
      p.oval(320, 262, 98, 26, '#f3f6fa', 0);
      p.at(320, 244, () => food(p, s.now), 1.9);
      const x = 520;
      if (s.picked >= 0) p.oval(450, 278, 32, 13, rules.sauces[s.picked]!.color, 4);
      p.arc(x + 30, 130, 38, 0, Math.PI * 2, '#fff', 14);
      const left = s.phase === 'serve' ? Math.max(0, s.t / s.limit) : 0;
      if (left) p.arc(x + 30, 130, 38, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2, left < 0.35 ? '#ff5d73' : '#7ddc9a', 10);
      for (let i = 0; i < 3; i++) p.arc(270 + i * 50, 190 - ((clock * 22 + i * 14) % 40), 9, -1.2, 1.2, '#ffffffc0', 5);
    }
    rules.buttons.forEach((b, i) => {
      const sauce = rules.sauces[i]!;
      p.box(b.x, b.y, b.w, b.h, 18, '#fff', 4);
      p.oval(b.x + 67, b.y + 26, 34, 14, sauce.color, 3.5);
      p.text(sauce.name, b.x + 67, b.y + 58, 20);
    });
  },
});
