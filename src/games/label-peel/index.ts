import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { corner, jobs, rules, type State } from './logic';

export const tall = true;
const things: ((p: Pen) => void)[] = [
  (p) => { p.box(110, 110, 260, 280, 44, '#ff8f9f', 5); p.box(126, 126, 20, 240, 10, '#ffffff70', 0); p.box(120, 70, 240, 56, 14, '#ffd23f', 5); },
  (p) => { p.ball(200, 250, 130, '#ff6262', 5); p.ball(280, 250, 130, '#ff6262', 5); p.oval(240, 250, 150, 124, '#ff6262', 0); p.line([240, 135, 252, 80], undefined, 8); p.oval(292, 88, 36, 17, '#7ddc9a', 4, -0.3); },
  (p) => { p.ball(240, 240, 196, '#eaf3fb', 5); p.ball(240, 240, 140, '#fff', 3); p.arc(240, 240, 168, 0, 7, '#8fc8f7', 7); },
  (p) => { p.box(50, 90, 380, 270, 18, '#b9c2d6', 5); p.box(66, 106, 348, 238, 10, '#cdd5e6', 0); p.box(20, 360, 440, 28, 12, '#8f98ae', 5); },
  (p) => { p.box(130, 130, 220, 320, 34, '#6b4038', 5); p.poly([190, 134, 206, 70, 274, 70, 290, 134], '#6b4038', 5); p.box(200, 36, 80, 40, 9, '#ff5d73', 5); p.box(146, 160, 15, 260, 7, '#ffffff38', 0); },
  (p) => { p.box(40, 90, 400, 300, 34, '#4a4550', 5); p.box(60, 110, 200, 260, 20, '#fffdf8', 3); p.ball(150, 236, 17, '#ff5d73', 3); p.box(276, 110, 144, 120, 16, '#ffc46b', 3); p.box(276, 246, 144, 124, 16, '#a8dc7c', 3); p.box(40, 90, 400, 300, 34, '#ffffff28', 0); },
];
const paint = (p: Pen, s: State) => {
  const j = jobs[s.job]!;
  p.box(j.x, j.y, j.w, j.h, 9, j.color, 3.5);
  p.box(j.x + 9, j.y + 9, j.w - 18, j.h - 18, 6, '#ffffff60', 0);
  if (s.job === 5) p.text('半價', j.x + j.w / 2, j.y + j.h / 2, 54, '#e0405a');
  else {
    p.text(['手工果醬', '特選', '$39', '內有貼紙', '純釀'][s.job]!, j.x + j.w / 2, j.y + j.h * 0.4, Math.min(38, j.w / 5));
    for (let i = 0; i < 18; i++) p.box(j.x + j.w / 2 - 52 + i * 6, j.y + j.h * 0.66, i % 3 ? 2 : 4, j.h * 0.2, 0, '#5b3a48', 0);
  }
};
export default tray<State>(rules, {
  bg: '#f7dcc4',
  panel: '#d9e6f7',
  info: (s) => [['第幾件', `${s.job + 1}／${jobs.length}`], ['完整撕下', `${s.clean} 張`]],
  bar: (s) => s.peeled / jobs[s.job]!.w,
  tools: (s) => [
    { label: '手', on: !s.tool, icon: (p) => { p.box(-10, -6, 20, 20, 8, '#ffdcc2', 3); for (const x of [-7, 0, 7]) p.box(x - 3.5, -18, 7, 16, 3.5, '#ffdcc2', 2.5); } },
    { label: '吹風機', on: s.tool === 1, icon: (p) => { p.box(-16, -14, 28, 18, 8, '#ff8fab', 3); p.box(-8, 2, 9, 16, 4, '#ff8fab', 3); p.poly([12, -13, 20, -16, 20, 5, 12, 2], '#fff', 3); } },
  ],
  status: (s) => (s.tool ? `按住標籤加熱，現在 ${Math.round(s.heat * 100)}%` : '抓住翹起來的邊慢慢往右拉，太快會破'),
  end: (s) => [s.clean === jobs.length ? '撕標籤之神' : '都撕下來了', `六件裡有 ${s.clean} 張撕得完整。那種感覺你懂的。`],
  extra(p, s) {
    p.box(-66, -34, 132, 74, 16, '#fffdf8', 3.5);
    p.text(s.tight > 0.65 ? '快破了！' : '拉扯', 0, -14, 17, s.tight > 0.65 ? '#e0405a' : '#8a6f86');
    p.box(-52, 6, 104, 18, 9, '#f0e6e0', 3);
    if (s.tight > 0.08) p.box(-52, 6, 104 * s.tight, 18, 9, s.tight > 0.65 ? '#ff5d73' : '#ffd23f', 3);
  },
  draw(p, s, hand, clock) {
    const j = jobs[s.job]!;
    p.box(-10, 400, 500, 90, 0, '#d9a878', 4);
    things[s.job]!(p);
    const { ctx } = p;
    const x = j.x + s.peeled;
    for (const b of s.bits) p.poly([b.x - 14, b.y - 8, b.x + 4, b.y - 13, b.x + 15, b.y + 2, b.x + 2, b.y + 12, b.x - 12, b.y + 7], j.color, 2);
    if (s.peeled < j.w) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, j.y - 10, j.w, j.h + 20);
      ctx.clip();
      paint(p, s);
      ctx.restore();
      if (s.heat > 0.05) for (let i = 0; i < 3; i++) p.arc(j.x + j.w * (0.3 + i * 0.22), j.y - 14 - ((clock * 24 + i * 9) % 18), 7, 0.4, 2.7, `rgba(255,120,90,${s.heat})`, 3);
      /* 撕起來的部分反折在上面，看到的是背面 */
      const flap = Math.min(s.peeled, 90) + 14;
      const wave = s.grab ? Math.sin(clock * 40) * s.tight * 3 : 0;
      p.poly([x, j.y + 1, x + flap, j.y - 5 + wave, x + flap + 5, j.y + j.h * 0.5, x + flap, j.y + j.h + 5 - wave, x, j.y + j.h - 1], '#f4eee6', 3.5);
      p.poly([x + 2, j.y + 4, x + 11, j.y + 3, x + 11, j.y + j.h - 3, x + 2, j.y + j.h - 4], '#ddd2c8', 0);
      if (!s.grab && !s.tool) {
        const c = corner(s);
        const k = (clock * 34) % 30;
        p.line([c.x + 10 + k, c.y - 10, c.x + 20 + k, c.y, c.x + 10 + k, c.y + 10], '#ff5d73', 5);
      }
    } else p.star(j.x + j.w / 2, j.y + j.h / 2, 22 + Math.sin(clock * 8) * 4, '#fff', 0);
    if (s.tool) p.at(hand.x + 34, hand.y - 24, () => { p.box(-6, -16, 56, 34, 15, '#ff8fab', 4); p.box(20, 14, 17, 38, 7, '#ff8fab', 4); p.poly([-6, -15, -22, -21, -22, 23, -6, 17], '#fff', 4); if (hand.hold) for (const y of [-10, 2, 14]) p.line([-30, y, -46 - Math.sin(clock * 20 + y) * 5, y + 6], '#ffb02e', 3); }, 1, -0.4);
    p.label(j.name, 240, 440, 24);
  },
});
