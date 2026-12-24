import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';

export const tints = ['#ff6b6b', '#5cb8f2', '#74cc78', '#ffd23f', '#b98af0', '#ffb3cc'];
/** 珠子上的圖案，顏色看不清楚時也分得出來：火、鹽粒、葉子、檸檬、葡萄、愛心 */
const mark = (p: Pen, kind: number) => {
  const { ctx } = p;
  const shape = (draw: () => void) => {
    ctx.beginPath();
    draw();
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = O;
    ctx.stroke();
  };
  if (kind === 0) shape(() => { ctx.moveTo(0, -13); ctx.quadraticCurveTo(12, -2, 8, 7); ctx.quadraticCurveTo(0, 14, -8, 7); ctx.quadraticCurveTo(-12, 0, -5, -5); ctx.quadraticCurveTo(-2, -2, 0, -13); });
  if (kind === 1) { p.poly([0, -11, 10, -5, 10, 6, 0, 12, -10, 6, -10, -5], '#fff', 2.2); p.line([-10, -5, 0, 1, 10, -5], O, 1.8); p.line([0, 1, 0, 12], O, 1.8); }
  if (kind === 2) { shape(() => { ctx.moveTo(-9, 9); ctx.quadraticCurveTo(-13, -8, 10, -10); ctx.quadraticCurveTo(12, 10, -9, 9); }); p.line([-8, 8, 4, -4], O, 2); }
  if (kind === 3) { p.oval(0, 0, 11, 8.5, '#fff', 2.2); p.poly([10, -3, 14, 0, 10, 3], '#fff', 2); p.arc(-2, 1, 5, 3.6, 5, O, 1.8); }
  if (kind === 4) for (const [x, y] of [[-5, -3], [5, -3], [0, 5]] as const) p.ball(x, y, 5, '#fff', 2.2);
  if (kind === 5) p.heart(0, 2, 1.1, '#fff');
};
/** 半徑 26 的珠子 */
export const paintOrb = (p: Pen, kind: number, plus = false, hidden = false) => {
  p.ball(0, 0, 25, hidden ? '#8a7f96' : tints[kind]!, 3);
  if (hidden) return p.text('？', 0, 1, 26, '#fff');
  p.oval(-9, -13, 8, 4, '#ffffff80', 0, -0.5);
  mark(p, kind);
  if (plus) p.star(15, -14, 9, '#fff6a8', 2);
};
