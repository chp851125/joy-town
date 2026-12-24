import { chick } from '../../art/props';
import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const spots = [[-14, -4], [2, 6], [15, -5], [-3, -10], [-10, 9], [12, 8]] as const;
const topping = (p: Pen, i: number) => spots.forEach(([x, y], n) => {
  if (i === 0) { p.oval(x, y, 6.5, 4.5, '#e8b878', 2, n); return; }
  if (i === 1) return p.oval(x, y, 6, 4.5, '#a8344a', 2, n);
  if (i === 2) { p.ball(x, y, 5.5, '#4a342e', 2); p.ball(x - 1.5, y - 2, 1.5, '#fff', 0); return; }
  if (i === 3) return p.box(x - 6, y - 5, 12, 10, 4, n % 2 ? '#c9a8e8' : '#ffb35c', 2);
  if (i === 4) return p.oval(x, y, 5, 4, '#8fbf5f', 2, n);
  p.box(x - 6, y - 5, 12, 10, 1, '#3d4a48', 2);
});
export default quick(rules, {
  art: { g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]!, g5: chick(0, 0, 2.3) },
  status: (s) => `${heartText(s.hearts)}　認識 ${s.met} 位熟客，端出 ${s.served} 碗`,
  end: (s) => ['今天賣完了', `端出 ${s.served} 碗，拿到 ${s.score} 分。${s.served > 18 ? '你比他們自己還清楚他們愛吃什麼。' : '沒關係，明天他們還是會說老樣子。'}`],
  draw(p, s, art, clock) {
    p.bg('#cfe8d8');
    for (let i = 0; i < 9; i++) p.box(i * 76 - 20, 0, 38, 200, 0, '#bfdfcb', 0);
    p.box(-10, 186, 660, 26, 6, '#b57a42', 4);
    p.box(-10, 210, 660, 290, 0, '#e8b98a', 0);
    const g = s.guest;
    const faces = [art.g0, art.g1, art.g2, art.g3, art.g4, art.g5];
    const who = g?.who ?? s.reveal;
    if (who >= 0) faces[who]!(130, 130 + Math.sin(clock * 3) * 2, 1.35);
    if (who >= 0) {
      p.box(214, 34, 256, 128, 22, '#fffdf8', 4);
      p.poly([218, 104, 194, 120, 218, 132], '#fffdf8', 3);
      if (g && !g.say) p.text('老樣子', 342, 98, 40);
      else {
        const want = s.taste[who]!;
        p.text(g ? '我每次都吃這個' : '應該是這個啦', 342, 54, 17, '#a07b8a');
        want.forEach((q, i) => {
          const x = 342 + (i - (want.length - 1) / 2) * 78;
          p.at(x, 94, () => topping(p, q), 1.1);
          p.text(rules.tops[q]!, x, 138, 20);
        });
      }
    }
    if (g) {
      p.box(494, 50, 122, 18, 9, '#fff');
      p.box(496, 52, (118 * Math.max(0, g.left)) / g.max, 14, 7, g.left < 4 ? '#ff5d73' : '#6cc46a', 0);
      p.label(g.say ? '新客人' : '熟客', 555, 92, 22, g.say ? '#c2410c' : O);
    }
    rules.tops.forEach((name, i) => {
      const b = rules.topAt(i);
      const on = s.bowl.includes(i);
      p.box(b.x, b.y, b.w, b.h, 16, on ? '#ffd23f' : '#fff', on ? 5 : 3);
      p.at(b.x + 52, b.y + 30, () => topping(p, i), 1);
      p.text(name, b.x + 52, b.y + 61, 17);
      p.text(i + 1, b.x + 13, b.y + 15, 13, '#b39aa6');
    });
    /* 碗 */
    p.poly([388, 262, 600, 262, 576, 330, 540, 346, 448, 346, 412, 330], '#fff', 5);
    p.oval(494, 262, 106, 36, '#d9a066', 5);
    p.oval(494, 260, 92, 28, '#fff6e2', 0);
    s.bowl.forEach((q, i) => p.at(494 + (i - (s.bowl.length - 1) / 2) * 46, 258, () => topping(p, q), 1));
    p.button({ id: 'clear', label: '重來', ...rules.CLEAR }, false, !s.bowl.length);
    p.button({ id: 'serve', label: '端給客人', ...rules.SERVE }, s.bowl.length > 0);
  },
});
