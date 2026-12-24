import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { boards, left, moves, over, rules, spot, type State } from './logic';

export const tall = true;
const beans = ['#ff7f96', '#ffd23f', '#7ddc9a', '#6fc9f5', '#c9a0f5'];
export default tray<State>(rules, {
  bg: '#cfe8c4',
  panel: '#f3e6c8',
  info: (s) => [['關卡', `${s.level + 1}／${boards.length}`], ['剩下', `${left(s.holes)} 顆`]],
  tools: (s) => [
    { label: '悔棋', off: !s.undo.length },
    { label: '重來', on: !moves(s.holes).length && !s.rest },
    { label: s.level === boards.length - 1 ? '結束' : '跳過這關' },
  ],
  status: (s) => (moves(s.holes).length || s.rest ? `${boards[s.level]!.name}：跳到只剩一顆` : '跳不動了，悔棋或重來'),
  end: (s) => [s.solved === boards.length ? '每一盤都只剩一顆' : '豆子收好了', `過了 ${s.solved} 關。${s.lastLeft > 1 ? `最後一盤剩 ${s.lastLeft} 顆，牠們決定結伴。` : '最後那顆有點寂寞。'}`],
  draw(p, s, hand, clock) {
    p.box(158, 14, 164, 452, 40, '#b57a4c', 5);
    p.box(14, 158, 452, 164, 40, '#b57a4c', 5);
    p.box(161, 100, 158, 280, 0, '#b57a4c', 0);
    s.holes.forEach((v, i) => {
      if (v < 0) return;
      const { x, y } = spot(i);
      const can = s.from >= 0 && over(s.holes, s.from, i) >= 0;
      p.ball(x, y, 16, can ? '#ffe9a0' : '#8f5a36', 3);
      if (can) p.ball(x, y, 5 + Math.sin(clock * 6) * 2, '#ffb02e', 0);
    });
    const bean = (i: number, x: number, y: number, big: number) => {
      p.ball(x, y - 3, 22 * big, beans[(i * 3 + Math.floor(i / 7)) % 5]!, 3.5);
      p.oval(x - 8 * big, y - 12 * big, 5, 3.4, '#ffffffa0', 0, -0.5);
      if (big > 1) p.face(x, y - 3, 0.75);
      else for (const d of [-5, 5]) p.ball(x + d, y - 3, 1.8, O, 0);
    };
    const drag = s.drag && hand.hold && Math.hypot(hand.x - spot(Math.max(0, s.from)).x, hand.y - spot(Math.max(0, s.from)).y) > 14;
    s.holes.forEach((v, i) => v === 1 && !(i === s.from && drag) && bean(i, spot(i).x, spot(i).y, i === s.from ? 1.15 : 1));
    if (drag && s.from >= 0) bean(s.from, hand.x, hand.y, 1.2);
  },
});
