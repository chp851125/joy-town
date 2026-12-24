import { curlyHead } from '../../art/characters';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const sushi = (p: Pen, kind: number) => {
  if (kind === 4) {
    p.box(-18, -14, 36, 30, 8, '#4f6b57', 3);
    p.oval(0, -13, 18, 8, '#fff', 3);
    p.oval(0, -13, 8, 4, '#8fd07a', 0);
    return;
  }
  p.box(-20, -2, 40, 19, 9, '#fff', 3);
  if (kind === 0) { p.box(-24, -14, 48, 17, 8, '#ff9f6b', 3); for (const x of [-12, 0, 12]) p.line([x - 3, -10, x + 3, -2], '#ffd9c0', 3); }
  if (kind === 1) { p.box(-23, -15, 46, 17, 4, '#ffd95c', 3); p.box(-5, -16, 10, 34, 2, '#4f6b57', 2); }
  if (kind === 2) { p.box(-24, -14, 48, 17, 8, '#e8485a', 3); p.line([-14, -7, 14, -7], '#ff8a96', 3); }
  if (kind === 3) { p.box(-24, -13, 42, 16, 8, '#ffc9b0', 3); p.poly([16, -8, 28, -16, 28, 4], '#ff7a5c', 3); for (const x of [-12, -2, 8]) p.line([x, -12, x, -1], '#ff7a5c', 3); }
  if (kind === 5) { p.box(-20, -10, 40, 26, 9, '#4f6b57', 3); for (const [x, y] of [[-11, -11], [0, -13], [11, -11], [-5, -6], [6, -6]]) p.ball(x!, y!, 5.5, '#ff8a3c', 2); }
};
export default quick(rules, {
  art: { cook: curlyHead(), g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，吃飽 ${s.served} 位`,
  end: (s) => [s.hearts > 0 ? '打烊了' : '客人都走光了', `餵飽 ${s.served} 位客人。${s.served > 14 ? '捲捲把自己也捲進海苔裡了。' : '剩下的壽司還在轉。'}`],
  draw(p, s, art, clock) {
    const faces = [art.g0, art.g1, art.g2, art.g3, art.g4];
    p.bg('#ffe4c9');
    for (let i = 0; i < 6; i++) p.box(i * 112, 0, 100, 34, 0, i % 2 ? '#ff8a7a' : '#fff', 3);
    s.guests.forEach((g, i) => {
      const x = 110 + i * 210;
      p.box(x - 98, 48, 196, 214, 18, '#fff3e2', 3);
      if (!g) return p.text('空位', x, 160, 20, '#d9bfa8');
      faces[g.who]!(x, 212 + Math.sin(clock * 3 + i) * 2, 1.05);
      p.box(x - 86, 62, 172, 78, 16, '#fff', 3);
      g.want.forEach((kind, n) => p.at(x + (n - (g.want.length - 1) / 2) * 54, 96, () => sushi(p, kind), 0.9));
      const left = Math.max(0, g.patience / g.full);
      p.box(x - 70, 122, 140, 9, 4, '#eee', 0);
      if (left > 0.04) p.box(x - 70, 122, 140 * left, 9, 4, left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    });
    p.box(-10, 262, 660, 26, 0, '#e0a468', 4);
    p.box(-10, 288, 660, 92, 0, '#8a93b0', 4);
    for (let i = 0; i < 14; i++) p.arc(((i * 52 + clock * s.speed) % 728) - 44, 334, 40, -0.7, 0.7, '#a5aec8', 4);
    for (const q of s.plates) p.at(q.x, rules.BELT, () => {
      p.oval(0, 14, 40, 17, ['#ff9fb8', '#8fd0f2', '#ffe27a'][q.id % 3]!, 4);
      p.oval(0, 11, 28, 10, '#fff', 0);
      sushi(p, q.kind);
    });
    p.box(-10, 380, 660, 110, 0, '#e8b98a', 4);
    art.cook(78, 428, 0.95);
    p.text('看客人想吃什麼，點轉過去的盤子', 380, 420, 22);
    p.text('拿錯會少一顆心', 380, 450, 17);
  },
});
