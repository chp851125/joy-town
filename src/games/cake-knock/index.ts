import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import { TIME, create, press, step, type Layer } from './logic';

const [FLOOR, T] = [420, 46];
const colors = ['#ff9fb8', '#a9d47a', '#fff3dc', '#c9a0f5', '#ffc27a'];
const slab = (p: Pen, x: number, y: number, q: Layer, turn = 0) => p.at(x, y, () => {
  p.box(-74, -T / 2 + 1, 148, T - 2, 14, q.gold ? '#ffd23f' : colors[q.color]!, 4);
  p.box(-60, -T / 2 + 7, 90, 7, 4, '#ffffff80', 0);
  if (q.gold) p.star(0, 2, 14, '#fff');
  if (q.hard > 1) { p.line([-30, -4, -14, 10, 2, -6, 18, 10, 34, -2], O, 3); p.text('硬', 54, 4, 18); }
  if (q.thorn) for (let i = 0; i < 3; i++) p.poly([q.thorn * 74, -18 + i * 13, q.thorn * 100, -11 + i * 13, q.thorn * 74, -4 + i * 13], '#6d5768', 3);
}, 1, turn);
export default quick({ create, press, step }, {
  art: { top: guests[0]! },
  status: (s) => `敲掉 ${s.combo} 層`,
  end: (s) => [s.crash ? '敲到刺了' : '年糕黏住了', `一共敲掉 ${s.combo} 層。${s.combo > 120 ? '貓在上面吃完三盤，完全沒灑出來。' : '貓從頭到尾都沒有睜開眼睛。'}`],
  draw(p, s, art, clock) {
    p.bg('#cfe9f5');
    p.oval(120, 330, 190, 130, '#b6dcc0', 0);
    p.oval(560, 340, 210, 150, '#a6d2b4', 0);
    p.box(-10, FLOOR, 660, 80, 0, '#e0b07c', 4);
    s.layers.forEach((q, i) => i < 7 && slab(p, 320 + (s.over && !s.crash ? Math.sin(clock * 30 + i) * 2 : 0), FLOOR - T / 2 - i * T - s.drop * T, q));
    art.top(320, FLOOR - 7 * T - 22 - s.drop * T, 0.95, Math.sin(clock * 7) * 0.04);
    for (const c of s.chips) slab(p, 320 + c.side * (90 + c.age * 760), FLOOR - T / 2 - c.age * 60, c.layer, c.side * c.age * 4);
    /* 槌子 */
    const x = 320 + s.hammer * (s.swing ? 104 : 176);
    p.at(x, FLOOR - 22, () => {
      p.line([0, 0, s.hammer * 130, -34], O, 20);
      p.line([0, 0, s.hammer * 130, -34], '#e8b06e', 12);
      p.box(-24, -32, 48, 64, 12, '#ff7f5a', 5);
      p.box(-24, -8, 48, 14, 0, '#ffd23f', 3);
    }, 1, s.swing ? 0 : -s.hammer * 0.25);
    p.box(150, 18, 340, 24, 12, '#fff', 4);
    if (s.time > 0.1) p.box(154, 22, 332 * (s.time / TIME), 16, 8, s.time > 2 ? '#ffd23f' : '#ff7f7f', 0);
    p.label(s.combo, 80, 90, 56);
    p.label('左邊敲', 76, 456, 20);
    p.label('右邊敲', 564, 456, 20);
    if (!s.started) p.label('從最下面敲，有刺的那邊不要碰', 320, 66, 20);
  },
});
