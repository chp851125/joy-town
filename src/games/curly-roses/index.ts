import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const { colors, plots, seeds, guestsAt } = rules;
const rose = (p: Pen, x: number, y: number, color: string, s = 1) => p.at(x, y, () => {
  for (let i = 0; i < 5; i++) p.ball(Math.cos(i * 1.257 - 1.57) * 11, Math.sin(i * 1.257 - 1.57) * 11, 11, color, 3);
  p.ball(0, 0, 11, color, 0);
  p.arc(0, 0, 8, 0.4, 4.4, '#00000038', 3);
  p.arc(1, 0, 3.6, 2.4, 6.6, '#00000038', 2.6);
}, s);
export default quick(rules, {
  art: { me: curlyHead(), g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，賣出 ${s.made} 束`,
  end: (s) => [s.hearts > 0 ? '今天的花賣完了' : '花店先打烊', `賣出 ${s.made} 束玫瑰。留了一朵插在捲捲頭上，根本看不到。`],
  draw(p, s, art, clock) {
    const who = [art.g0, art.g1, art.g2, art.g3, art.g4];
    p.bg('#c9ecd0');
    p.box(-10, 150, 660, 262, 0, '#b3de9b', 4);
    guestsAt.forEach((b, i) => {
      const g = s.guests[i]!;
      const ok = rules.canGive(s, i);
      p.box(b.x, b.y, b.w, b.h, 16, g.wait > 0 ? '#ffffff60' : ok ? '#ffe9a0' : '#fffdf8', ok ? 6 : 4);
      if (g.wait > 0) return;
      who[g.who]!(b.x + 42, b.y + 52, 0.9, ok ? Math.sin(clock * 12) * 0.1 : 0);
      const list = g.want.flatMap((n, k) => Array<number>(n).fill(k));
      list.forEach((k, n) => rose(p, b.x + 104 + (n % 3) * 32, b.y + (list.length > 3 ? 32 + Math.floor(n / 3) * 36 : 48), colors[k]!.color, 0.68));
      p.box(b.x + 12, b.y + 94, b.w - 24, 12, 6, '#e9dfe2', 0);
      p.box(b.x + 12, b.y + 94, (b.w - 24) * Math.max(0, g.left / g.most), 12, 6, g.left > 10 ? '#7ddc9a' : '#ff7f7f', 0);
    });
    plots.forEach((b, i) => {
      const q = s.plots[i]!;
      const [x, y] = [b.x + 48, b.y + 78];
      p.oval(x, y, 46, 18, q.stage === 'dry' ? '#c99a6b' : '#8a5a42', 4);
      if (q.stage === 'empty') return p.text('＋', x, y, 24, '#ffffffa0');
      const dead = q.stage === 'dead';
      const tall = q.stage === 'bloom' || dead ? 50 : 14 + q.water * 15 + (q.stage === 'grow' ? (q.t / rules.GROW) * 12 : 10);
      const sway = Math.sin(clock * 2 + i) * 3;
      p.line([x, y, x + sway, y - tall], dead ? '#8a7a5a' : '#4f9e55', 6);
      if (tall > 20) for (const d of [-1, 1]) p.oval(x + d * 11, y - tall * 0.45, 11, 5.5, dead ? '#a8966e' : '#6cc46a', 3, d * -0.5);
      if (q.stage === 'bloom') rose(p, x + sway, y - tall, q.t > rules.BLOOM - 3 && Math.sin(clock * 14) > 0 ? '#c9b69a' : colors[q.color]!.color, 1.05);
      else if (dead) rose(p, x + sway, y - tall + 10, '#a8966e', 0.8);
      else if (tall > 26) p.ball(x + sway, y - tall, 7, colors[q.color]!.color, 3);
      if (q.stage === 'dry') {
        const up = Math.sin(clock * 6 + i) * 3;
        p.ball(x + 32, y - 52 + up, 17, '#fff', 3.5);
        p.poly([x + 32, y - 64 + up, x + 41, y - 48 + up, x + 32, y - 40 + up, x + 23, y - 48 + up], '#5cb8f2', 3);
      }
    });
    art.me(588, 236, 1.05, Math.sin(clock * 3) * 0.05);
    p.box(550, 286, 76, 116, 14, '#fffdf8', 4);
    s.stock.forEach((n, k) => { rose(p, 572, 308 + k * 36, colors[k]!.color, 0.6); p.text(`×${n}`, 604, 309 + k * 36, 19); });
    seeds.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 14, s.seed === i ? '#ffd23f' : '#fff', s.seed === i ? 5 : 3);
      rose(p, b.x + 24, b.y + 25, colors[i]!.color, 0.6);
      p.text(`${colors[i]!.name[0]}色`, b.x + 70, b.y + 25, 19, O);
    });
    p.text('種哪種', 88, 446, 19);
  },
});
