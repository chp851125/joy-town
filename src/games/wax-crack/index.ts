import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { CX, CY, left, rules, toys, type State } from './logic';

export const tall = true;
const wax = ['#fff3f7', '#ffe9b8', '#d9ecff', '#e9d9ff', '#d5f5dc'];
/** 原點是中間，大小要剛好塞在蠟裡 */
const soft: ((p: Pen) => void)[] = [
  (p) => (p.oval(0, 10, 150, 136, '#fffdf8', 5), p.oval(0, 44, 66, 52, '#ff9fb0', 4), [[-84, -20], [-32, -66], [32, -66], [84, -20]].forEach(([x, y]) => p.oval(x!, y!, 24, 30, '#ff9fb0', 4))),
  (p) => (p.oval(0, 6, 146, 140, '#ffb99a', 5), p.oval(30, 0, 100, 110, '#ff9f8a', 0), p.arc(60, -130, 170, 1.7, 2.7, '#e87f70', 6), p.oval(40, -128, 40, 16, '#7ddc9a', 4, -0.4), p.face(0, 40, 2.6)),
  (p) => (p.ball(-92, -92, 40, '#c99a6b', 5), p.ball(92, -92, 40, '#c99a6b', 5), p.oval(0, 10, 150, 134, '#c99a6b', 5), p.oval(0, 52, 62, 44, '#f3dcc2', 0), p.face(0, 16, 3), p.oval(0, 34, 13, 9, O, 0)),
  (p) => (p.box(-126, -110, 252, 236, 46, '#e0a468', 5), p.box(-106, -90, 212, 196, 34, '#fff3d6', 0), p.face(0, 6, 3), p.box(-30, -104, 60, 40, 8, '#ffe27a', 4)),
  (p) => (([-100, -50, 0, 50, 100].forEach((x) => p.ball(x, 104 - Math.abs(x) * 0.2, 30, '#ff7f8a', 5))), p.oval(0, -10, 134, 122, '#ff7f8a', 5), p.box(-110, 60, 220, 40, 20, '#ff7f8a', 0), p.face(0, -10, 3, 'flat'), p.oval(0, 30, 18, 14, '#ffb0b8', 4)),
];
export default tray<State>(rules, {
  bg: '#cfc3f2',
  panel: '#b9a9ea',
  info: (s) => [['第幾個', `${s.toy + 1}／${toys.length}`], ['蠟片', left(s)], ['最多', `${s.best} 片`]],
  bar: (s) => 1 - left(s) / s.shards.length,
  status: (s) => (left(s) ? '按下去、滑過去，一次弄掉越多片分數越高' : `剝光了，再捏 ${Math.max(0, 8 - s.free)} 下`),
  end: (s) => ['五個都捏完了', `一次最多剝掉 ${s.best} 片。地上的蠟請自己掃。`],
  extra(p, s) {
    p.box(-62, -50, 124, 100, 20, '#ffffff70', 0);
    p.at(0, 0, () => soft[Math.min(s.toy + 1, 4)]!(p), 0.27);
    p.label(s.toy < 4 ? '下一個' : '最後一個', 0, 66, 15);
  },
  draw(p, s) {
    const { ctx } = p;
    p.oval(240, 432, 170, 22, '#a898dc', 0);
    /* 往按下去的地方壓扁 */
    const q = s.squash * 0.13;
    const lean = (s.at.x - CX) * 0.0006 * s.squash;
    ctx.save();
    ctx.translate(CX, CY + 160);
    ctx.transform(1 + q, 0, lean, 1 - q, 0, 0);
    ctx.translate(-CX, -CY - 160);
    p.at(CX, CY, () => soft[s.toy]!(p));
    if (!left(s) && s.squash > 0) p.oval(s.at.x, s.at.y, 34 * s.squash, 26 * s.squash, '#5b3a4822', 0);
    for (const x of s.shards) {
      if (x.hits >= 2) continue;
      p.poly(x.shape, x.hits ? '#fff' : wax[s.toy]!, x.hits ? 3 : 0);
      if (!x.hits) {
        ctx.strokeStyle = wax[s.toy]!;
        ctx.lineWidth = 2;
        ctx.stroke();
        continue;
      }
      p.line([x.x - 9, x.y - 5, x.x, x.y, x.x + 3, x.y + 9], '#5b3a4866', 2);
      p.line([x.x, x.y, x.x + 9, x.y - 7], '#5b3a4866', 2);
    }
    if (left(s)) p.arc(CX, CY, 140, 3.6, 4.4, '#ffffffc0', 12);
    ctx.restore();
    for (const x of s.shards) if (x.hits >= 2 && x.fall < 1.5) {
      let [mx, my] = [0, 0];
      for (let i = 0; i < x.shape.length; i += 2) (mx += x.shape[i]!), (my += x.shape[i + 1]!);
      const n = x.shape.length / 2;
      p.at(x.x, x.y, () => p.poly(x.shape.map((v, i) => v - (i % 2 ? my / n : mx / n)), wax[s.toy]!, 3), 1, x.turn * x.fall);
    }
  },
});
