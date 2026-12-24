import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const { nodes, roads, homes, SHOP } = rules;
const food: ((p: Pen) => void)[] = [
  (p) => { p.poly([-13, -3, 13, -3, 9, 11, -9, 11], '#ff7f5a', 3); p.arc(-4, -4, 6, 3.1, 6.2, '#ffe27a', 3); p.arc(5, -4, 6, 3.1, 6.2, '#ffe27a', 3); },
  (p) => { p.poly([0, -13, 14, 10, -14, 10], '#ffd23f', 3); p.ball(-3, 3, 3, '#ff5d5d', 0); p.ball(5, 6, 3, '#ff5d5d', 0); },
  (p) => { p.box(-9, -10, 18, 22, 4, '#c98f6b', 3); p.box(-11, -14, 22, 6, 3, '#fff', 3); p.line([3, -14, 6, -22], O, 3); },
  (p) => { p.poly([0, -13, 13, 10, -13, 10], '#fff', 3); p.box(-6, 2, 12, 9, 1, '#4a4358', 0); },
];
const roofs = ['#ff8fa3', '#6fc9f5', '#ffc23f', '#9ad67f'];
export default quick(rules, {
  art: { me: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，送到 ${s.made} 份，手上 ${s.orders.filter((o) => o.taken).length}／3`,
  end: (s) => [s.hearts > 0 ? '準時下班' : '客人自己煮了', `送到 ${s.made} 份。捲捲的羊毛就是最好的保溫袋。`],
  draw(p, s, art, clock) {
    p.bg('#a9dc93');
    for (let i = 0; i < 24; i++) p.oval(100 + (i % 6) * 88, 116 + Math.floor(i / 6) * 88, 22, 15, '#97cf82', 0);
    for (const w of [34, 26]) nodes.forEach((q, i) => { for (const j of roads[i]!) if (j > i) p.line([q.x, q.y, nodes[j]!.x, nodes[j]!.y], w > 30 ? O : '#8d88a3', w); });
    nodes.forEach((q, i) => { for (const j of roads[i]!) if (j > i) { p.ctx.setLineDash([7, 12]); p.line([q.x, q.y, nodes[j]!.x, nodes[j]!.y], '#ffffffa0', 2.5); p.ctx.setLineDash([]); } });
    if (s.path.length) p.line([s.x, s.y, ...s.path.flatMap((i) => [nodes[i]!.x, nodes[i]!.y])], '#ffd23f', 7);
    homes.forEach((h, i) => {
      const { x, y } = nodes[h]!;
      p.box(x - 21, y - 16, 42, 34, 5, '#fffaf0', 3.5);
      p.poly([x - 28, y - 14, x, y - 38, x + 28, y - 14], roofs[i % 4]!, 3.5);
      p.box(x - 7, y, 14, 18, 3, '#b57a42', 2.5);
    });
    const shop = nodes[SHOP]!;
    p.box(shop.x - 34, shop.y - 22, 68, 44, 7, '#fff3dc', 4);
    for (let i = 0; i < 4; i++) p.box(shop.x - 38 + i * 19, shop.y - 38, 19, 20, 5, i % 2 ? '#fff' : '#ff6f61', 3);
    p.text('店', shop.x, shop.y + 4, 24);
    for (const o of s.orders) {
      const { x, y } = nodes[o.home]!;
      const late = o.left < 7;
      const up = late ? Math.sin(clock * 14) * 2 : 0;
      p.ball(x + 20, y - 34 + up, 20, o.taken ? '#fff' : '#d9d3e0', 3.5);
      p.arc(x + 20, y - 34 + up, 20, -1.57, -1.57 + (o.left / o.most) * 6.28, late ? '#ff3b5c' : '#4fc07a', 5);
      p.at(x + 20, y - 33 + up, () => food[o.food]!(p), 0.85);
    }
    const bump = s.path.length ? Math.abs(Math.sin(clock * 16)) * 4 : 0;
    p.at(s.x, s.y, () => {
      p.ball(-15, 13, 8, '#4a4358', 3);
      p.ball(15, 13, 8, '#4a4358', 3);
      p.box(-21, 0, 42, 11, 5, '#ff6f61', 3);
    });
    art.me(s.x, s.y - 17 - bump, 0.56, 0, s.face);
    s.orders.filter((o) => o.taken).forEach((o, i) => p.at(s.x - s.face * 20, s.y - 14 - i * 15 - bump, () => food[o.food]!(p), 0.7));
    p.box(-10, 452, 660, 40, 0, '#fffdf8', 3);
    p.text(s.orders.some((o) => o.taken) ? '點有白色泡泡的房子送過去' : '點「店」回去拿餐，一次最多三份', 320, 467, 16);
  },
});
