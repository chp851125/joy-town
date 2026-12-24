import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import { tray } from '../../game-kit/tray';
import { LEVELS, SLOTS, SLOT_Y, TH, TW, open, rules, slotX, type State } from './logic';

export const tall = true;
const card = (p: Pen, x: number, y: number, kind: number, free: boolean, k = 1) => p.at(x, y, () => {
  p.box(-TW / 2 + 1, -TH / 2 + 1, TW - 2, TH - 2, 10, '#c9a878', 3);
  p.box(-TW / 2 + 1, -TH / 2 - 3, TW - 2, TH - 3, 10, '#fffdf4', 3);
  p.at(0, -3, () => snacks[kind]!(p), 0.86);
  if (!free) p.box(-TW / 2 + 1, -TH / 2 - 3, TW - 2, TH + 1, 10, '#5b3a4870', 0);
}, k);
export default tray<State>(rules, {
  bg: '#b8dfa0',
  panel: '#d9efc7',
  tools: (s) => [
    { label: `移出 ${s.tools[0]}`, off: !s.tools[0], icon: (p) => (p.box(-15, -4, 30, 16, 4, '#ffe6b8', 2.5), p.line([0, -2, 0, -16], O, 4), p.line([-6, -11, 0, -17, 6, -11], O, 4)) },
    { label: `退回 ${s.tools[1]}`, off: !s.tools[1], icon: (p) => (p.arc(0, 2, 11, -2.6, 2.2, O, 4.5), p.poly([-18, -4, -4, -4, -11, 8], O, 0)) },
    { label: `洗牌 ${s.tools[2]}`, off: !s.tools[2], icon: (p) => (p.line([-14, -8, -4, -8, 6, 9, 14, 9], O, 4), p.line([-14, 9, -4, 9, 6, -8, 14, -8], O, 4)) },
  ],
  info: (s) => [['第幾關', `${s.level + 1}／${LEVELS.length}`], ['剩下', s.tiles.filter((t) => t.state !== 'gone').length]],
  bar: (s) => s.tiles.filter((t) => t.state === 'gone').length / s.tiles.length,
  status: (s) => (s.slots.length > 4 ? `小心，只剩 ${SLOTS - s.slots.length} 格` : '拿沒被壓住的，三張一樣就消掉'),
  end: (s) => (s.won ? ['全部清光', `四關都過了，得到 ${s.score} 分。桌子終於看得到了。`] : ['格子放滿了', `停在第 ${s.level + 1} 關。那張蘿蔔就壓在下面，真的。`]),
  draw(p, s) {
    for (let i = 0; i < 22; i++) p.line([(i * 89) % 480, (i * 61) % 400, ((i * 89) % 480) + 5, ((i * 61) % 400) - 8, ((i * 89) % 480) + 10, (i * 61) % 400], '#9fcb85', 3);
    p.box(slotX(0) - 32, SLOT_Y - 34, 7 * (TW + 6) + 8, 66, 16, '#c98f5a', 4);
    for (let i = 0; i < SLOTS; i++) p.box(slotX(i) - 25, SLOT_Y - 27, 50, 54, 9, '#a87040', 0);
    s.tiles.forEach((t, i) => {
      if (t.state === 'board') card(p, t.x, t.y, t.kind, open(s.tiles, i));
      if (t.state === 'aside') card(p, t.x, t.y, t.kind, true, 0.9);
    });
    s.slots.forEach((i, n) => {
      const t = s.tiles[i]!;
      const f = t.fly;
      card(p, slotX(n) + (t.fromX - slotX(n)) * f, SLOT_Y + (t.fromY - SLOT_Y) * f, t.kind, true, 0.92 + f * 0.15);
    });
  },
});
