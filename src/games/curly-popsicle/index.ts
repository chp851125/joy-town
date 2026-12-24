import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const ices = ['#ffe0ea', '#fff6d2', '#d6f3e2'];
const pop = (p: Pen, x: number, y: number, ice: number, depth: number, top: number, s = 1, line = -1) => p.at(x, y, () => {
  p.box(-9, -78, 18, 60, 7, '#e8c08a', 4);
  p.box(-36, -28, 72, 130, 30, ices[ice]!, 4);
  if (depth > 0.02) {
    const { ctx } = p;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-36, -28, 72, 130, 30);
    ctx.clip();
    const at = 102 - Math.min(1.1, depth) * 130;
    p.poly([-40, at + 5, -20, at - 3, 0, at + 4, 20, at - 3, 40, at + 5, 40, 110, -40, 110], '#6b4334', 3);
    p.box(-24, at + 14, 9, 90, 4, '#ffffff40', 0);
    if (top >= 0) for (let i = 0; i < 16; i++) p.at(-28 + ((i * 23) % 58), at + 14 + ((i * 37) % Math.max(20, 96 - at)), () => p.box(-5, -2, 10, 5, 2, top === 1 ? ['#ff7f96', '#ffd23f', '#6fc9f5'][i % 3]! : rules.toppings[top]!.color, 1.5), 1, i);
    ctx.restore();
    p.box(-36, -28, 72, 130, 30, '', 4);
  }
  if (line >= 0) { const y1 = 102 - line * 130; p.line([-48, y1, 48, y1], '#ff3b5c', 4); }
}, s);
export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，做好 ${s.made} 支`,
  end: (s) => [s.hearts > 0 ? '冰棒賣完了' : '巧克力鍋見底了', `做好 ${s.made} 支，${s.perfect} 支沾得剛剛好。捲捲的手指也沾得剛剛好。`],
  draw(p, s, art, clock) {
    p.bg('#d3eefa');
    for (let i = 0; i < 9; i++) p.box(i * 80 - 10, 0, 40, 330, 0, '#c4e6f6', 0);
    p.box(-10, 330, 660, 170, 0, '#f3c9a0', 4);
    /* 訂單 */
    p.box(28, 24, 150, 214, 16, '#fffdf8', 4);
    p.text('客人要', 103, 46, 18);
    pop(p, 103, 124, s.ice, s.want, s.top, 0.82);
    p.text(rules.toppings[s.top]!.name, 103, 222, 17);
    art.cook(560, 120, 1.3, Math.sin(clock * 4) * 0.04);
    const y = s.stage === 'dip' ? 106 + s.depth * 122 : 96;
    if (s.stage === 'dip') p.oval(320, 288, 108, 24, '#8a93b0', 4);
    pop(p, 320, y, s.ice, s.stage === 'dip' ? s.depth : s.depth, s.put, 1, s.stage === 'dip' ? s.want : -1);
    if (s.stage === 'dip') {
      p.poly([212, 292, 428, 292, 404, 390, 236, 390], '#8a93b0', 4);
      p.box(214, 284, 212, 20, 9, '#6b4334', 4);
      if (!s.held) p.label('按住往下沾，紅線到巧克力就放開', 320, 356, 19);
    }
    if (s.stage === 'top') {
      p.box(240, 300, 160, 18, 9, '#fff', 4);
      p.box(244, 304, 152 * Math.max(0, s.dry / rules.DRY), 10, 5, s.dry > 1 ? '#7ddc9a' : '#ff7f7f', 0);
      p.label('還沒乾，快撒配料', 320, 352, 20);
    }
    rules.buttons.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 16, s.stage === 'top' ? '#fff' : '#fff8', 4);
      for (let k = 0; k < 5; k++) p.ball(b.x + 26 + (k % 3) * 13, b.y + 22 + Math.floor(k / 3) * 13, 5, i === 1 ? ['#ff7f96', '#ffd23f', '#6fc9f5'][k % 3]! : rules.toppings[i]!.color, 2);
      p.text(rules.toppings[i]!.name, b.x + 118, b.y + 29, 22, O);
    });
  },
});
