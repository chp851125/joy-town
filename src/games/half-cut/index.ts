import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { ROUNDS, clip, rules, shapes, target, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#cfe8d8',
  panel: '#ffe3c9',
  info: (s) => [['第幾刀', `${s.round + 1}／${ROUNDS}`], ['最準', s.best > 90 ? '還沒有' : `差 ${s.best.toFixed(1)}%`]],
  bar: (s) => s.round / ROUNDS,
  status: (s) => (target(s.round) === 0.5 ? '畫一條線切下去，兩邊要一樣大' : '這次要切成一比二'),
  end: (s) => [s.score >= 900 ? '人體天平' : s.score >= 700 ? '分得很公平' : '還是用秤的吧', `十刀平均差 ${(s.total / ROUNDS).toFixed(1)}%，神之一刀 ${s.perfect} 次。`],
  extra(p, s) {
    const half = target(s.round) === 0.5;
    p.box(-68, -44, 136, 88, 18, '#fffdf8', 4);
    p.text('切成', 0, -20, 17, '#8a6f86');
    p.text(half ? '1 : 1' : '1 : 2', 0, 14, 36, half ? '#3f9f5f' : '#d9506a');
  },
  draw(p, s, hand, clock) {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) p.box(i * 40, j * 40, 40, 40, 0, '#c2dfcd', 0);
    p.oval(246, 256, 214, 208, '#5b3a4828', 0);
    p.ball(240, 240, 210, '#f0c48a', 5);
    p.ball(240, 240, 192, '#e8b678', 0);
    for (let i = -3; i <= 3; i++) p.line([240 - Math.sqrt(1 - (i / 4) ** 2) * 180, 240 + i * 46, 240 + Math.sqrt(1 - (i / 4) ** 2) * 180, 240 + i * 46], '#dba968', 3);
    const kind = shapes[s.order[s.round]!]!;
    const c = s.cut;
    if (!c) {
      p.poly(s.points, kind.fill, 5);
      p.label(kind.name, 240, 456, 22);
      if (s.from) {
        p.line([s.from.x, s.from.y, hand.x, hand.y], O, 7);
        p.line([s.from.x, s.from.y, hand.x, hand.y], '#fff', 3.5);
        const a = Math.atan2(hand.y - s.from.y, hand.x - s.from.x);
        p.at(hand.x, hand.y, () => { p.box(4, -9, 34, 18, 7, '#ff7f96', 3); p.poly([4, -10, -44, -10, -56, 8, 4, 10], '#eef3f8', 3); }, 1, a + Math.PI);
      } else p.arc(240, 240, 176, clock % 6.28, (clock % 6.28) + 0.6, '#ffffff90', 5);
      return;
    }
    const gap = Math.min(1, (2.3 - s.wait) * 3) * 13;
    const long = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const [nx, ny] = [-(c.b.y - c.a.y) / long, (c.b.x - c.a.x) / long];
    for (const keep of [1, -1] as const) {
      const part = clip(s.points, c.a, c.b, keep);
      const share = keep > 0 ? c.one : 1 - c.one;
      p.at(nx * gap * keep, ny * gap * keep, () => {
        p.poly(part, kind.fill, 5);
        const n = part.length / 2;
        const [x, y] = part.reduce(([a, b], v, i) => (i % 2 ? [a!, b! + v / n] : [a! + v / n, b!]), [0, 0]);
        p.label(`${(share * 100).toFixed(1)}%`, x!, y!, 27);
      });
    }
  },
});
