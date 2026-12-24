import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { FLOOR, jets, L, LIMIT, machines, RIGHT, rules, UP, type Ring, type State } from './logic';

export const tall = true;
const tints = ['#ff5d73', '#ffd23f', '#7ddc9a', '#ff9a4a', '#c9a0f5'];
const shells = [['#ff8fab', '#ffb8ca'], ['#7fcf9a', '#aee6bf'], ['#8f9cf0', '#bcc5fa']] as const;
/** 圈圈分成後半和前半，柱子才會從中間穿過去 */
const arc = (p: Pen, r: Ring, from: number, to: number) => {
  for (const [color, w] of [[O, 11], [tints[r.color]!, 6]] as const) {
    p.ctx.beginPath();
    p.ctx.ellipse(r.x, r.y, 20, 8, r.a, from, to);
    p.ctx.lineWidth = w;
    p.ctx.strokeStyle = color;
    p.ctx.stroke();
  }
};
const button = (p: Pen, side: number, down: number) => { p.oval(0, 8, 20, 11, '#c9435a', 3); p.oval(0, 2 + down * 6, 20, 11, '#ff6f86', 3); p.text(side ? '右' : '左', 0, 3 + down * 6, 13, '#fff'); };
export default tray<State>(rules, {
  bg: '#fff0c9',
  panel: '#ffe0ea',
  info: (s) => [['第', `${s.machine + 1}／${machines.length} 台`], ['套中', `${s.rings.filter((r) => r.pole >= 0).length}／${s.rings.length}`]],
  bar: (s) => s.time / LIMIT,
  tools: (s) => [0, 1].map((i) => ({ label: i ? '右邊噴水' : '左邊噴水', icon: (p: Pen) => button(p, i, s.puff[i]!) })),
  status: () => '噴水把圈圈推上去，從上面套進柱子',
  end: (s) => [s.cleared === machines.length ? '三台都套完了' : '水都不冒泡了', `套中 ${s.total} 個圈圈。${s.cleared === machines.length ? '小時候的你會很驕傲。' : '最後一個圈圈永遠最難。'}`],
  draw(p, s, _hand, clock) {
    const [shell, light] = shells[s.machine]!;
    p.box(22, 14, 436, 454, 60, shell, 5);
    p.box(34, 24, 412, 20, 10, light, 0);
    p.box(L - 12, UP - 10, RIGHT - L + 24, FLOOR - UP + 26, 28, '#9fe0f5', 5);
    p.box(L - 6, UP - 4, RIGHT - L + 12, 16, 8, '#d6f4fc', 0);
    p.ctx.save();
    p.ctx.beginPath();
    p.ctx.roundRect(L - 10, UP - 8, RIGHT - L + 20, FLOOR - UP + 22, 26);
    p.ctx.clip();
    for (let i = 0; i < 5; i++) p.line([90 + i * 74, FLOOR + 10, 90 + i * 74 + Math.sin(clock * 2 + i) * 10, FLOOR - 40 - (i % 3) * 16], '#6cc9a0', 7);
    p.box(L - 20, FLOOR + 2, RIGHT - L + 40, 40, 0, '#f3dca0', 3);
    for (const [i, x] of jets.entries()) {
      p.poly([x - 18, FLOOR + 6, x - 9, FLOOR - 8, x + 9, FLOOR - 8, x + 18, FLOOR + 6], '#fff', 3);
      const h = s.puff[i]! * 150;
      if (h > 4) p.poly([x - 8, FLOOR - 10, x - 26 * s.puff[i]!, FLOOR - 10 - h, x + 26 * s.puff[i]!, FLOOR - 10 - h, x + 8, FLOOR - 10], '#ffffff90', 0);
    }
    for (const b of s.bubbles) p.ball(b.x, b.y, b.r, '#ffffffa0', 1.5);
    for (const r of s.rings) arc(p, r, Math.PI, Math.PI * 2);
    for (const q of s.poles) {
      p.box(q.x - 5, q.y, 10, FLOOR - q.y + 4, 4, '#fff', 3);
      p.ball(q.x, q.y, 8, '#ff9fb8', 3);
    }
    for (const r of s.rings) arc(p, r, 0, Math.PI);
    p.ctx.restore();
    for (const [i, x] of [[0, 92], [1, 388]] as const) p.at(x, 442, () => button(p, i, s.puff[i]), 0.95);
    p.text('噗嚕噗嚕', 240, 444, 22, '#fff');
  },
});
