import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `${heartText(s.hearts)}　騎了 ${Math.floor(s.far / 50)} 公尺`,
  end: (s) => ['卡！收工', `騎了 ${Math.floor(s.far / 50)} 公尺。${s.far > 15000 ? '導演忘了喊卡。' : '導演問要不要再來一次，空空說好。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffcfa8');
    p.ball(500, 110, 48, '#ffe27a', 0);
    for (let i = 0; i < 8; i++) {
      const x = ((((i * 110 - s.far * 0.25) % 880) + 880) % 880) - 120;
      p.box(x, 180 + (i % 3) * 30, 84, 200, 8, i % 2 ? '#f0a88a' : '#e8987c', 0);
    }
    p.box(-10, 340, 660, 150, 0, '#8a8098', 4);
    for (let i = 0; i < 9; i++) p.box(((((i * 90 - s.far) % 810) + 810) % 810) - 80, 408, 50, 9, 4, '#fff', 0);
    for (const t of s.things) {
      if (t.kind === 'mine') {
        p.ball(t.x, 330, 18, '#5b4a66', 4);
        for (const a of [-2.4, -1.57, -0.7]) p.line([t.x + Math.cos(a) * 18, 330 + Math.sin(a) * 18, t.x + Math.cos(a) * 26, 330 + Math.sin(a) * 26], O, 5);
        p.ball(t.x, 328, 5, Math.floor(clock * 6) % 2 ? '#ff5d73' : '#ffb3bd', 0);
      } else if (t.kind === 'ramp') {
        for (const x of [-30, 0, 30]) p.poly([t.x + x - 14, 346, t.x + x, 308, t.x + x + 14, 346], '#ff9a4a', 3.5);
      } else if (t.kind === 'sign') {
        p.line([t.x, 0, t.x, 214], O, 6);
        p.box(t.x - 34, 206, 68, 62, 8, '#ff6f86', 4);
        p.text('低頭', t.x, 238, 22, '#fff');
      } else if (!t.done) p.star(t.x, 206, 20);
    }
    if (s.safe && Math.floor(s.safe * 10) % 2) return;
    p.at(rules.ME, 322 - s.y, () => {
      p.box(-36, -18, 68, 18, 9, '#6fc9f5', 4);
      p.line([26, -14, 38, -44, 28, -48], O, 6);
      /* 兩手握把手、腳踩踏板；趴下時整個人貼在車上 */
      const scarf = () => {
        p.line([-20, 12, -52, 12 + Math.sin(clock * 14) * 8], '#ff5d73', 9);
        p.box(-22, 9, 44, 8, 3, '#ff5d73', 2.5);
      };
      const grip = s.duck ? [44, 12] as const : s.y ? [40, 2] as const : [40, 6] as const;
      if (s.duck) art.me(-16, 2, 0.92, { a: [34, 8], b: grip, c: [-22, 50], d: [6, 56], front: true, r: 0.3, sy: 0.52, hold: scarf });
      else art.me(-8, 4, 0.92, { a: [30, 10], b: grip, c: s.y ? [-34, 48] : [-12, 56], d: s.y ? [4, 48] : [14, 56], front: true, r: 0.08, hold: scarf });
      for (const x of [-28, 32]) {
        p.ball(x, 4, 17, '#5b5470', 4);
        p.ball(x, 4, 6, '#fff', 0);
      }
    }, 1, s.y ? -Math.max(-0.35, Math.min(0.35, s.vy / 1800)) : 0);
    p.label('← 趴下', 130, 450, 22);
    p.label('跳起來 →', 510, 450, 22);
  },
});
