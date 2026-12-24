import { tray } from '../../game-kit/tray';
import { TIME, gap, rules, size, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#fff6ec',
  panel: '#dcd3e6',
  info: (s) => [['第幾關', s.level + 1], ['時間', `${Math.ceil(s.left)} 秒`], ['看錯', s.wrong]],
  bar: (s) => s.left / TIME,
  status: () => '點顏色不一樣的那一塊，點錯扣三秒',
  end: (s) => [s.level >= 32 ? '眼睛是色票做的' : s.level >= 20 ? '眼力不錯' : '可能是螢幕的問題', `看出 ${s.level} 次，最後只差 ${gap(s.level).toFixed(1)}%。`],
  extra(p, s) {
    p.box(-64, -46, 128, 92, 18, '#fffdf8', 4);
    p.text('差多少', 0, -20, 17, '#8a6f86');
    p.text(`${gap(s.level).toFixed(1)}%`, 0, 14, 30);
  },
  draw(p, s) {
    const n = size(s.level);
    const c = 440 / n;
    p.box(12, 12, 456, 456, 22, '#fffdf8', 4);
    for (let i = 0; i < n * n; i++) {
      const light = s.light + (i === s.odd ? gap(s.level) * s.sign : 0);
      p.box(20 + (i % n) * c + 3, 20 + Math.floor(i / n) * c + 3, c - 6, c - 6, Math.min(18, c * 0.2), `hsl(${s.hue} ${s.sat}% ${light}%)`, s.over && i === s.odd ? 4 : 0);
    }
  },
});
