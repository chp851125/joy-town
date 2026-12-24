import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { FOUL, LEFT, R, RIGHT, frames, rules, where, type Pin, type State } from './logic';

export const tall = true;
const pin = (p: Pen, i: Pin) => {
  if (i.gone || i.x < 90 || i.x > 390 || i.y < 0) return;
  p.at(i.x, i.y, () => {
    if (i.up) p.oval(2, 9, 9, 4, '#5b3a4840', 0);
    p.oval(0, 0, 8.5, 12, '#fffdf8', 2.5);
    p.oval(0, -14, 5.5, 7, '#fffdf8', 2.5);
    p.box(-4, -10, 8, 5, 1, '#fffdf8', 0);
    p.line([-5, -8, 5, -8], '#ff6f86', 2.5);
  }, 1, i.up ? 0 : 1.2 + i.a);
};
export default tray<State>(rules, {
  bg: '#6a5a9a',
  panel: '#e0d3f7',
  info: (s) => { const now = where(s.rolls); return [['第幾格', `${(now?.frame ?? 9) + 1}／10`], ['還站著', s.pins.filter((x) => x.up).length]]; },
  status: (s) => (s.mode === 'ready' ? '從球往上滑，滑成弧線球就會轉' : s.talk || '滾啊滾'),
  end: (s) => [s.score >= 200 ? '球館傳說' : s.score >= 130 ? '打得不錯' : '租鞋費還是要付', `十格打完，${s.score} 分。`],
  extra(p, s) {
    /* 計分表：兩排五格 */
    frames(s.rolls).forEach((f, i) => {
      const [x, y] = [-70 + (i % 5) * 28, -58 + Math.floor(i / 5) * 60];
      const now = where(s.rolls)?.frame === i;
      p.box(x, y, 27, 52, 4, now ? '#ffe9a8' : '#fffdf8', 2);
      p.text(f.balls.filter(Boolean).join(' '), x + 13.5, y + 14, f.balls.filter(Boolean).length > 2 ? 9 : 13);
      p.line([x + 2, y + 25, x + 25, y + 25], '#5b3a4850', 1.5);
      p.text(f.total ?? '', x + 13.5, y + 39, 13, '#c9567a');
    });
  },
  draw(p, s, _hand, clock) {
    for (const x of [30, 450]) for (let y = 0; y < 5; y++) p.star(x, 50 + y * 100, 14, '#8474b8', 0);
    p.box(LEFT - 34, -10, RIGHT - LEFT + 68, 500, 0, '#4a3f7d', 4);
    p.box(LEFT - 24, -10, 22, 500, 0, '#8a82b0', 2);
    p.box(RIGHT + 2, -10, 22, 500, 0, '#8a82b0', 2);
    p.box(LEFT, -10, RIGHT - LEFT, 500, 0, '#ffdca8', 3);
    for (let i = 1; i < 8; i++) p.line([LEFT + i * 22, 0, LEFT + i * 22, 480], '#f0c48a', 2);
    for (let i = -2; i <= 2; i++) p.poly([240 + i * 34, 256 + Math.abs(i) * 16, 246 + i * 34, 272 + Math.abs(i) * 16, 234 + i * 34, 272 + Math.abs(i) * 16], '#d98a5a', 0);
    p.line([LEFT, FOUL, RIGHT, FOUL], '#ff6f86', 5);
    p.box(LEFT - 34, -14, RIGHT - LEFT + 68, 26, 0, '#3a3060', 3);
    const b = s.ball;
    [...s.pins].sort((x, y) => x.y - y.y).forEach((i) => i.y < b.y && pin(p, i));
    if (b.y > -20) {
      const turn = s.mode === 'roll' ? clock * 14 : 0;
      p.oval(b.x + 3, b.y + 7, R, R * 0.7, '#5b3a4840', 0);
      p.ball(b.x, b.y, R, '#6fc9f5', 3.5);
      p.at(b.x, b.y, () => [[-4, -6], [3, -7], [0, 0]].forEach(([x, y]) => p.ball(x!, y!, 2.4, O, 0)), 1, turn);
    }
    s.pins.forEach((i) => i.y >= b.y && pin(p, i));
    if (s.mode === 'ready') {
      if (s.path && s.path.length > 1) p.line([b.x, b.y, ...s.path.slice(1).flatMap((q) => [b.x + q.x - s.path![0]!.x, b.y + q.y - s.path![0]!.y])], '#ff7f96', 5);
      else {
        const k = (clock * 60) % 50;
        p.line([b.x - 9, b.y - 26 - k * 0.5, b.x, b.y - 36 - k * 0.5, b.x + 9, b.y - 26 - k * 0.5], '#ff7f96', 5);
      }
    }
  },
});
