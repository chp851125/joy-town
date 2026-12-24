import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { LEVELS, best, plateAt, rules, type State } from './logic';

export const tall = true;
const cake = (p: Pen, x: number, y: number, n: number, face: boolean) => {
  const w = 40 + n * 17;
  p.box(x - w / 2, y - 15, w, 30, 14, '#c9803f', 3.5);
  p.box(x - w / 2 + 4, y - 14, w - 8, 14, 7, '#f2bd72', 0);
  if (!face) return;
  p.box(x - 13, y - 25, 26, 14, 4, '#ffe98a', 3);
  p.face(x, y - 1, 0.85, 'flat');
};
export default tray<State>(rules, {
  bg: '#ffd9e2',
  panel: '#fff0cf',
  info: (s) => [['第幾疊', `${s.level + 1}／${LEVELS.length}`], ['搬了', `${s.moves} 次`], ['最少', best(LEVELS[s.level]!)]],
  tools: (s) => [{ label: '退一步', off: !s.past.length }, { label: '重排' }],
  status: (s) => (s.from < 0 ? '點一疊，拿起最上面那片' : '再點要放的盤子'),
  end: (s) => [s.perfect === LEVELS.length ? '鬆餅搬運大師' : '全部搬完了', `四疊都到右邊了，其中 ${s.perfect} 疊一步都沒浪費。已經涼了。`],
  draw(p, s, hand, clock) {
    for (let i = 0; i < 12; i++) p.box(i * 40, 0, 20, 330, 0, '#ffcfda', 0);
    p.box(-10, 380, 500, 110, 0, '#e0a878', 4);
    p.box(-10, 380, 500, 14, 0, '#f0c298', 0);
    s.plates.forEach((list, i) => {
      const x = 80 + i * 160;
      if (i === 2) p.label('搬到這裡', x, 424, 20);
      p.oval(x, 386, 74, 13, i === 2 ? '#ffe27a' : '#fff', 4);
      p.oval(x, 383, 54, 7, '#f2e8ea', 0);
      list.forEach((n, k) => {
        const top = k === list.length - 1;
        const up = s.from === i && top;
        if (up) cake(p, hand.hold ? hand.x : 80 + plateAt(hand) * 160, 90 + Math.sin(clock * 5) * 4, n, true);
        else cake(p, x, 366 - k * 29, n, top);
      });
    });
  },
});
