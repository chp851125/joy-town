import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import { tray } from '../../game-kit/tray';
import { CX, CY, order, R, ring, rules, type State } from './logic';

export const tall = true;
const { PI, sin, cos } = Math;
export default tray<State, 'cat'>(rules, {
  bg: '#f0c9a0',
  panel: '#ffe9d6',
  art: { cat: guests[0]! },
  info: (s) => [['你剩', s.left[0]], ['貓剩', s.left[1]], ['第', `${s.rounds} 輪`]],
  extra(p, s, art) {
    art.cat(0, -14, 1.15);
    p.label(s.who ? '換貓射' : '換你射', 0, 48, 24);
  },
  status: (s) => (s.who ? '貓在瞄準' : `按住瞄準，穩下來就放開（還有 ${3 - s.darts.length} 支）`),
  end: (s) => (s.won ? ['剛好扣到 0', `${s.rounds} 輪贏了貓，一輪最多 ${s.high} 分。貓說牠是故意的。`] : ['貓先扣到 0', `你還剩 ${s.left[0]} 分，一輪最多 ${s.high} 分。貓把飛鏢推下桌子。`]),
  draw(p, s) {
    const { ctx } = p;
    for (let i = 0; i < 8; i++) p.line([i * 68, 0, i * 68, 480], '#e3b78a', 4);
    p.ball(CX, CY, R + 30, '#4a3f55', 5);
    const slice = (i: number, from: number, to: number, fill: string) => {
      const a = (i / 20) * PI * 2 - PI / 2;
      ctx.beginPath();
      ctx.arc(CX, CY, to, a - PI / 20, a + PI / 20);
      ctx.arc(CX, CY, from, a + PI / 20, a - PI / 20, true);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    order.forEach((n, i) => {
      const [plain, hot] = i % 2 ? ['#fff3dc', '#5cc48a'] : ['#8a6f86', '#ff7f86'];
      slice(i, ring.outer, R, plain);
      slice(i, ring.t1, ring.t2, hot);
      slice(i, ring.d1, ring.d2, hot);
      const a = (i / 20) * PI * 2;
      p.text(n, CX + sin(a) * (R + 15), CY - cos(a) * (R + 15) + 1, 19, '#fff');
    });
    for (const q of [R, ring.d1, ring.t2, ring.t1]) p.arc(CX, CY, q, 0, PI * 2, O, 2);
    p.ball(CX, CY, ring.outer, '#5cc48a', 2.5);
    p.ball(CX, CY, ring.bull, '#ff5d73', 2.5);
    for (const d of s.darts) {
      p.line([d.x, d.y, d.x + 9, d.y + 21], '#e6ebf3', 4);
      p.line([d.x + 9, d.y + 21, d.x + 16, d.y + 37], O, 8);
      p.line([d.x + 9, d.y + 21, d.x + 16, d.y + 37], s.who ? '#ffb35c' : '#6fc9f5', 4);
      p.poly([d.x + 15, d.y + 32, d.x + 30, d.y + 40, d.x + 25, d.y + 54, d.x + 12, d.y + 45], s.who ? '#ffb35c' : '#6fc9f5', 3);
      p.ball(d.x, d.y, 3, O, 0);
    }
    if (s.who || s.wait) return;
    const { x, y } = s.aim;
    for (const [color, w] of [['#fff', 8], ['#2f6fd9', 4]] as const) {
      p.arc(x, y, 17, 0, PI * 2, color, w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.line([x + dx * 11, y + dy * 11, x + dx * 25, y + dy * 25], color, w);
    }
    p.ball(x, y, 3, '#2f6fd9', 0);
  },
});
