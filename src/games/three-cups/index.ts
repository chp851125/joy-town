import type { Pen } from '../../game-kit/pen';
import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { rules, where, type State } from './logic';

export const tall = true;
const cup = (p: Pen, x: number, y: number, size: number, tilt: number) => p.at(x, y, () => {
  p.poly([-30, -52, 30, -52, 44, 46, -44, 46], '#ff8fab', 4);
  p.poly([-34, -20, 34, -20, 37, 4, -37, 4], '#fffdf8', 0);
  p.oval(0, 46, 44, 9, '#e8708f', 4);
  p.box(-22, -60, 44, 12, 5, '#ffb3c8', 4);
  p.face(0, -10, 1.05, 'flat');
}, size, tilt);
const pudding = (p: Pen, x: number, y: number) => p.at(x, y, () => {
  p.poly([-22, -18, 22, -18, 30, 20, -30, 20], '#ffe27a', 3.5);
  p.box(-25, -26, 50, 14, 7, '#b0713f', 3.5);
  p.face(0, 0, 0.9, 'smile');
});
export default tray<State>(rules, {
  bg: '#ffe6b0',
  panel: '#d9f0e4',
  info: (s) => [['第幾輪', s.round + 1], ['機會', heartText(s.hearts)]],
  status: (s) => ({ show: '布丁在這裡，看好', mix: '眼睛不要離開', guess: '在哪一個杯子裡？點下去', open: s.picked === s.prize ? '答對了' : '在別的杯子裡' })[s.mode],
  end: (s) => [s.round > 12 ? '眼睛黏在杯子上' : '布丁跟丟了', `撐到第 ${s.round + 1} 輪。布丁說它其實有點暈。`],
  extra(p, s) {
    p.box(-66, -40, 132, 80, 18, '#fffdf8', 4);
    p.text({ show: '看好', mix: '盯著', guess: '選一個', open: s.picked === s.prize ? '答對' : '可惜' }[s.mode], 0, 1, 32, s.mode === 'guess' ? '#d9506a' : undefined);
  },
  draw(p, s) {
    for (let i = 0; i < 6; i++) p.box(i * 80, 0, 40, 190, 0, '#ffdc94', 0);
    p.box(-10, 190, 500, 300, 0, '#c98f60', 4);
    p.oval(240, 330, 226, 118, '#d9a878', 0);
    const list = Array.from({ length: s.cups }, (_, i) => ({ i, ...where(s, i) })).sort((a, b) => a.y - b.y);
    const size = s.cups > 4 ? 0.86 : 1;
    for (const { i, x, y } of list) {
      const open = (s.mode === 'show' && i === s.prize) || (s.mode === 'open' && (i === s.picked || i === s.prize));
      const up = open ? Math.min(1, s.mode === 'show' ? Math.min(s.t, 1.3 - s.t) * 5 : (1.5 - s.t) * 5) : 0;
      p.oval(x, y + 50, 46 * size, 12, '#5b3a4830', 0);
      if (up > 0 && i === s.prize) pudding(p, x, y + 26);
      cup(p, x, y - up * 92, size, up * 0.16);
    }
  },
});
