import { curly } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

/** 變身的配件，畫在捲捲後面或前面；原點是臉的中心 */
const behind = (p: Pen, form: number, clock: number) => {
  const flap = Math.sin(clock * 9) * 0.18;
  if (form === 1) for (const [x, y, r] of [[-34, 58, 20], [0, 66, 25], [34, 58, 20]]) p.ball(x!, y!, r!, '#fff', 3);
  if (form === 2) p.poly([16, 46, 60, 58, 88, 34, 84, 62, 98, 80, 58, 74, 10, 66], '#7bd3ee', 3.5);
  if (form === 3) for (let i = 0; i < 14; i++) p.ball(Math.cos(i * 0.449) * 40, 2 + Math.sin(i * 0.449) * 38, 14, '#ff9a4a', 3);
  if (form === 4) for (const d of [-1, 1]) p.at(d * 12, 30, () => { p.oval(d * 38, -18, 32, 24, '#c9a0f5', 3.5); p.oval(d * 30, 16, 22, 17, '#ffb3dc', 3.5); p.ball(d * 40, -18, 9, '#fff', 0); }, 1, d * flap);
  if (form === 6) for (let i = 0; i < 12; i++) p.at(0, 0, () => p.poly([-8, -46, 8, -46, 0, -68], '#ffb02e', 3), 1, i * 0.524 + clock * 0.3);
  if (form === 7) for (const d of [-1, 1]) p.at(d * 14, 30, () => p.poly([0, 0, d * 50, -30, d * 44, -6, d * 54, 8, d * 32, 8, d * 22, 22], '#8a5fb0', 3.5), 1, d * flap);
  if (form === 8) for (const d of [-1, 1]) p.at(d * 12, 30, () => p.oval(d * 30, -16, 27, 16, '#dff3ffd0', 3.5, d * -0.4), 1, d * flap * 2);
  if (form === 9) p.poly([10, 40, 46, 46, 84, 24, 72, 58, 40, 68, 8, 62], '#7cc46a', 3.5);
};
const front = (p: Pen, form: number) => {
  if (form === 0) { p.poly([-8, -28, 8, -28, 0, -66], '#ffe27a', 3.5); for (const y of [-38, -48]) p.line([-5, y, 5, y - 4], '#ff9fb8', 3); }
  if (form === 5) for (const [x, y] of [[-20, 28], [-6, 40], [10, 30], [20, 44], [-16, 50], [4, 54]]) { p.line([x! - 5, y! - 6, x! + 5, y! + 6], '#4f9a5c', 3); p.line([x! + 5, y! - 6, x! - 5, y! + 6], '#4f9a5c', 3); }
  if (form === 5) { p.ball(0, -38, 10, '#ff8fab', 3); p.ball(0, -38, 4, '#ffe27a', 0); }
  if (form === 7) for (const d of [-1, 1]) p.poly([d * 6, -28, d * 18, -26, d * 20, -50], '#e8485a', 3.5);
  if (form === 8) { for (const y of [30, 42]) p.line([-17, y, 17, y], '#5b4a3a', 6); for (const d of [-1, 1]) { p.line([d * 6, -28, d * 14, -50], O, 3.5); p.ball(d * 14, -52, 5, '#ffd23f', 3); } }
  if (form === 9) { for (const x of [-16, 0, 16]) p.poly([x - 9, -28 + Math.abs(x) / 5, x + 9, -28 + Math.abs(x) / 5, x, -50 + Math.abs(x) / 4], '#7cc46a', 3.5); }
  if (form === 2) for (const x of [-12, 0, 12]) p.arc(x, 46, 7, Math.PI, 0, '#4fb0d0', 3);
};
const bottle = (p: Pen, i: number) => {
  p.box(-9, -28, 18, 16, 4, '#fff', 3);
  p.ball(0, 6, 22, '#fff', 3.5);
  p.arc(0, 6, 14, 0.1, Math.PI - 0.1, rules.things[i]!.color, 13);
  p.ball(-8, -4, 3.5, '#ffffff', 0);
};
export default quick(rules, {
  art: { me: curly() },
  half: 72,
  status: (s) => `找到 ${s.found.length}／${rules.forms.length} 種，煮了 ${s.brews} 鍋`,
  end: (s) => ['魔藥全收集', `煮了 ${s.brews} 鍋，變了十種樣子。${s.brews < 13 ? '魔藥學滿分。' : '捲捲的肚子咕嚕咕嚕。'}`],
  draw(p, s, art, clock) {
    p.bg('#6d5a9c');
    for (let i = 0; i < 14; i++) p.star((i * 97) % 640, (i * 59) % 330, 5 + (i % 3) * 2, '#8d7abc', 0);
    p.box(-10, 340, 660, 150, 0, '#8a5f4a', 4);
    const { POT_X: x, POT_Y: y } = rules;
    const boil = s.phase === 'boil';
    p.poly([x - 40, 340, x - 20, 300, x, 340], '#ffb02e', 3);
    p.poly([x, 340, x + 22, 296, x + 44, 340], '#ff7a5c', 3);
    p.ctx.beginPath();
    p.ctx.ellipse(x, y, 96, 78, 0, 0, Math.PI);
    p.ctx.closePath();
    p.ctx.fillStyle = '#4b4560';
    p.ctx.fill();
    p.ctx.lineWidth = 5;
    p.ctx.strokeStyle = O;
    p.ctx.stroke();
    const color = s.mix.length ? rules.things[s.mix.at(-1)!]!.color : '#a99bd0';
    p.oval(x, y, 104, 27, '#5f5878', 5);
    p.oval(x, y, 88, 19, color, 0);
    for (let i = 0; i < 6; i++) {
      const q = (clock * (boil ? 1.6 : 0.5) + i * 0.27) % 1;
      p.ball(x - 62 + i * 25, y - q * (boil ? 110 : 24), 6 + (i % 3) * 3, s.mix.length ? rules.things[s.mix[i % s.mix.length]!]!.color : '#fff', 2);
    }
    s.mix.forEach((m, i) => p.at(x - 56 + i * 56, 130 + Math.sin(clock * 3 + i) * 4, () => bottle(p, m), 0.85));
    p.button({ id: 'brew', label: boil ? '煮…' : '煮！', ...rules.cook }, s.mix.length === 3, s.mix.length < 3 || boil);
    p.box(386, 50, 236, 276, 22, '#fff6e6', 5);
    const [cx, cy] = [504, 178];
    if (boil) for (let i = 0; i < 9; i++) p.ball(cx + Math.cos(i * 0.7 + clock * 3) * 46, cy + Math.sin(i * 0.7 + clock * 3) * 40, 28, ['#fff', '#e6dcf5'][i % 2]!, 0);
    else {
      p.at(cx, cy, () => behind(p, s.form, clock), 1.2);
      art.me(cx, cy, 1.2);
      p.at(cx, cy, () => front(p, s.form), 1.2);
    }
    const form = rules.forms[s.form];
    p.text(form && s.phase === 'show' ? form.name : '捲捲', cx, 274, 23);
    p.text(form && s.phase === 'show' ? form.text : '等著喝下一鍋', cx, 302, 16);
    p.text(`圖鑑 ${rules.forms.map((_, i) => (s.found.includes(i) ? '★' : '☆')).join('')}`, 320, 26, 21, '#ffe27a');
    rules.shelf.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 16, s.mix.includes(i) ? '#ffe27a' : '#fff6e6', 4);
      p.at(b.x + 56, b.y + 40, () => bottle(p, i), 0.9);
      p.text(rules.things[i]!.name, b.x + 56, b.y + 78, 17);
    });
  },
});
