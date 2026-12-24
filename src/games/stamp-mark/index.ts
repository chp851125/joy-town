import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { STAMP, TIME, rules, type State } from './logic';

export const tall = true;
const colors = ['#fffdf8', '#ffe3ea', '#e2f1ff', '#fff3cf'];
const mark = (p: Pen, x: number, y: number) => {
  p.arc(x, y, 20, 0, 7, '#d9506a', 3);
  p.arc(x, y, 14, 0, 7, '#d9506a', 2);
  p.text('童樂', x, y + 1, 11, '#d9506a');
};
export default tray<State>(rules, {
  bg: '#cfe6d4',
  panel: '#ffe6cc',
  info: (s) => [['時間', `${Math.ceil(TIME - s.time)} 秒`], ['蓋好', `${s.done} 封`], ['連續', s.combo]],
  bar: (s) => 1 - s.time / TIME,
  tools: () => [{ label: '蓋下去', on: true, icon: (p) => { p.box(-5, -18, 10, 18, 4, '#d98f5a', 3); p.box(-15, 0, 30, 14, 4, '#d9506a', 3); } }],
  status: () => '郵票到印章正下方就蓋，已經有紅印的不要再蓋',
  end: (s) => [s.done > 50 ? '郵局想錄取你' : s.done > 30 ? '信都寄得出去' : '有些信要退回了', `蓋好 ${s.done} 封，最多連續 ${s.best} 封。手現在還在抖。`],
  draw(p, s) {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) p.box(24 + i * 90, 24 + j * 62, 74, 50, 8, '#b5d6bd', 3);
    p.box(-10, 236, 500, 130, 0, '#6b6480', 4);
    for (let i = -1; i < 14; i++) p.line([i * 40 + (s.tape % 40), 240, i * 40 + (s.tape % 40), 362], '#5d5672', 4);
    p.box(-10, 366, 500, 24, 0, '#8f88a6', 4);
    for (let i = 0; i < 9; i++) p.ball(28 + i * 54, 378, 7, '#d9d5e6', 2.5);
    for (const m of s.list) {
      const l = m.x - m.w / 2;
      p.box(l, 254, m.w, 94, 8, colors[m.color]!, 3.5);
      p.line([l + 12, 326, l + m.w * 0.6, 326], '#cbbfc6', 4);
      p.line([l + 12, 338, l + m.w * 0.45, 338], '#cbbfc6', 4);
      p.box(m.x + m.at - 18, 270, 36, 42, 3, ['#8fd07a', '#8fc8f7', '#ffb35c', '#c9a0f5'][m.color]!, 2.5);
      p.star(m.x + m.at, 291, 11, '#fff', 0);
      if (m.used) mark(p, m.x + m.at + 6, 294);
      if (m.mark !== undefined) mark(p, m.x + m.mark, 291);
    }
    const down = s.press > 0 ? Math.sin((s.press / 0.24) * Math.PI) * 88 : 0;
    p.box(STAMP - 9, -10, 18, 110 + down, 0, '#a7a0b8', 3);
    p.box(STAMP - 21, 92 + down, 42, 40, 10, '#d98f5a', 4);
    p.face(STAMP, 108 + down, 0.9, 'flat');
    p.box(STAMP - 30, 132 + down, 60, 28, 8, '#d9506a', 4);
    p.poly([STAMP, 232, STAMP - 9, 218, STAMP + 9, 218], '#ff5d73', 2.5);
    p.box(-10, 410, 500, 80, 0, '#e0a878', 4);
  },
});
