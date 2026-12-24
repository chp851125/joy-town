import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { CELL, LEVELS, SMALL, fits, origin, rules, type Piece, type State } from './logic';

export const tall = true;
const base = ['#fffdf8', '#ffd23f', '#ff8f6b', '#8fd07a', '#ff9fb8', '#c98f5a', '#a98ad6', '#ffb35c'];
/** 每種配菜一格的花樣 */
const topping: ((p: Pen, odd: boolean) => void)[] = [
  (p, odd) => (odd ? p.box(-7, -7, 14, 14, 3, '#4a4358', 0) : [[-9, -6], [2, -10], [8, 4], [-6, 8], [3, 1]].forEach(([x, y]) => p.oval(x!, y!, 3, 1.8, '#dcd6c8', 0, 0.5))),
  (p) => (p.arc(0, 0, 9, 0.4, 5.2, '#e8a91f', 3), p.arc(1, 0, 4, 0, 4.6, '#e8a91f', 3)),
  (p) => (p.line([-9, -6, 9, -6], '#fff3d6', 3.5), p.line([-9, 5, 9, 5], '#fff3d6', 3.5)),
  (p) => (p.ball(-5, -4, 6, '#5fae4e', 0), p.ball(5, -3, 6, '#5fae4e', 0), p.ball(0, 5, 6, '#5fae4e', 0)),
  (p) => (p.arc(0, 0, 8, 0, 5, '#fff', 4)),
  (p) => ([[-7, -7], [6, -5], [-3, 6], [8, 8]].forEach(([x, y]) => p.ball(x!, y!, 2, '#fff3d6', 0))),
  (p) => (p.ball(-5, 0, 5, '#7f5fb5', 0), p.ball(6, -4, 5, '#7f5fb5', 0), p.ball(4, 7, 5, '#7f5fb5', 0)),
  (p) => (p.line([-8, 8, 0, -8, 8, 8], '#e07f2f', 4)),
];
const draw = (p: Pen, q: Piece, size: number) => {
  const has = (x: number, y: number) => q.cells.some((c) => c[0] === x && c[1] === y);
  /* 先畫外框再填色，格子之間就不會有線 */
  for (const [pad, color] of [[1.5, O], [-2, base[q.food]!]] as const) for (const [x, y] of q.cells) {
    p.box(x * size - pad, y * size - pad, size + pad * 2, size + pad * 2, 8 * (size / CELL), color, 0);
    if (has(x + 1, y)) p.box(x * size + size / 2, y * size - pad, size, size + pad * 2, 0, color, 0);
    if (has(x, y + 1)) p.box(x * size - pad, y * size + size / 2, size + pad * 2, size, 0, color, 0);
    if (has(x + 1, y) && has(x, y + 1) && has(x + 1, y + 1)) p.box(x * size + size / 2, y * size + size / 2, size, size, 0, color, 0);
  }
  for (const [x, y] of q.cells) p.at((x + 0.5) * size, (y + 0.5) * size, () => topping[q.food]!(p, (x + y) % 2 > 0), size / CELL);
};
export default tray<State>(rules, {
  bg: '#c9efe4',
  panel: '#a5e0cf',
  tools: () => [{ label: '全部拿出來', icon: (p: Pen) => (p.arc(0, 2, 11, -2.6, 2.2, O, 4.5), p.poly([-18, -4, -4, -4, -11, 8], O, 0)) }],
  info: (s) => [['便當', `${s.level + 1}／${LEVELS.length}`], ['還沒放', s.pieces.filter((q) => q.at < 0).length]],
  bar: (s) => s.board.filter((x) => x >= 0).length / s.walls.filter((x) => !x).length,
  status: () => '把配菜拖進便當盒，剛好填滿',
  end: (s) => ['八個便當都裝好了', `一共搬了 ${s.moves} 次配菜。蓋子蓋得起來，完美。`],
  draw(p, s) {
    const o = origin(s);
    p.box(o.x - 16, o.y - 16, s.w * CELL + 32, s.h * CELL + 32, 26, '#d9475c', 5);
    p.box(o.x - 5, o.y - 5, s.w * CELL + 10, s.h * CELL + 10, 14, '#5b3a48', 0);
    for (let i = 0; i < s.w * s.h; i++) {
      const [x, y] = [o.x + (i % s.w) * CELL, o.y + Math.floor(i / s.w) * CELL];
      p.box(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 7, s.walls[i] ? '#d9475c' : '#8a6070', 0);
      /* 不能放的地方放一顆梅干 */
      if (s.walls[i]) p.ball(x + 22, y + 22, 11, '#ff8f9f', 3);
    }
    const held = s.pieces[s.grab];
    if (held) {
      const [x, y] = [Math.round((held.x - o.x) / CELL), Math.round((held.y - o.y) / CELL)];
      if (fits(s, held, x, y)) for (const [cx, cy] of held.cells) p.box(o.x + (x + cx) * CELL + 2, o.y + (y + cy) * CELL + 2, CELL - 4, CELL - 4, 8, '#ffffff70', 0);
    }
    p.box(6, 292, 468, 182, 20, '#f0c48f', 4);
    p.box(16, 302, 448, 162, 14, '#e5b378', 0);
    s.pieces.forEach((q, i) => i !== s.grab && p.at(q.x, q.y, () => draw(p, q, q.at < 0 ? CELL * SMALL : CELL)));
    if (held) p.at(held.x + 4, held.y + 6, () => { p.ctx.globalAlpha = 0.25; draw(p, held, CELL); p.ctx.globalAlpha = 1; }), p.at(held.x, held.y, () => draw(p, held, CELL));
    if (s.rest > 0) p.box(o.x - 16, o.y - 16 - Math.max(0, s.rest - 1.3) * 500, s.w * CELL + 32, s.h * CELL + 32, 26, '#ff7f8fd0', 5), p.face(240, 148 - Math.max(0, s.rest - 1.3) * 500, 3);
  },
});
