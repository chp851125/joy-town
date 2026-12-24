import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const { nails, tools, colors } = rules;
const fur = ['#ffc98a', '#fffaf6', '#d9b08a', '#a9dc9a', '#ffc9d9'];
const gem = (p: Pen, kind: number, x: number, y: number, s = 1) => {
  if (kind === 0) p.heart(x, y, 0.9 * s, '#fff');
  if (kind === 1) p.star(x, y, 12 * s, '#fff', 2.5 * s);
  if (kind === 2) for (let i = 0; i < 3; i++) p.ball(x, y + (i - 1) * 10 * s, 4.4 * s, '#fff', 2 * s);
};
/** 一隻手掌，指甲照 list 上色 */
const hand = (p: Pen, skin: string, list: rules.Nail[]) => {
  p.box(270, 260, 170, 160, 60, skin, 5);
  nails.forEach((q, i) => {
    const to = [286 + i * 32, 300] as const;
    p.line([q.x, q.y, ...to], O, q.r * 2 + 18);
  });
  nails.forEach((q, i) => p.line([q.x, q.y, 286 + i * 32, 300], skin, q.r * 2 + 8));
  p.box(276, 272, 158, 146, 54, skin, 0);
  nails.forEach((q, i) => {
    const nail = list[i]!;
    p.oval(q.x, q.y, q.r - 3, q.r + 3, nail.color < 0 ? '#ffffffa0' : colors[nail.color]!, 3.5, (i - 2) * 0.12);
    p.oval(q.x - 7, q.y - 8, 4, 7, '#ffffff90', 0, 0.4);
    gem(p, nail.gem, q.x, q.y + 2);
  });
};
export default quick(rules, {
  art: { cook: curlyHead(), g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，完成 ${s.made} 位`,
  end: (s) => [s.hearts > 0 ? '美甲店休息了' : '預約本空了', `做好 ${s.made} 位客人的指甲。貓客人回去之後，還是抓了沙發。`],
  draw(p, s, art, clock) {
    p.bg('#fde3f0');
    for (let i = 0; i < 40; i++) p.ball(30 + (i % 8) * 82 + (Math.floor(i / 8) % 2) * 40, 30 + Math.floor(i / 8) * 78, 5, '#fbd0e4', 0);
    p.box(-10, 372, 660, 130, 0, '#f3b8cf', 4);
    /* 樣本卡 */
    p.box(16, 22, 164, 196, 16, '#fffdf8', 4);
    p.text('樣本', 98, 42, 17);
    p.at(-52, 30, () => hand(p, '#fff3e6', s.want), 0.43);
    const { skin, tilt } = { skin: fur[s.guest]!, tilt: s.wait > 0 ? Math.sin(clock * 16) * 0.12 : 0 };
    hand(p, skin, s.got);
    ([art.g0, art.g1, art.g2, art.g3, art.g4] as const)[s.guest]!(568, 118, 1.35, tilt);
    p.box(516, 178, 106, 16, 8, '#fff', 3);
    p.box(519, 181, 100 * Math.max(0, s.patience / s.most), 10, 5, s.patience > 6 ? '#7ddc9a' : '#ff7f7f', 0);
    art.cook(80, 312, 1.1);
    tools.forEach((b, i) => {
      const on = s.tool === i;
      p.box(b.x, b.y - (on ? 8 : 0), b.w, b.h, 14, on ? '#fff' : '#ffffffb0', on ? 5 : 3);
      const [x, y] = [b.x + b.w / 2, b.y + 30 - (on ? 8 : 0)];
      if (i < 5) { p.box(x - 7, y - 24, 14, 20, 4, '#5b4a66', 2.5); p.box(x - 16, y - 6, 32, 28, 8, colors[i]!, 3); }
      else { p.ball(x, y, 22, '#d9a0c4', 0); gem(p, i - 5, x, y, 1.1); }
    });
    if (!s.made && s.got.every((q) => q.color < 0)) p.label('先選下面的顏色，再點指甲', 350, 392, 18);
  },
});
