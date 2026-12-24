import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import type { Pen } from '../../game-kit/pen';
import * as rules from './logic';

const wrap = ['#ff6f86', '#6fc9f5', '#ffd23f', '#7ddc9a'];
const gift = (p: Pen, x: number, y: number, color: number) => {
  p.box(x - 13, y - 13, 26, 26, 5, wrap[color]!, 3);
  p.line([x, y - 12, x, y + 12], '#fff', 4);
  p.line([x - 12, y, x + 12, y], '#fff', 4);
};
export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，送到 ${s.sent} 家，連續 ${s.streak}`,
  end: (s) => ['天亮了', `送到 ${s.sent} 家。${s.sent > 25 ? '每個煙囪都有空空的腳印。' : '剩下的禮物，空空說牠沒看到。'}`],
  draw(p, s, art, clock) {
    p.bg('#3f3e78');
    p.ball(540, 80, 36, '#ffe9a8', 0);
    for (let i = 0; i < 40; i++) p.ball((i * 97 + 20) % 640, (i * 53 + clock * 26) % 480, 2 + (i % 3), '#ffffffa0', 0);
    for (const h of s.houses) {
      const top = 440 - h.h;
      const c = rules.chimney(h);
      p.box(c.x - 21, c.y, 42, 70, 4, '#b5675a', 4);
      p.box(c.x - 27, c.y - 4, 54, 15, 5, '#fff', 4);
      p.box(h.x, top, h.w, h.h + 20, 6, ['#ffc4a8', '#c9dcf7', '#e6cdf5', '#cdebc4'][h.color]!, 4);
      p.poly([h.x - 14, top + 4, h.x + h.w / 2, top - 38, h.x + h.w + 14, top + 4], '#fff', 4);
      for (const x of [0.27, 0.73]) {
        const light = h.lit && !h.done;
        p.box(h.x + h.w * x - 15, top + 26, 30, 32, 5, light ? '#ffe27a' : h.done ? '#ffb3c8' : '#6b6a9c', 3.5);
        if (h.done) p.heart(h.x + h.w * x, top + 43, 0.6);
      }
    }
    p.box(-10, 436, 660, 60, 0, '#fff', 4);
    for (const g of s.gifts) gift(p, g.x, g.y, g.color);
    const y = rules.SKY + Math.sin(clock * 3) * 4;
    p.at(rules.ME, y, () => {
      p.oval(74, 2, 27, 17, '#c79a72', 4);
      p.ball(102, -12, 14, '#c79a72', 4);
      p.ball(114, -10, 5, '#ff5d73', 2);
      p.ball(104, -15, 2, O, 0);
      p.line([98, -25, 92, -42, 84, -38], O, 4);
      p.line([106, -25, 112, -42, 120, -38], O, 4);
      for (const x of [60, 86]) p.line([x, 16, x + Math.sin(clock * 9 + x) * 7, 32], O, 5);
      /* 一手拉韁繩，一手丟禮物 */
      const toss = s.gifts.some((g) => g.y < y + 70);
      p.line([18, -14, 56, 0], O, 3);
      art.me(-8, 26, 0.78, {
        a: toss ? [-40, 24] : [-36, -34 + Math.sin(clock * 5) * 4], b: [32, 12], front: true, r: toss ? -0.12 : 0,
        hold: () => {
          p.poly([-24, -36, 24, -36, -16, -74], '#ff5d73', 3.5);
          p.ball(-16, -74, 7, '#fff', 3);
          p.box(-27, -42, 54, 12, 6, '#fff', 3);
        },
      });
      p.poly([-46, -8, 36, -8, 28, 20, -34, 20], '#ff6f61', 4);
      p.line([-44, 28, 34, 28, 44, 20], '#ffd23f', 5);
    });
    if (s.time > rules.ROUND - 6) p.label('對準亮燈房子的煙囪丟下去', 320, 206, 23);
  },
});
