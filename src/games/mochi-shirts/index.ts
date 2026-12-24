import { mochi } from '../../art/characters';
import { candy, type Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const shirt = (p: Pen, color: string) => {
  p.poly([-15, -24, -42, -10, -34, 8, -22, 2, -22, 28, 22, 28, 22, 2, 34, 8, 42, -10, 15, -24, 0, -16], color, 3.5);
  p.star(0, 6, 8, '#fff', 0);
};
const pants = (p: Pen) => {
  p.poly([-24, -24, 24, -24, 30, 30, 7, 30, 0, -2, -7, 30, -30, 30], '#5b7fc7', 3.5);
  p.line([-22, -14, 22, -14], '#ffd23f', 4);
};
export default quick(rules, {
  art: { me: mochi() },
  status: (s) => `${heartText(s.hearts)}　穿了 ${s.score} 件`,
  end: (s) => ['穿不下了', `一共套了 ${s.score} 件汗衫。${s.score > 35 ? '現在比較像一顆線團。' : '麻糬本來是不穿衣服的。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffe27a');
    p.ball(560, 70, 50, '#ffb02e', 0);
    for (let i = 0; i < 3; i++) p.box(40 + i * 210, 190 + (i % 2) * 24, 130, 220, 10, ['#ffc9a8', '#ffb8a0', '#ffd9b0'][i]!, 0);
    p.line([0, 60, 210, 84, 430, 84, 640, 56], '#8a5f3a', 4);
    p.box(-10, 412, 660, 80, 0, '#e8b06e', 4);
    for (const c of s.list) p.at(c.x, c.y, () => (c.pants ? pants(p) : shirt(p, candy[c.color]!)), 1, Math.sin(c.y / 40 + c.sway) * 0.2);
    const fat = 1 + s.worn.length * 0.05;
    art.me(s.x, 374, 1.25, 0, fat, 1);
    s.worn.forEach((color, i) => p.box(s.x - 40 * fat, 382 + i * 2.5, 80 * fat, 13, 6, candy[color]!, 2.5));
    if (s.time < 4) p.label('汗衫用頭接，褲子要閃開', 320, 448 + Math.sin(clock * 3), 23);
  },
});
