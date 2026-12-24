import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  status: (s) => `${heartText(s.hearts, 5)}　第 ${s.batch} 鍋${s.combo > 5 ? `，連續 ${s.combo} 下` : ''}`,
  end: (s) => ['油鍋關火', `炸到第 ${s.batch} 鍋，拿到 ${s.score} 分。${s.score > 700 ? '隔壁攤也被香味吸引過來。' : '扁掉的那幾顆自己吃掉就好。'}`],
  draw(p, s, _art, clock) {
    p.bg('#ff9f7a');
    for (let i = 0; i < 9; i++) p.box(i * 80 - 40, 0, 40, 480, 0, '#ffab89', 0);
    p.box(20, 226, 60, 26, 10, '#5b5470', 5);
    p.box(560, 226, 60, 26, 10, '#5b5470', 5);
    p.oval(320, 262, 268, 186, '#7f86a8', 6);
    p.oval(320, 256, 240, 162, '#f2b542', 5);
    p.oval(320, 256, 216, 142, '#ffc95c', 0);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const d = 40 + ((i * 37) % 160);
      p.ball(320 + Math.cos(a) * d * 1.2, 256 + Math.sin(a) * d * 0.8, 3 + ((clock * 6 + i) % 4), '#ffe9a8', 0);
    }
    s.size.forEach((size, i) => {
      const { x, y } = rules.ball(i);
      const r = 27 + size * 8;
      const next = s.notes.find((n) => !n.done && n.ball === i);
      const left = next ? next.at - s.t : 9;
      p.oval(x + 3, y + 8, r, r * 0.92, '#d99a2e80', 0);
      p.oval(x, y, r, r * (size > 1 ? 1 : 0.86), i % 2 ? '#c99aec' : '#ffb347', 4);
      p.oval(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.14, '#ffffffa0', 0, -0.5);
      if (size > 1) p.face(x, y, 1.2);
      if (!s.rest && left < rules.LEAD && left > -rules.WINDOW) {
        const ring = r + 4 + Math.max(0, left) * 62;
        const now = Math.abs(left) < 0.11;
        p.arc(x, y, ring, 0, 7, O, now ? 10 : 8);
        p.arc(x, y, ring, 0, 7, now ? '#7ddc9a' : '#fff', now ? 6 : 4);
      }
    });
    if (s.press > 0) {
      const due = s.notes.filter((n) => n.done).at(-1);
      const at = rules.ball(due?.ball ?? 4);
      p.line([at.x + 60, at.y - 100, at.x + 10, at.y - 10], O, 16);
      p.line([at.x + 60, at.y - 100, at.x + 10, at.y - 10], '#dfe6f0', 9);
    }
    p.label('圈圈縮到跟球一樣大時，壓下去', 320, 462, 20);
    p.label('空白鍵會自動對準', 320, 24, 15);
  },
});
