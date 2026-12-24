import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

/** 每道菜夾一次的樣子，約 60 單位寬 */
const food: ((p: Pen) => void)[] = [
  (p) => { p.line([14, 10, 32, 22], O, 11); p.line([14, 10, 32, 22], '#fff', 6); p.oval(-4, -2, 25, 18, '#a8623a', 3, 0.4); p.arc(-8, -6, 11, 3.5, 5, '#d99a6a', 4); },
  (p) => { p.poly([-30, 6, -12, -16, 26, -12, 30, 8, 6, 17], '#f2b554', 3); for (const [x, y] of [[-12, 0], [4, -6], [16, 4]] as const) p.ball(x, y, 2.5, '#d18f2f', 0); },
  (p) => { p.box(-26, -13, 25, 25, 4, '#c98f5a', 3); p.box(1, -10, 25, 25, 4, '#b57a45', 3); p.line([-20, -4, -10, -6], '#7fc97a', 4); },
  (p) => { p.oval(0, 0, 28, 20, '#fff', 3); p.ball(3, -1, 10, '#ffb02e', 3); },
  (p) => { for (const [x, y, a] of [[-14, 2, 0.4], [4, -6, -0.5], [14, 6, 0.9], [-2, 9, 0]] as const) p.oval(x, y, 15, 9, '#d9efb0', 2.5, a); p.line([-8, 0, 4, 4], '#ff9a4a', 4); },
  (p) => { for (const x of [-18, -6, 6, 18]) { p.line([x, 12, x * 0.8, -4], '#a9dc8a', 6); p.oval(x * 0.8, -8, 9, 11, '#4fa85a', 2.5, x * 0.03); } },
  (p) => { for (let i = 0; i < 9; i++) p.line([-22 + i * 5, 8 - (i % 3) * 8, -12 + i * 5, 2 - (i % 3) * 7], i % 2 ? '#ff9a4a' : '#ffe27a', 7); p.oval(0, 4, 26, 13, '', 2.5); },
  (p) => { for (const [x, y] of [[-16, 2], [0, -6], [15, 3], [-4, 9]] as const) { p.ball(x, y, 10, '#7cc26a', 2.5); p.ball(x, y, 6.5, '#e0f4c8', 0); } p.ball(6, 0, 3, '#ff5d4a', 0); },
  (p) => { for (const [x, y] of [[-14, 0], [8, -6], [12, 9]] as const) { p.line([x, y + 4, x, y + 13], '#b9dc8f', 7); p.ball(x - 6, y, 7, '#4fae5f', 2.5); p.ball(x + 6, y, 7, '#4fae5f', 2.5); p.ball(x, y - 6, 8, '#4fae5f', 2.5); } },
  (p) => { for (let i = 0; i < 16; i++) p.box(-24 + ((i * 13) % 46), -13 + ((i * 7) % 24), 8, 7, 3, i % 4 ? '#ffd23f' : i % 8 ? '#7cc26a' : '#ff9a4a', 1.5); },
  (p) => { for (const [x, y, a] of [[-12, -2, 0.5], [8, -5, -0.3], [4, 9, 0.1]] as const) { p.oval(x, y, 17, 7.5, '#7b4a9b', 2.5, a); p.oval(x, y - 1, 11, 3.6, '#e9dcf2', 0, a); } },
  (p) => { for (let i = 0; i < 6; i++) p.arc(-16 + i * 7, 2 + (i % 2) * 5, 9, 0.3 + i, 3.6 + i, i % 2 ? '#3f6b57' : '#2f5244', 6); },
];
export default quick(rules, {
  status: (s) => `第 ${s.round}／${rules.ROUNDS} 餐　預算 ${s.budget} 元　${s.phase === 'pick' ? `剩 ${Math.ceil(s.time)} 秒` : '結帳中'}`,
  end: (s) => ['吃飽了', `五餐總共 ${s.score} 分，${s.ate} 餐抓得很準。${s.ate > 2 ? '阿姨的磅秤可以下班了。' : '自助餐的價錢，一直都是個謎。'}`],
  draw(p, s) {
    p.bg('#ffe9c9');
    p.box(-10, 46, 660, 194, 0, '#c4d2e3', 4);
    p.label(`今天帶 ${s.budget} 元，盡量剛好用完`, 320, 24, 22);
    s.menu.forEach((id, i) => {
      const b = rules.dishAt(i);
      const d = rules.dishes[id]!;
      p.box(b.x, b.y, b.w, b.h, 12, '#eef2f8', 3);
      p.box(b.x + 7, b.y + 7, 76, 66, 8, '#dfe6f0', 2);
      p.at(b.x + 45, b.y + 40, () => food[id]!(p), 1.05);
      p.text(d.name, b.x + 116, b.y + 27, d.name.length > 4 ? 12 : d.name.length > 3 ? 14.5 : 17);
      p.text(`${d.price} 元`, b.x + 116, b.y + 49, 15, '#c2410c');
      p.text('100 克', b.x + 116, b.y + 65, 11, '#8a7a86');
    });
    const { x, y } = rules.PLATE;
    p.oval(x + 4, y + 10, 206, 92, '#d9b98a80', 0);
    p.oval(x, y, 204, 90, '#fff', 5);
    p.oval(x, y, 168, 70, '#f3eef0', 0);
    s.plate.forEach((b) => p.at(x + b.x, y + b.y, () => food[b.dish]!(p), 1.05));
    if (!s.plate.length) p.text('點菜就會夾到盤子裡', x, y, 20, '#b39aa6');
    /* 磅秤：結帳前只看得到夾了幾樣 */
    p.box(452, 258, 172, 138, 16, '#8a93b0', 5);
    p.box(464, 270, 148, 66, 10, '#cdeee0', 4);
    if (s.phase === 'pay') p.text(`${Math.round(s.bill * Math.min(1, s.t * 1.6))} 元`, 538, 304, 32, s.bill > s.budget ? '#e0304a' : O);
    else p.text('??? 元', 538, 304, 28, '#7a9a8c');
    p.text(s.phase === 'pay' ? `+${s.points} 分` : `夾了 ${s.plate.length} 份`, 538, 365, 20, '#fff');
    p.button({ id: 'pay', label: '去結帳', ...rules.PAY }, s.plate.length > 0, s.phase === 'pay');
    p.text('有主菜、兩種青菜會加分；白飯 10 元', 230, 472, 13, '#8a6a4a');
  },
});
