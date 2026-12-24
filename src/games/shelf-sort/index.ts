import { O } from '../../art/draw';
import { snacks } from '../../game-kit/snacks';
import { tray } from '../../game-kit/tray';
import { COLS, LEFT, LEVELS, SH, SW, TOP, center, remain, rules, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#ffd9b0',
  panel: '#ffe9d0',
  tools: (s) => [
    { label: `重新上架 ${s.tools[0]}`, off: !s.tools[0], icon: (p) => (p.line([-14, -8, -4, -8, 6, 9, 14, 9], O, 4), p.line([-14, 9, -4, 9, 6, -8, 14, -8], O, 4)) },
    { label: `加 30 秒 ${s.tools[1]}`, off: !s.tools[1], icon: (p) => (p.ball(0, 1, 14, '#fff', 3), p.line([0, -7, 0, 1, 6, 5], O, 3)) },
  ],
  info: (s) => [['第幾關', `${s.level + 1}／${LEVELS.length}`], ['時間', Math.ceil(s.time)], ['剩下', remain(s)]],
  bar: (s) => s.time / LEVELS[s.level]!.time,
  status: () => '同樣的三個放在同一格就賣掉',
  end: (s) => (s.won ? ['今天全賣完', `賣掉 ${s.sold} 組。店長看著空貨架，陷入沉思。`] : ['打烊了', `賣掉 ${s.sold} 組，停在第 ${s.level + 1} 關。`]),
  draw(p, s, hand, clock) {
    p.box(4, 8, 472, 466, 14, '#b9764a', 5);
    s.shelves.forEach((x, i) => {
      const [left, top] = [LEFT + (i % COLS) * SW, TOP + Math.floor(i / COLS) * (SH + 4)];
      p.box(left + 2, top, SW - 4, SH, 8, '#8a5535', 3);
      p.box(left + 6, top + 4, SW - 12, SH - 20, 5, '#a66a43', 0);
      p.box(left + 2, top + SH - 16, SW - 4, 16, 6, '#e0a468', 3);
      /* 後排只看得到影子 */
      x.back[0]?.forEach((k, slot) => {
        if (k < 0) return;
        const c = center(i, slot);
        p.ctx.globalAlpha = 0.35;
        p.at(c.x + 5, c.y - 12, () => snacks[k]!(p), 0.95);
        p.ctx.globalAlpha = 1;
      });
      x.front.forEach((k, slot) => {
        if (k < 0 || (s.grab?.shelf === i && s.grab.slot === slot)) return;
        const c = center(i, slot);
        p.at(c.x, c.y + 6, () => snacks[k]!(p), x.pop > 0 ? 1.12 + Math.sin(clock * 40) * 0.12 : 1.12);
      });
      if (x.back.length > 1) p.text(`+${x.back.length}`, left + SW - 18, top + SH - 8, 12);
    });
    if (s.grab) {
      const k = s.shelves[s.grab.shelf]!.front[s.grab.slot]!;
      if (k >= 0) p.oval(hand.x, hand.y + 16, 22, 7, '#5b3a4840', 0), p.at(hand.x, hand.y - 8, () => snacks[k]!(p), 1.4, Math.sin(clock * 10) * 0.08);
    }
  },
});
