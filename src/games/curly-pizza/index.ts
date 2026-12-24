import { curlyHead } from '../../art/characters';
import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const top = (p: Pen, i: number) => {
  if (i === 0) { p.ball(0, 0, 14, '#ff6b5c', 3); for (const a of [0.4, 2.5, 4.6]) p.oval(Math.cos(a) * 6, Math.sin(a) * 6, 3.4, 2.6, '#ffc9a8', 0); }
  if (i === 1) { p.box(-5, -1, 10, 13, 4, '#fff6e6', 2.5); p.oval(0, -3, 14, 9, '#d9b08c', 3); }
  if (i === 2) { p.arc(0, 0, 10, 0.3, 5.9, O, 9); p.arc(0, 0, 10, 0.3, 5.9, '#6cc46a', 4.5); }
  if (i === 3) for (const [x, y] of [[-7, -3], [5, -7], [7, 5], [-4, 8]]) p.oval(x!, y!, 5, 4, '#ffd93f', 2.2);
  if (i === 4) { p.arc(0, 2, 9, 2.6, 6.6, O, 12); p.arc(0, 2, 9, 2.6, 6.6, '#ff9f8a', 7); p.poly([8, 4, 16, 8, 8, 13], '#ff7a5c', 2.5); }
};
export default quick(rules, {
  art: { cook: curlyHead(), a: guests[0]!, b: guests[2]!, c: guests[4]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，出爐 ${s.made} 個`,
  end: (s) => [s.hearts > 0 ? '烤箱關火' : '烤箱冒煙了', `烤好 ${s.made} 個披薩。${s.made > 7 ? '捲捲聞起來像起司。' : '焦掉的那個，捲捲說是炭燒口味。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffd9a8');
    for (let i = 0; i < 40; i++) p.box((i % 8) * 80 + (Math.floor(i / 8) % 2) * 40 - 40, Math.floor(i / 8) * 74, 74, 68, 6, '#ffd09a', 0);
    const { x, y, r } = rules.PIE;
    p.ball(x, y, r + 22, '#e0a468', 5);
    if (s.phase !== 'bake') {
      const burnt = s.taste === '焦掉了' || s.taste === '烤過頭了';
      p.ball(x, y, r, burnt ? '#7a5242' : s.taste === '還沒熟' ? '#fff0cf' : '#e8b06e', 5);
      p.ball(x, y, r - 14, burnt ? '#5e4038' : '#ff8a6b', 0);
      p.ball(x, y, r - 22, burnt ? '#8a6a4a' : '#ffe08a', 0);
      for (const q of s.put) p.at(q.x, q.y, () => top(p, q.kind), 1.05);
    } else p.text('烤箱裡', x, y, 30, '#fff');
    p.box(376, 18, 246, 192, 18, '#fffdf8', 4);
    [art.a, art.b, art.c][s.made % 3]!(418, 62, 0.8);
    p.text('訂單', 520, 44, 22);
    let line = 0;
    s.order.forEach((n, i) => {
      if (!n) return;
      const have = rules.count(s, i);
      const row = line++;
      p.at(470 + (row % 2) * 80, 98 + Math.floor(row / 2) * 56, () => top(p, i), 0.95);
      p.text(`${have}／${n}`, 507 + (row % 2) * 80, 99 + Math.floor(row / 2) * 56, 20, have === n ? '#3ba56a' : have > n ? '#ff5d73' : O);
    });
    art.cook(408, 296, 1);
    /* 烤箱：溫度跑到綠色區就按停 */
    p.box(456, 226, 164, 140, 16, '#8a93b0', 5);
    p.box(472, 270, 132, 80, 10, s.phase === 'bake' ? `hsl(${45 - s.heat * 30} 100% ${72 - s.heat * 18}%)` : '#5b5470', 4);
    if (s.phase === 'bake') p.oval(538, 322 + Math.sin(clock * 20), 48, 14, '#ffe08a', 4);
    p.box(472, 240, 132, 18, 9, '#fff', 3);
    p.box(472 + 132 * rules.BAKE.from, 242, 132 * (rules.BAKE.to - rules.BAKE.from), 14, 0, '#7ddc9a', 0);
    if (s.phase !== 'top') p.line([472 + 132 * Math.min(1, s.heat), 234, 472 + 132 * Math.min(1, s.heat), 264], '#ff5d73', 6);
    rules.trays.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 14, s.tool === i ? '#ffe27a' : '#fff', s.tool === i ? 5 : 3);
      p.at(b.x + 38, b.y + 32, () => top(p, i), 1.35);
      p.text(rules.toppings[i]!, b.x + 38, b.y + 65, 17);
    });
    const ready = s.order.every((n, i) => n === rules.count(s, i));
    p.button({ id: 'oven', label: s.phase === 'bake' ? '拿出來！' : '送進烤箱', ...rules.oven }, s.phase === 'bake' || (s.phase === 'top' && ready), s.phase === 'show');
  },
});
