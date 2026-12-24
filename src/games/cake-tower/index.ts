import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { HIGH, height, rules, type State } from './logic';

export const tall = true;
const kinds = [['#ffd9a0', '#fff6e6'], ['#ffb3c4', '#fff'], ['#a9724f', '#ffd9c0'], ['#a8dba0', '#fff6d6'], ['#fff0a8', '#ffb35c'], ['#c4b0ee', '#fff']];
const slab = (p: Pen, w: number, kind: number, fruit = false) => {
  const [cake, cream] = kinds[kind]!;
  p.box(-w / 2, -HIGH / 2, w, HIGH, Math.min(7, w / 3), cake!, 3.5);
  if (w < 14) return;
  for (let x = -w / 2 + 12; x < w / 2 - 8; x += 19) p.ball(x, 7 + ((x * 7) % 5), 2, '#5b3a4830', 0);
  p.box(-w / 2 + 2, -HIGH / 2 + 2, w - 4, 11, 5, cream!, 0);
  const drips = Math.max(1, Math.floor(w / 26));
  for (let i = 0; i < drips; i++) p.oval(-w / 2 + ((i + 0.5) * w) / drips, -HIGH / 2 + 12, Math.min(8, w / 5), 5 + (i % 3) * 3, cream!, 0);
  if (!fruit) return;
  const n = Math.max(1, Math.floor(w / 46));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    p.poly([x - 9, -HIGH / 2 - 10, x + 9, -HIGH / 2 - 10, x, -HIGH / 2 + 5], '#ff5d73', 3);
    p.line([x - 5, -HIGH / 2 - 12, x, -HIGH / 2 - 15, x + 5, -HIGH / 2 - 12], '#5fae5f', 4);
  }
};
export default tray<State>(rules, {
  bg: '#bfe6f7',
  panel: '#ffd9e3',
  info: (s) => [['疊了', `${height(s)} 層`], ['完美', s.perfect], ['最多連續', s.best]],
  tools: () => [{ label: '放下', icon: (p) => { p.line([0, -20, 0, 12], O, 6); p.line([-11, 2, 0, 13, 11, 2], O, 6); p.line([-14, 21, 14, 21], O, 6); } }],
  status: (s) => (s.combo >= 3 ? '連續完美，蛋糕會變寬' : '對準了就按一下放下去'),
  end: (s) => [height(s) >= 40 ? '婚禮預約滿檔' : '蛋糕塔完工', `疊了 ${height(s)} 層，其中 ${s.perfect} 層完美。切下來的都算試吃。`],
  draw(p, s, _hand, clock) {
    /* 越高天空越暗 */
    const deep = Math.min(1, s.camera / 1500);
    p.ctx.globalAlpha = deep;
    p.box(-5, -5, 490, 490, 0, '#4a4a8f', 0);
    for (let i = 0; i < 26; i++) p.ball((i * 97) % 480, (((i * 151) % 480) + s.camera * 0.12) % 480, 2 + (i % 3), '#ffe9a8', 0);
    p.ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const y = ((i * 170 + s.camera * 0.5) % 850) - 120;
      const x = ((i * 190 + clock * 9) % 620) - 70;
      p.oval(x, y, 44, 15, '#ffffffb0', 0);
      p.oval(x - 8, y - 12, 24, 17, '#ffffffb0', 0);
    }
    const Y = (up: number) => 420 - up + s.camera;
    p.box(-10, Y(-10), 500, 200, 0, '#f0b0a0', 4);
    p.oval(240, Y(-8), 150, 18, '#fff', 4);
    p.box(212, Y(-14), 56, 34, 6, '#fff', 4);
    const last = s.layers.length - 1;
    s.layers.forEach((l, i) => {
      const y = Y((i + 0.5) * HIGH - HIGH / 2 + 6);
      if (y > 520) return;
      const q = i === last ? s.squash * 0.7 : 0;
      p.at(l.x, y, () => { p.ctx.scale(1 + q * 0.3, 1 - q); slab(p, l.w, l.kind, i === last && i > 0); });
    });
    for (const b of s.bits) p.at(b.x, Y(b.y - HIGH / 2 + 6), () => slab(p, b.w, b.kind), 1, b.a);
    if (s.now.w > 0) {
      const y = Y((s.layers.length + 0.5) * HIGH - HIGH / 2 + 24);
      const top = s.layers[last]!;
      p.line([top.x - top.w / 2, y + 22, top.x - top.w / 2, y + 34], '#fff', 3);
      p.line([top.x + top.w / 2, y + 22, top.x + top.w / 2, y + 34], '#fff', 3);
      p.line([s.now.x, -10, s.now.x, y - 34], O, 5);
      p.arc(s.now.x, y - 22, 12, 2.6, 6.8, O, 5);
      p.at(s.now.x, y, () => slab(p, s.now.w, s.now.kind));
    }
  },
});
