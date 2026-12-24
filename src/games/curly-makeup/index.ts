import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import type { Sprite } from '../../game-kit/types';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const deco = (p: Pen, i: number) => {
  if (i === 0) { p.poly([0, 0, -20, -13, -20, 13], '#ff6f86', 3); p.poly([0, 0, 20, -13, 20, 13], '#ff6f86', 3); p.ball(0, 0, 6, '#ffb3c8', 3); }
  if (i === 1) { for (let n = 0; n < 5; n++) p.ball(Math.cos(n * 1.257) * 11, Math.sin(n * 1.257) * 11, 8, '#fff', 2.5); p.ball(0, 0, 7, '#ffd23f', 2.5); }
  if (i === 2) p.star(0, 0, 18);
  if (i === 3) { p.poly([-19, 12, -21, -11, -9, 0, 0, -16, 9, 0, 21, -11, 19, 12], '#ffd23f', 3); p.ball(0, 6, 3.5, '#ff6f86', 0); }
};
const colors = rules.parts.map((x) => x.options as readonly string[]);
const face = (p: Pen, head: Sprite, x: number, y: number, look: number[]) => p.at(x, y, () => {
  head(0, 0);
  const [eye, cheek, lip, hair] = look as [number, number, number, number];
  if (eye >= 0) for (const d of [-9, 9]) { p.oval(d, 0.5, 6.5, 3.6, colors[0]![eye]!, 0); p.line([d - 5, 3, d + 5, 3], O, 1.6); }
  if (cheek >= 0) for (const d of [-15, 15]) p.oval(d, 14, 6, 4, colors[1]![cheek]!, 0);
  if (lip >= 0) p.oval(0, 19.5, 5, 3, colors[2]![lip]!, 1.4);
  if (hair >= 0) p.at(12, -27, () => deco(p, hair), 0.7, 0.25);
}, 3);
export default quick(rules, {
  art: { me: curlyHead() },
  status: (s) => `第 ${Math.min(rules.ROUNDS, s.round + 1)}／${rules.ROUNDS} 位，剩 ${Math.max(0, Math.ceil(s.t))} 秒`,
  end: (s) => ['化妝箱收好了', `拿到 ${s.score} 分。${s.score > 560 ? '捲捲照了十分鐘鏡子。' : '捲捲說這叫個人風格。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffdbe6');
    for (let i = 0; i < 12; i++) p.ball((i * 173) % 640, (i * 97) % 480, 22, '#ffe6ee', 0);
    p.box(26, 36, 330, 400, 40, '#fff', 6);
    p.box(42, 52, 298, 368, 30, s.phase === 'look' ? '#fff0c4' : '#dff3ff', 3);
    face(p, art.me, 190, 250, s.phase === 'look' ? s.want : s.now);
    p.label(s.phase === 'look' ? '記住這個妝！' : s.phase === 'paint' ? '畫出一樣的' : '', 190, 88, 28, s.phase === 'look' ? '#ff5d73' : O);
    if (s.phase === 'show') {
      p.box(214, 296, 134, 130, 16, '#fff0c4', 4);
      p.at(281, 370, () => face(p, art.me, 0, 0, s.want), 0.42);
      p.text('原本', 281, 312, 15);
    }
    if (s.phase === 'look') {
      p.box(388, 150, 230, 130, 24, '#fff', 4);
      p.text('照片快收起來了', 503, 188, 21);
      p.text(Math.max(0, s.t).toFixed(1), 503, 236, 42, '#ff5d73');
      return;
    }
    rules.parts.forEach((part, row) => {
      p.text(part.name, 388, 52 + row * 80, 17, O, 'left');
      part.options.forEach((option, i) => {
        const b = rules.cell(row, i);
        const on = s.now[row] === i;
        p.box(b.x, b.y, b.w, b.h, 12, on ? '#ffe27a' : '#fff', on ? 5 : 3);
        if (row === 3) p.at(b.x + 27, b.y + 27, () => deco(p, i), 0.95);
        else p.ball(b.x + 27, b.y + 27, 17, option, 3);
      });
    });
    const ready = s.now.every((x) => x >= 0);
    p.button({ id: 'done', label: '畫好了', ...rules.done }, ready, !ready);
    if (ready && s.phase === 'paint') p.star(588, 427 + Math.sin(clock * 6) * 3, 12);
  },
});
