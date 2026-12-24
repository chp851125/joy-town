import { candy } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { ROUNDS, gone, left, rules, spot, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#bfe8df',
  panel: '#fff0c9',
  info: (s) => [['第幾回', `${s.round + 1}／4`], ['時間', s.t.toFixed(1)], ['點錯', s.wrong]],
  bar: (s) => 1 - left(s) / s.cells.length,
  status: (s) => `${ROUNDS[s.round]!.name}，越快分數越高`,
  end: (s) => [s.times.length < 4 ? '數到睡著了' : s.score >= 900 ? '手比腦子快' : '全部點完了', s.times.length ? `四回合：${s.times.map((x) => `${x.toFixed(1)} 秒`).join('、')}。` : '下次可以先從 1 開始找。'],
  extra(p, s) {
    p.box(-60, -56, 120, 112, 20, '#fffdf8', 4);
    p.text('找', 0, -32, 18, '#8a6f86');
    p.text(s.next, 0, 14, 56, '#d9506a');
  },
  draw(p, s, _hand, clock) {
    s.cells.forEach((value, i) => {
      const { x, y, c } = spot(s.round, i);
      const off = gone(s, value);
      const shake = s.shook === i ? Math.sin(clock * 50) * 3 : 0;
      p.box(x + 4 + shake, y + 4, c - 8, c - 8, 16, off ? '#d6efe8' : candy[(value * 7) % 6]!, off ? 0 : 3.5);
      if (!off) p.text(s.rest > 0 ? '？' : value, x + c / 2 + shake, y + c / 2 + 1, c * 0.42);
    });
    if (s.rest > 0) {
      p.box(50, 196, 380, 88, 24, '#fffdf8', 4);
      p.text(ROUNDS[s.round]!.name, 240, 241, 30);
    }
  },
});
