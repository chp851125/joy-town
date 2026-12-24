import { O } from '../../art/draw';
import { candy } from '../../game-kit/pen';
import { group } from '../../game-kit/stack';
import { tray } from '../../game-kit/tray';
import { CELL, HIGH, WIDE, goals, rules, worth, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#d9ecff',
  panel: '#b9d6f5',
  tools: (s) => [{ label: `退一步 ${s.back}`, off: !s.undo || !s.back, icon: (p) => (p.arc(0, 2, 11, -2.6, 2.2, O, 4.5), p.poly([-18, -4, -4, -4, -11, 8], O, 0)) }],
  info: (s) => [['第幾關', `${s.level + 1}／${goals.length}`], ['目標', s.goal], ['最大塊', s.best]],
  bar: (s) => s.score / s.goal,
  status: (s) => (s.score >= s.goal ? '已經過關，繼續拿分' : `這關要 ${s.goal} 分，一次消越多越划算`),
  end: (s) => (s.score >= s.goal ? ['五關全過', `最大一塊消了 ${s.best} 個。真的一點都不剩。`] : ['差一點', `這關要 ${s.goal} 分。早知道就先留大塊的。`]),
  extra(p, s) {
    const n = s.hover >= 0 ? group(s.stack, s.hover).length : 0;
    p.box(-60, -40, 120, 84, 18, '#ffffff90', 3);
    p.text(n > 1 ? `${n} 個` : '指著看看', 0, -14, 19);
    p.text(n > 1 ? `+${worth(n)}` : '－', 0, 18, 28, '#c9567a');
  },
  draw(p, s, _hand, clock) {
    p.box(-6, 34, 492, 452, 0, '#f3f9ff', 0);
    p.line([0, 38, 480, 38], O, 4);
    p.text('一次消 n 個，得到 (n－1)² × 2 分', 240, 19, 18);
    const lit = new Set(s.hover >= 0 && s.rest <= 0 ? group(s.stack, s.hover) : []);
    if (lit.size < 2) lit.clear();
    for (let i = 0; i < WIDE * HIGH; i++) {
      const c = s.stack.cells[i]!;
      if (c < 0) continue;
      const on = lit.has(i);
      const x = (i % WIDE) * CELL + 20 + s.slide[i % WIDE]! * CELL;
      const y = 60 + (Math.floor(i / WIDE) - s.stack.lift[i]!) * CELL + (on ? Math.sin(clock * 14 + i) * 2 : 0);
      if (y < 20) continue;
      p.ball(x, y, 18, candy[c]!, on ? 4 : 2.5);
      p.oval(x - 6, y - 8, 5, 3, '#ffffffc0', 0, -0.5);
      if (c === 0) p.heart(x, y + 3, 0.6, '#ffffffd0');
      if (c === 1) p.star(x, y + 2, 8, '#ffffffd0', 0);
      if (c === 2) p.box(x - 5, y - 3, 10, 10, 2, '#ffffffd0', 0);
      if (c === 3) p.poly([x, y - 5, x + 7, y + 7, x - 7, y + 7], '#ffffffd0', 0);
      if (c === 4) p.arc(x, y + 2, 5, 0, 6.3, '#ffffffd0', 3.5);
    }
  },
});
