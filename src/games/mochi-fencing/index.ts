import { friends, mochi } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import type { Pen } from '../../game-kit/pen';
import * as rules from './logic';

const sword = (p: Pen, x: number, y: number, way: number, long: number) => {
  p.line([x, y, x + way * long, y - 4], O, 8);
  p.line([x, y, x + way * long, y - 4], '#e6edf5', 4);
  p.line([x + way * 4, y - 9, x + way * 4, y + 8], '#ffb02e', 6);
};
export default quick(rules, {
  art: { me: mochi(), a: friends[0]!, b: friends[1]!, c: friends[3]!, boss: friends[2]! },
  status: (s) => `${heartText(s.hearts)}　打倒 ${s.beaten} 位`,
  end: (s) => ['謝幕', `打倒 ${s.beaten} 位。${s.beaten > 35 ? '臨時演員說要加薪。' : '觀眾還沒坐熱。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffe0b0');
    p.ball(320, 130, 74, '#ffb98a', 0);
    p.poly([0, 330, 120, 200, 240, 300, 420, 180, 640, 320], '#f3c690', 0);
    p.box(-10, 322, 660, 170, 0, '#c98f60', 4);
    for (let y = 350; y < 480; y += 32) p.line([0, y, 640, y], '#b57a42', 3);
    for (const side of [0, 1]) p.box(side ? 580 : -10, -10, 70, 380, 10, '#d9455a', 4);
    p.box(-10, -10, 660, 44, 10, '#d9455a', 4);
    p.oval(320, 330, rules.REACH, 14, '#ffffff50', 0);
    for (const e of s.enemies) {
      const x = 320 + e.side * e.d;
      const lift = e.down ? (0.5 - e.down) * 260 : Math.abs(Math.sin(clock * 9 + e.d)) * 6;
      if (!e.down) sword(p, x - e.side * 30, 296 - lift, -e.side, 34);
      [art.a, art.b, art.c, art.boss][e.kind]!(x + (e.down ? e.side * (0.5 - e.down) * 240 : 0), 290 - lift, e.kind === 3 ? 1.35 : 1.05, e.down ? e.side * (0.5 - e.down) * 9 : 0);
      if (e.kind === 3 && !e.down) p.box(x - 32, 248 - lift, 64, 20, 9, '#8a93b0', 3.5);
    }
    art.me(320 + (s.swing ? s.face * 12 : 0), 286, 1.25, s.stun ? Math.sin(clock * 30) * 0.15 : 0);
    p.box(286, 254, 68, 10, 4, '#ff6f86', 3);
    sword(p, 320 + s.face * 38, 296, s.face, s.swing ? 86 : 44);
    if (s.beaten < 3) p.label('敵人走進亮圈再出手', 320, 430, 24);
  },
});
