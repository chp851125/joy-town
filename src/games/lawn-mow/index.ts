import { tray } from '../../game-kit/tray';
import { cleaned } from '../../game-kit/wipe';
import { LAWNS, rules, type State } from './logic';

export const tall = true;
const colors = ['#ff8fab', '#ffd23f', '#c9a0f5', '#fff'];
export default tray<State>(rules, {
  bg: '#b0885f',
  panel: '#e6f2cf',
  info: (s) => [['院子', `${s.lawn + 1}／${LAWNS}`], ['割好', `${Math.floor(cleaned(s.grass) * 100)}%`], ['花', `${s.flowers.filter((f) => !f.cut).length} 朵`]],
  bar: (s) => cleaned(s.grass),
  status: () => '按住拖著割草機走，繞開花',
  end: (s) => [s.lost ? '草很整齊，花有點少' : '院子完美', s.lost ? `四個院子都割好了，順便割掉 ${s.lost} 朵花。` : '四個院子都割好了，蜜蜂非常滿意。'],
  draw(p, s, _hand, clock) {
    p.box(12, 12, 456, 456, 20, '#c4e89a', 4);
    for (let i = 0; i < 8; i++) if (i % 2) p.box(14 + i * 56.5, 15, 56.5, 450, 0, '#b8e08c', 0);
    const { w, cell, dirty } = s.grass;
    const { ctx } = p;
    /* 沒割的草：先鋪底，再畫草尖 */
    ctx.beginPath();
    dirty.forEach((on, i) => on && ctx.rect((i % w) * cell - 1, Math.floor(i / w) * cell - 1, cell + 2, cell + 2));
    ctx.fillStyle = '#5fae5a';
    ctx.fill();
    ctx.beginPath();
    dirty.forEach((on, i) => {
      if (!on || (i + Math.floor(i / w)) % 2) return;
      const [x, y] = [(i % w) * cell + 6, Math.floor(i / w) * cell + 8];
      const sway = Math.sin(clock * 2 + x * 0.04 + y * 0.02) * 2;
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x - 5 + sway, y - 10);
      ctx.moveTo(x, y);
      ctx.lineTo(x + sway, y - 13);
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 5 + sway, y - 10);
    });
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3f8f49';
    ctx.stroke();
    for (const f of s.flowers) {
      p.line([f.x, f.y + 16, f.x, f.y], '#3f8f49', 4);
      if (f.cut) continue;
      for (let i = 0; i < 5; i++) p.ball(f.x + Math.cos(i * 1.257 - 1.57) * 9, f.y - 4 + Math.sin(i * 1.257 - 1.57) * 9, 6.5, colors[f.color]!, 2.5);
      p.ball(f.x, f.y - 4, 5.5, f.color === 1 ? '#ff9f4a' : '#ffe27a', 2.5);
    }
    for (const c of s.clips) for (let i = 0; i < 5; i++) p.oval(c.x + Math.cos(i * 1.3) * (0.5 - c.t) * 90, c.y + Math.sin(i * 1.3) * (0.5 - c.t) * 90, 5, 2, '#7dcf6a', 0, i);
    const shake = s.go ? Math.sin(clock * 60) : 0;
    p.at(s.x, s.y + shake, () => {
      p.line([-20, -9, -52, -13], undefined, 5);
      p.line([-20, 9, -52, 13], undefined, 5);
      p.line([-52, -15, -52, 15], '#ff7f96', 7);
      for (const [x, y] of [[-14, -21], [14, -21], [-14, 21], [14, 21]]) p.box(x! - 7, y! - 5, 14, 10, 4, '#5b5470', 2.5);
      p.box(-25, -20, 50, 40, 13, '#ff7f56', 4);
      p.box(-12, -11, 23, 22, 7, '#ffd23f', 3);
      p.ball(4, -5, 2, '#5b3a48', 0);
      p.ball(4, 5, 2, '#5b3a48', 0);
    }, 1, s.a);
  },
});
