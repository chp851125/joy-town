import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { charts, place } = rules;
const stitch = (p: Pen, x: number, y: number, c: number, color: string) => {
  p.box(x - c / 2, y - c / 2, c, c, 3, color, 0);
  p.line([x - c * 0.32, y - c * 0.28, x, y + c * 0.26, x + c * 0.32, y - c * 0.28], '#00000022', c * 0.16);
};
const yarn = (p: Pen, x: number, y: number, color: string, turn: number) => {
  p.ball(x, y, 38, color, 5);
  for (let i = 0; i < 4; i++) p.arc(x + Math.cos(turn + i * 1.6) * 14, y + Math.sin(turn + i * 1.6) * 14, 22, turn + i, turn + i + 1.7, '#00000022', 4);
};
export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `剩 ${Math.ceil(s.time)} 秒　${charts[s.chart]!.name}　織好 ${s.made} 件`,
  end: (s) => ['毛線用完了', `織好 ${s.made} 件，最多連續 ${s.best} 針沒出錯。${s.knots > 6 ? '打的結也算一種花樣。' : '這些毛線的來源，捲捲請大家不要問。'}`],
  draw(p, s, art) {
    const { w, h } = place(s.chart, 0);
    const { rows, color } = charts[s.chart]!;
    p.bg('#ffe6d6');
    p.box(-10, 390, 660, 110, 0, '#d9a878', 4);
    const c = Math.min(36, 250 / h);
    const [x0, y0] = [320 - (w * c) / 2 + c / 2, 352 - (h - 0.5) * c];
    /* 還沒織的是淡淡的圖，織好的有針目 */
    p.box(x0 - c / 2 - 8, y0 - c / 2 - 8, w * c + 16, h * c + 16, 10, '#fffaf2', 4);
    for (let i = 0; i < w * h; i++) {
      const q = place(s.chart, i);
      const on = rows[q.y]![q.x] === '#';
      const [x, y] = [x0 + q.x * c, y0 + q.y * c];
      if (i < s.at) stitch(p, x, y, c, on ? color : '#fff3dc');
      else if (on) { p.ctx.globalAlpha = 0.28; p.box(x - c / 2, y - c / 2, c, c, 3, color, 0); p.ctx.globalAlpha = 1; }
      if (i === s.at && s.wait <= 0) p.box(x - c / 2, y - c / 2, c, c, 5, '', 4);
    }
    if (s.at < w * h) {
      const q = place(s.chart, s.at);
      const [x, y] = [x0 + q.x * c, y0 + q.y * c - (s.swing ? 6 : 0)];
      for (const d of [-1, 1]) { p.line([x, y, x + d * 92, y - 66], O, 11); p.line([x, y, x + d * 92, y - 66], '#e8c08a', 5); p.ball(x + d * 92, y - 66, 9, '#ff8fab', 3); }
    }
    art.cook(556, 110, 1.3, s.wait > 0 && s.at < w * h ? 0.2 : 0);
    const next = s.at < w * h ? rules.want(s) : 0;
    for (const d of [-1, 1] as const) {
      const x = 320 + d * 210;
      p.box(x - 96, 396, 192, 74, 22, next === d ? '#ffd23f' : '#fff', next === d ? 6 : 4);
      yarn(p, x - 50, 432 - (s.side === d && s.swing ? 8 : 0), d > 0 ? color : '#fff3dc', s.at * 0.4);
      p.text(d > 0 ? '彩線 →' : '← 白線', x + 34, 434, 22);
    }
    /* 接下來十針 */
    p.box(24, 26, 296, 42, 14, '#fff', 4);
    for (let i = 0; i < 9 && s.at + i < w * h; i++) {
      const q = place(s.chart, s.at + i);
      p.ball(48 + i * 31, 47, i ? 10 : 14, rows[q.y]![q.x] === '#' ? color : '#fff3dc', i ? 2.5 : 4);
    }
  },
});
