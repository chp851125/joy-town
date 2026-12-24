import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const { POT } = rules;
const bit: ((p: Pen) => void)[] = [
  (p) => { p.ball(0, 0, 25, '#fff3d6', 4); p.arc(0, 0, 16, 0, 7, '#ecd3a0', 3); p.line([-8, 0, 8, 0], '#ecd3a0', 3); },
  (p) => { p.ball(0, 0, 21, '#d9b8a8', 4); p.ball(-6, -7, 5, '#fff', 0); for (const [x, y] of [[8, 4], [-4, 9], [4, -6]] as const) p.ball(x, y, 2, '#a88474', 0); },
  (p) => { p.box(-29, -11, 58, 22, 11, '#d98f4a', 4); p.line([-16, -4, 14, -4], '#f0b878', 4); },
  (p) => { p.box(-24, -18, 48, 36, 5, '#5d4256', 4); for (let i = 0; i < 9; i++) p.oval(-16 + (i % 3) * 15, -10 + Math.floor(i / 3) * 10, 4, 2.4, '#8f7088', 0, i); },
  (p) => { p.box(-24, -19, 48, 38, 12, '#ffd23f', 4); for (let i = 0; i < 12; i++) p.ball(-15 + (i % 4) * 10, -11 + Math.floor(i / 4) * 11, 4, '#ffe88a', 1); },
  (p) => { p.box(-28, -17, 56, 34, 15, '#c9e89a', 4); p.line([-18, -8, -4, 8], '#9ccb6b', 3); p.line([4, -12, 14, 10], '#9ccb6b', 3); p.box(-5, -18, 9, 36, 3, '#8a6a4a', 2.5); },
];
export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，串好 ${s.made} 串`,
  end: (s) => [s.hearts > 0 ? '湯賣光了' : '客人去買泡麵了', `串好 ${s.made} 串。捲捲站在鍋子旁邊，頭毛已經蒸到全直。`],
  draw(p, s, art, clock) {
    p.bg('#4d4673');
    for (let i = 0; i < 5; i++) { p.line([60 + i * 130, 0, 60 + i * 130, 22], O, 3); p.oval(60 + i * 130, 40, 24, 19, '#ff9f5a', 4); }
    p.oval(POT.x, POT.y + 14, POT.rx + 26, POT.ry + 30, '#8a93b0', 6);
    p.oval(POT.x, POT.y, POT.rx + 18, POT.ry + 20, '#c9d2e0', 5);
    p.oval(POT.x, POT.y, POT.rx + 6, POT.ry + 8, '#e8b05c', 4);
    for (let i = 0; i < 6; i++) p.arc(POT.x + Math.sin(i * 2.3) * 180, POT.y + Math.cos(i * 1.9) * 76, 12 + ((clock * 14 + i * 7) % 22), 0, 7, '#f7d08a', 2.5);
    const want = s.want[s.got.length];
    for (const b of [...s.bits].sort((a, c) => a.y - c.y)) {
      const up = Math.sin(b.sink);
      p.ctx.globalAlpha = rules.isUp(b) ? 1 : 0.35;
      p.at(b.x, b.y - up * 3, () => bit[b.kind]!(p), rules.isUp(b) ? 1.12 : 0.9, Math.sin(b.sink * 0.6 + b.id) * 0.4);
      p.ctx.globalAlpha = 1;
    }
    /* 單子和串好的 */
    p.box(16, 62, 420, 66, 16, '#fffdf8', 4);
    p.line([34, 95, 410, 95], '#c98f5a', 7);
    s.want.forEach((k, i) => {
      const x = 72 + i * 76;
      p.ctx.globalAlpha = i < s.got.length ? 1 : 0.45;
      p.at(x, 95, () => bit[k]!(p), 0.92);
      p.ctx.globalAlpha = 1;
      if (i === s.got.length && want !== undefined) p.arc(x, 95, 34, 0, 7, '#ff5d73', 4);
    });
    p.box(16, 134, 420, 14, 7, '#fff', 3);
    p.box(19, 137, 414 * Math.max(0, s.patience / s.most), 8, 4, s.patience > 4 ? '#7ddc9a' : '#ff7f7f', 0);
    art.cook(560, 110, 1.3, Math.sin(clock * 4) * 0.05);
  },
});
