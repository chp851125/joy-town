import { curly } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { ROOM } = rules;
const thing = (p: Pen, i: number) => {
  if (i === 0) { p.arc(-10, 0, 8, 0, 6.3, O, 9); p.arc(-10, 0, 8, 0, 6.3, '#ffd23f', 4); p.line([-1, 0, 19, 0, 19, 8], O, 8); p.line([-1, 0, 19, 0, 19, 8], '#ffd23f', 4); }
  if (i === 1) { p.oval(0, 9, 25, 8, '#e8c08a', 3); p.ball(0, -2, 13, '#e8c08a', 3); p.line([-13, 4, 13, 4], '#ff6f86', 5); }
  if (i === 2) { p.poly([-22, 2, -14, -13, 0, -19, 14, -13, 22, 2], '#8fc7ff', 3); p.line([0, 2, 0, 18, 7, 18], O, 3.5); }
  if (i === 3) { p.poly([-9, -20, 7, -20, 7, 4, 20, 10, 16, 19, -5, 17, -9, 8], '#b9e8a8', 3); p.line([-8, -12, 6, -12], '#fff', 4); }
  if (i === 4) { p.box(-11, -20, 22, 40, 5, '#5b5470', 3); p.box(-8, -14, 16, 25, 2, '#a9dcf5', 0); }
  if (i === 5) { p.box(-20, -14, 40, 29, 6, '#c98f60', 3); p.box(6, -5, 16, 11, 4, '#ffd23f', 2.5); }
  if (i === 6) { p.ball(-11, 0, 9, '#dff3ff', 3); p.ball(11, 0, 9, '#dff3ff', 3); p.line([-2, 0, 2, 0], O, 3); }
  if (i === 7) { p.box(-7, -2, 14, 21, 3, '#5b5470', 3); p.poly([-5, -2, -5, -13, 5, -19, 5, -2], '#e8304a', 3); }
  if (i === 8) { p.box(-10, -10, 20, 30, 6, '#7ddc9a', 3); p.box(-6, -20, 12, 10, 3, '#fff', 3); }
  if (i === 9) { p.box(-22, -12, 44, 12, 6, '#ff8fab', 3); p.box(5, -2, 13, 21, 3, '#ff8fab', 3); p.line([6, 12, 17, 12], '#fff', 3); }
  if (i === 10) { p.box(-21, -11, 42, 27, 6, '#6b6a8c', 3); p.box(-9, -18, 15, 8, 3, '#6b6a8c', 3); p.ball(0, 2, 9, '#dff3ff', 3); }
  if (i === 11) { p.box(-20, -11, 40, 22, 3, '#ffe27a', 3); p.line([7, -9, 7, 9], O, 2); p.star(-6, 0, 7, '#ff8f7a', 0); }
};
export default quick(rules, {
  art: { me: curly() },
  half: 72,
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，第 ${s.level} 次出門`,
  end: (s) => ['來不及了', `出門 ${s.level - 1} 次，拿錯 ${s.miss} 個。${s.level > 6 ? '捲捲決定開始收房間。' : '鑰匙其實一直在口袋裡。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffd6e2');
    p.box(ROOM.x - 8, ROOM.y - 8, ROOM.w + 16, ROOM.h + 16, 18, '#fff3e2', 5);
    p.box(ROOM.x + 80, ROOM.y + 90, 440, 170, 80, '#e6f3d8', 0);
    p.box(ROOM.x + 110, ROOM.y + 112, 380, 126, 60, '#d9ecc6', 0);
    for (const t of s.things) if (!t.found) p.at(t.x, t.y, () => thing(p, t.kind), t.size, t.turn);
    p.text('出門前要帶的東西', 320, 27, 23);
    s.list.forEach((kind, i) => {
      const x = 128 + i * 84;
      const got = s.got.includes(kind);
      p.box(x, 382, 78, 86, 14, got ? '#c9f0c4' : '#fff', 3.5);
      p.at(x + 39, 416, () => thing(p, kind), 1.05);
      p.text(got ? '✓' : rules.names[kind]!, x + 39, 452, 16);
    });
    art.me(62, 420 - (s.wait ? Math.abs(Math.sin(clock * 9)) * 14 : 0), 0.82);
    if (!s.wait) return;
    p.box(170, 160, 300, 90, 24, '#fffdf8', 5);
    p.text('都帶齊了，出門！', 320, 206, 28);
  },
});
