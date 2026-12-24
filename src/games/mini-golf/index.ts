import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { BALL, CUP, LIMIT, aim, holes, rules, slideAt, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#8fd39a',
  panel: '#ffe9a8',
  info: (s) => [['第幾洞', `${s.hole + 1}／9`], ['標準桿', holes[s.hole]!.par], ['第幾桿', Math.min(LIMIT, s.strokes + Number(s.mode === 'aim'))]],
  status: (s) => (s.mode === 'roll' ? '滾啊滾' : '按住往後拉，放開就推桿'),
  end: (s) => {
    const [all, par] = [s.card.reduce((a, b) => a + b, 0), holes.reduce((a, b) => a + b.par, 0)];
    return [all <= par ? '果嶺之王' : '九洞打完', `一共 ${all} 桿，標準桿是 ${par}。${all <= par ? '風車都讓你三分。' : '風車表示不是它的錯。'}`];
  },
  extra(p, s) {
    holes.forEach((h, i) => {
      const [x, y] = [-72 + (i % 3) * 49, -72 + Math.floor(i / 3) * 49];
      const n = s.card[i];
      p.box(x, y, 45, 45, 8, i === s.hole ? '#fff' : '#fff8e0', i === s.hole ? 4 : 2);
      p.text(i + 1, x + 10, y + 12, 12, '#a08a60');
      p.text(n === undefined ? '' : n > LIMIT ? '✕' : n, x + 24, y + 27, 24, n !== undefined && n <= h.par ? '#3f9f5f' : '#d9506a');
    });
  },
  draw(p, s, hand, clock) {
    const h = holes[s.hole]!;
    for (let i = 0; i < 26; i++) {
      const [x, y] = [(i * 137) % 480, (i * 211) % 480];
      p.line([x - 4, y - 5, x, y, x + 4, y - 6], '#74bd82', 2.5);
    }
    p.poly(h.edge, '#c98f5a', 26);
    p.poly(h.edge, '#5fc27a', 0);
    p.ctx.save();
    p.ctx.beginPath();
    for (let i = 0; i < h.edge.length; i += 2) p.ctx.lineTo(h.edge[i]!, h.edge[i + 1]!);
    p.ctx.clip();
    for (let y = 0; y < 12; y += 2) p.box(0, y * 40 + 5, 480, 40, 0, '#6bcc86', 0);
    for (const q of h.sand ?? []) {
      p.box(q.x, q.y, q.w, q.h, 26, '#f7dfa0', 0);
      for (let i = 0; i < 14; i++) p.ball(q.x + 14 + ((i * 53) % (q.w - 28)), q.y + 12 + ((i * 37) % (q.h - 24)), 2, '#dfbf78', 0);
    }
    for (const q of h.slopes ?? []) {
      p.box(q.x, q.y, q.w, q.h, 0, '#4aa868', 0);
      const move = (clock * 26) % 32;
      for (let x = q.x + 26; x < q.x + q.w - 10; x += 44) for (let y = q.y - 32 + move; y < q.y + q.h; y += 32) if (y > q.y + 2 && y + 9 < q.y + q.h) p.line([x - 9, y, x, y + 8, x + 9, y], '#8fe0a5', 4);
    }
    p.ctx.restore();
    /* 木框的內緣 */
    p.poly(h.edge, '', 5);
    for (const q of h.blocks ?? []) p.box(q.x, q.y, q.w, q.h, 5, '#d9a066', 4), p.line([q.x + 8, q.y + 7, q.x + q.w - 8, q.y + 7], '#f0c48a', 3);
    p.ball(h.cup.x, h.cup.y, CUP, '#3a4a40', 3);
    const b = s.ball;
    p.box(h.tee.x - 14, h.tee.y - 10, 28, 20, 6, '#ffffff50', 0);
    if (s.pull && s.mode === 'aim') {
      const { a, power } = aim(s, hand);
      const long = 26 + power * 120;
      if (power > 0.03) {
        const color = power > 0.75 ? '#ff6f86' : power > 0.4 ? '#ffd23f' : '#fff';
        p.line([b.x, b.y, b.x + Math.cos(a) * long, b.y + Math.sin(a) * long], O, 10);
        p.line([b.x, b.y, b.x + Math.cos(a) * long, b.y + Math.sin(a) * long], color, 5);
        const [tx, ty] = [b.x + Math.cos(a) * (long + 8), b.y + Math.sin(a) * (long + 8)];
        p.poly([tx, ty, tx - Math.cos(a - 0.55) * 18, ty - Math.sin(a - 0.55) * 18, tx - Math.cos(a + 0.55) * 18, ty - Math.sin(a + 0.55) * 18], color, 3);
      }
    } else if (s.mode === 'aim') p.arc(b.x, b.y, 15 + Math.sin(clock * 5) * 3, 0, 6.3, '#fff', 3);
    const size = 1 - s.sink * 0.45;
    if (s.card.length <= s.hole || s.sink < 1) {
      p.oval(b.x + 2, b.y + 4, BALL * size, BALL * 0.8 * size, '#2f6f4550', 0);
      p.ball(b.x, b.y, BALL * size, '#fffdf8', 2.5);
    }
    for (const q of h.slide ?? []) {
      const r = slideAt(q, s.time);
      p.box(r.x, r.y, r.w, r.h, 8, '#ff9fb0', 4);
      p.face(r.x + r.w / 2, r.y + r.h / 2 - 2, 0.7);
    }
    for (const q of h.spin ?? []) {
      p.at(q.x, q.y, () => {
        for (const turn of [0, Math.PI / 2]) p.at(0, 0, () => { p.line([-q.long, 0, q.long, 0], O, 13); p.line([-q.long, 0, q.long, 0], '#ff8fab', 7); }, 1, turn);
      }, 1, s.time * q.speed);
      p.ball(q.x, q.y, 14, '#ffd23f', 3.5);
    }
    /* 旗子，球靠近就拔起來 */
    const lift = Math.max(0, 1 - Math.hypot(b.x - h.cup.x, b.y - h.cup.y) / 90) * 30;
    p.line([h.cup.x, h.cup.y - lift, h.cup.x, h.cup.y - 48 - lift], O, 4);
    p.poly([h.cup.x, h.cup.y - 50 - lift, h.cup.x + 28, h.cup.y - 40 - lift + Math.sin(clock * 4) * 2, h.cup.x, h.cup.y - 30 - lift], '#ff6f86', 3);
  },
});
