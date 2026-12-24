import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { SIZE, mazes, place, rules, type State } from './logic';

export const tall = true;
const T = 32;
const looks = [['#8fcfa8', '#5fae82'], ['#a9b8ee', '#7f8fd6'], ['#f0b08a', '#d98a5f']];
const cats = ['#ff8f8f', '#ffb8dc', '#8fdcec', '#ffb35c'];
const cat = (p: Pen, color: string, scared: boolean, blink: boolean, caught: boolean, clock: number) => {
  if (!caught) {
    const f = scared ? (blink ? '#fff' : '#8f9ff0') : color;
    p.poly([-13, -4, -12, -17, -3, -10, 3, -10, 12, -17, 13, -4], f, 2.5);
    p.oval(0, 1, 14, 12, f, 2.5);
    p.box(-11, 1, 22, 8, 4, f, 0);
  }
  if (scared && !caught) {
    for (const x of [-5, 5]) p.arc(x, -1, 3, clock * 9, clock * 9 + 4.8, O, 1.8);
    p.line([-5, 7, -2, 5, 1, 7, 4, 5], O, 1.8);
    return;
  }
  for (const x of [-5, 5]) p.ball(x, -1, 3.6, '#fff', caught ? 1.8 : 0), p.ball(x, -1, 2, O, 0);
  if (!caught) p.line([-12, 4, -17, 3], O, 1.6), p.line([12, 4, 17, 3], O, 1.6), p.line([-2, 5, 0, 6.5, 2, 5], O, 1.8);
};
export default tray<State>(rules, {
  bg: '#fff3dc',
  panel: '#ffe0b0',
  info: (s) => [['第幾關', s.level + 1], ['剩下', s.beans.filter(Boolean).length], ['機會', heartText(s.hearts)]],
  bar: (s) => s.eaten / Math.max(1, s.eaten + s.beans.filter(Boolean).length),
  tools: () => (['左', '上', '下', '右'] as const).map((label, i) => ({ label, icon: (p: Pen) => p.at(0, 0, () => p.line([10, -11, -8, 0, 10, 11], O, 6), 1, [0, Math.PI / 2, -Math.PI / 2, Math.PI][i]!) })),
  status: (s) => (s.scared > 0 ? '貓暈了，快去撞牠們' : '把瓜子吃光，貓薄荷可以讓貓暈倒'),
  end: (s) => ['倉鼠回家了', `吃到第 ${s.level + 1} 關。臉頰還是鼓的。`],
  draw(p, s, _hand, clock) {
    const [fill, edge] = looks[s.level % 3]!;
    const rows = mazes[s.level % mazes.length]!;
    /* 牆壁先畫一層深色再畫淺色，相鄰的會連在一起 */
    for (const [pad, color] of [[0, edge], [-4, fill]] as const) for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      if (rows[y]![x] !== '#') continue;
      p.box(x * T - pad, y * T - pad, T + pad * 2, T + pad * 2, 9, color!, 0);
      if (rows[y]![x + 1] === '#') p.box(x * T + 16, y * T - pad, T, T + pad * 2, 0, color!, 0);
      if (rows[y + 1]?.[x] === '#') p.box(x * T - pad, y * T + 16, T + pad * 2, T, 0, color!, 0);
    }
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const [cx, cy, bean] = [x * T + 16, y * T + 16, s.beans[y * SIZE + x]];
      if (rows[y]![x] === '-') p.box(x * T, cy - 4, T, 8, 3, '#ffb0b8', 2);
      if (bean === 1) p.oval(cx, cy, 4, 5.5, '#c98f5a', 1.8, 0.5);
      if (bean === 2) p.at(cx, cy, () => { for (const a of [-0.9, 0, 0.9]) p.at(0, 5, () => p.oval(0, -8, 4.5, 8, '#5fbf6a', 2), 1, a); }, 1.05 + Math.sin(clock * 6) * 0.12);
      if (s.treat > 0 && rows[y]![x] === 'P') p.poly([cx - 11, cy + 7, cx - 11, cy, cx + 10, cy - 8, cx + 11, cy + 7], '#ffd23f', 2.5), p.ball(cx - 3, cy + 3, 2, '#e0a41f', 0);
    }
    const at = place(s.me);
    const chew = s.me.moving ? Math.abs(Math.sin(clock * 14)) : 0.2;
    const angle = { left: 0, right: 0, up: 0.5, down: -0.5 }[s.me.dir];
    if (!s.dead || s.rest > 0.7 || Math.sin(clock * 30) > 0) p.at(at.x * T + 16, at.y * T + 16, () => {
      const m = s.me.dir === 'right' ? -1 : 1;
      p.ball(-7 * m, -11, 5, '#e8b98a', 2.2);
      p.ball(8 * m, -11, 5, '#e8b98a', 2.2);
      p.oval(0, 0, 14, 13, '#f7cfa0', 2.5);
      p.oval(-5 * m, 5, 8 + chew * 2, 6, '#fff3e0', 0);
      p.ball(-5 * m, -3, 2.3, O, 0);
      p.ball(4 * m, -3, 2.3, O, 0);
      p.oval(-10 * m, 4, 4, 3, '#ffb0a0', 0);
      p.ball(-6 * m, 3 + chew * 2, 1.6 + chew * 1.4, O, 0);
    }, s.dead ? 0.6 + s.rest * 0.3 : 1.05, s.dead ? s.rest * 9 : angle);
    for (const c of s.cats) {
      const q = place(c);
      p.at(q.x * T + 16, q.y * T + 16, () => cat(p, cats[c.kind]!, s.scared > 0, s.scared < 2 && Math.sin(clock * 14) > 0, c.caught, clock));
    }
    if (s.rest > 0 && !s.dead) p.label('預備', 240, 176, 34);
  },
});
