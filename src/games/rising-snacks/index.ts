import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import { tray } from '../../game-kit/tray';
import { CELL, HIGH, LEFT, WIDE, level, rules, type State } from './logic';

export const tall = true;
const kinds = [0, 1, 7, 10, 15];
const tiles = ['#ffd3da', '#cdeccf', '#cfe3ff', '#e6d8ff', '#ffe6b8'];
export default tray<State>(rules, {
  bg: '#5a4f86',
  panel: '#cfc3f2',
  tools: () => [
    { label: '推上來', icon: (p: Pen) => (p.line([0, 14, 0, -8], O, 6), p.line([-11, 2, 0, -10, 11, 2], O, 6)) },
    { label: '對調', icon: (p: Pen) => (p.line([-14, -5, 12, -5, 5, -12], O, 5), p.line([14, 7, -12, 7, -5, 14], O, 5)) },
  ],
  info: (s) => [['速度', level(s) + 1], ['吃掉', s.eaten], ['最多', `${s.best} 連鎖`]],
  status: () => '抓住點心左右拖，三個連成一線就吃掉',
  end: (s) => ['頂到天花板了', `吃了 ${s.eaten} 個，最多 ${s.best} 連鎖。廚房還在一直做。`],
  draw(p, s, _hand, clock) {
    const { ctx } = p;
    for (let i = 0; i < 16; i++) p.star(290 + ((i * 67) % 180), (i * 113) % 480, 5, '#ffffff30', 0);
    const shake = s.danger > 0 ? Math.sin(clock * 50) * 2 : 0;
    ctx.save();
    ctx.translate(shake, 0);
    p.box(LEFT - 6, -10, WIDE * CELL + 12, 500, 8, '#3f3768', 4);
    ctx.beginPath();
    ctx.rect(LEFT, 0, WIDE * CELL, 480);
    ctx.clip();
    if (s.danger > 0) p.box(LEFT, 0, WIDE * CELL, 480, 0, `rgba(255,90,110,${0.2 + Math.sin(clock * 12) * 0.12})`, 0);
    s.stack.cells.forEach((c, i) => {
      if (c < 0) return;
      const y = Math.floor(i / WIDE);
      const [cx, cy] = [LEFT + (i % WIDE) * CELL + 20, (y - s.rise - s.stack.lift[i]!) * CELL + 20];
      const pop = s.popping.get(i);
      ctx.globalAlpha = y >= HIGH ? 0.45 : 1;
      p.box(cx - 18.5, cy - 18.5, 37, 37, 9, pop ? '#fff' : tiles[c]!, 2.5);
      p.at(cx, cy, () => snacks[kinds[c]!]!(p), pop ? 0.4 + pop : 0.68);
      ctx.globalAlpha = 1;
    });
    if (s.grab) p.box(LEFT + s.grab.x * CELL - 1, (s.grab.y - s.rise) * CELL - 1, 42, 42, 10, '', 5);
    else {
      const [x, y] = [LEFT + s.cursor.x * CELL, (s.cursor.y - s.rise) * CELL];
      p.box(x - 1, y - 1, 82, 42, 11, '', 6);
      p.box(x - 1, y - 1, 82, 42, 11, '#ffffff40', 0);
    }
    ctx.restore();
    p.box(290, 40, 164, 190, 20, '#fffdf8', 4);
    p.text('連鎖', 372, 68, 20);
    p.text(s.chain > 1 ? s.chain : '－', 372, 122, 60, s.chain > 1 ? '#e0506a' : '#cbbfd6');
    p.text(s.pause > 0 ? `暫停 ${s.pause.toFixed(1)}` : '連鎖會讓它', 372, 180, 18, '#8a6f86');
    if (s.pause <= 0) p.text('停一下', 372, 204, 18, '#8a6f86');
    /* 一直在做點心的廚師手套 */
    const w = Math.sin(clock * 6) * 6;
    p.box(300, 420, 144, 70, 12, '#d98a5a', 4);
    p.at(372, 392 + w, () => snacks[kinds[Math.floor(clock) % 5]!]!(p), 1.3);
    p.oval(322, 408 - w, 20, 17, '#ff8fab', 4);
    p.oval(422, 408 + w, 20, 17, '#ff8fab', 4);
  },
});
