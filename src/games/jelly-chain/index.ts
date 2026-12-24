import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import { candy, type Pen } from '../../game-kit/pen';
import { steerTools, type Stack } from '../../game-kit/stack';
import { tray } from '../../game-kit/tray';
import { CELL, HIGH, PIT, WIDE, foes, rules, spots, type Side, type State } from './logic';

export const tall = true;
const colors = [candy[0]!, candy[1]!, candy[2]!, candy[3]!];
const jelly = (p: Pen, x: number, y: number, r: number, color: number, pop = 0, blink = false) => {
  if (color === PIT) {
    p.ball(x, y, r * 0.88, '#d8cfe0', r * 0.14);
    p.line([x - r * 0.3, y - r * 0.2, x + r * 0.1, y + r * 0.1, x - r * 0.1, y + r * 0.4], '#a99cb8', r * 0.12);
    return;
  }
  p.oval(x, y + r * 0.06, r * (0.95 + pop * 0.2), r * (0.9 - pop * 0.4), pop ? '#fff' : colors[color]!, r * 0.15);
  p.oval(x - r * 0.34, y - r * 0.42, r * 0.22, r * 0.12, '#ffffffb0', 0, -0.5);
  if (r > 14) blink ? p.line([x - 9, y, x - 3, y], O, 2.5) : p.ball(x - 6, y, 2.6, O, 0), blink ? p.line([x + 3, y, x + 9, y], O, 2.5) : p.ball(x + 6, y, 2.6, O, 0), p.arc(x, y + 3, 3.4, 0.2, 2.9, O, 2);
};
const pile = (p: Pen, side: Side, left: number, top: number, cell: number, clock: number) => {
  const b: Stack = side.stack;
  const r = cell / 2;
  /* 同色黏在一起的地方補一塊 */
  for (let i = WIDE; i < b.cells.length; i++) {
    const c = b.cells[i]!;
    if (c < 0 || c === PIT || b.lift[i]! > 0 || side.popping.includes(i)) continue;
    const [x, y] = [left + (i % WIDE) * cell + r, top + (Math.floor(i / WIDE) - 1) * cell + r];
    if (i % WIDE < WIDE - 1 && b.cells[i + 1] === c && !b.lift[i + 1] && !side.popping.includes(i + 1)) p.box(x, y - r * 0.6, cell, r * 1.2, 0, O, 0), p.box(x, y - r * 0.45, cell, r * 0.9, 0, colors[c]!, 0);
    if (b.cells[i + WIDE] === c && !b.lift[i + WIDE] && !side.popping.includes(i + WIDE)) p.box(x - r * 0.6, y, r * 1.2, cell, 0, O, 0), p.box(x - r * 0.45, y, r * 0.9, cell, 0, colors[c]!, 0);
  }
  for (let i = WIDE; i < b.cells.length; i++) if (b.cells[i]! >= 0)
    jelly(p, left + (i % WIDE) * cell + r, top + (Math.floor(i / WIDE) - 1 - b.lift[i]!) * cell + r, r, b.cells[i]!, side.popping.includes(i) ? 0.5 + Math.sin(clock * 30) * 0.5 : 0, Math.sin(clock * 0.9 + i) > 0.97);
};
export default tray<State, 'a' | 'b' | 'c' | 'd' | 'e'>(rules, {
  bg: '#6f63b8',
  panel: '#cfc3f2',
  art: { a: guests[0]!, b: guests[1]!, c: guests[2]!, d: guests[3]!, e: guests[4]! },
  half: 60,
  tools: steerTools,
  info: (s) => [['對手', foes[s.stage]!.name], ['最多', `${s.best} 連鎖`]],
  status: (s) => `第 ${s.stage + 1} 關，對上${foes[s.stage]!.name}`,
  end: (s) => (s.won ? ['果凍王', `五位都贏了，最多 ${s.best} 連鎖。`] : ['堆到頂了', `打到第 ${s.stage + 1} 關，最多 ${s.best} 連鎖。果凍還在抖。`]),
  draw(p, s, _hand, clock, art) {
    for (let i = 0; i < 12; i++) p.star(250 + ((i * 97) % 220), 20 + ((i * 131) % 440), 5, '#ffffff40', 0);
    p.box(-6, -6, WIDE * CELL + 8, 492, 0, '#fff6e6', 0);
    for (let x = 0; x < WIDE; x += 2) p.box(x * CELL, 0, CELL, 480, 0, '#fdebd3', 0);
    p.line([2 * CELL + 10, 8, 3 * CELL - 10, 28], '#ffb0b8', 5);
    p.line([3 * CELL - 10, 8, 2 * CELL + 10, 28], '#ffb0b8', 5);
    pile(p, s.me, 0, 0, CELL, clock);
    if (s.me.mode === 'fall' && s.between <= 0) {
      /* 會掉在哪裡 */
      const tops = Array.from({ length: WIDE }, (_, x) => { let y = HIGH - 1; while (y >= 0 && s.me.stack.cells[y * WIDE + x]! >= 0) y--; return y; });
      const list = [...spots(s.me)].map((c, i) => ({ ...c, color: s.me.now[i]! })).sort((a, b) => b.y - a.y);
      for (const c of list) p.ball(c.x * CELL + 20, (tops[c.x]!-- - 1) * CELL + 20, 7, colors[c.color]!, 2);
      for (const c of list) jelly(p, c.x * CELL + 20, (c.y - 1) * CELL + 20, 20, c.color);
    }
    p.line([WIDE * CELL + 2, 0, WIDE * CELL + 2, 480], O, 4);
    /* 等著掉下來的果核 */
    for (let i = 0; i < Math.min(12, s.me.pending); i++) jelly(p, 14 + i * 19, 12, 9, PIT);
    p.box(256, 14, 72, 168, 16, '#fffdf8', 3);
    p.text('下一組', 292, 32, 15);
    s.me.next.forEach((n, i) => { const k = i ? 13 : 18; n.forEach((c, j) => jelly(p, 292, (i ? 142 : 68) + (1 - j) * k * 2 - (i ? 8 : 0), k, c)); });
    const foe = foes[s.stage]!;
    const hurt = s.foe.lost || s.foe.pending > 5;
    art[(['a', 'b', 'c', 'd', 'e'] as const)[foe.guest]!](408, 92 + Math.sin(clock * 3) * 3, 1.15, hurt ? Math.sin(clock * 20) * 0.08 : 0);
    p.label(foe.name, 408, 150, 20);
    p.box(340, 176, 132, 252, 8, '#fff6e6', 4);
    pile(p, s.foe, 346, 182, 20, clock);
    for (let i = 0; i < Math.min(6, s.foe.pending); i++) jelly(p, 356 + i * 20, 168, 8, PIT);
    p.text(`${s.stage + 1}／${foes.length}`, 292, 210, 20, '#fff');
    p.text('關', 292, 236, 16, '#fff');
    if (s.between > 0) p.box(20, 200, 200, 70, 20, '#fffdf8', 4), p.text(s.won ? '贏了！' : '輸了', 120, 236, 32);
  },
});
