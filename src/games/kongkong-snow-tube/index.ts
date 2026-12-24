import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `${heartText(s.hearts)}　彈了 ${s.score} 下`,
  end: (s) => ['輪胎沒氣了', `彈了 ${s.score} 下。${s.score > 40 ? '雪堆被踩成了樓梯。' : '雪地上多了一個圓圓的洞。'}`],
  draw(p, s, art, clock) {
    p.bg('#cfe6fa');
    p.poly([0, 130, 110, 60, 230, 120, 380, 40, 520, 118, 640, 70, 640, 160, 0, 160], '#fff', 0);
    p.box(-10, 150, 660, 350, 0, '#f1f8ff', 0);
    for (let i = 0; i < 9; i++) {
      const q = ((i + s.t + s.bounces) % 9) / 9;
      p.oval(320 + ((i * 211) % 700 - 350) * (0.4 + q), 160 + q * q * 330, 40 * q + 8, 5 * q + 2, '#d9eaf8', 0);
    }
    /* 三個雪堆由遠到近，落地時正好在 y = 380 */
    const mound = (m: rules.Mound, far: number, on: boolean) => {
      const q = 1 - far * 0.36;
      if (q < 0.15) return;
      const [x, y] = [320 + (m.x - 320) * q, 170 + 230 * q * q];
      p.oval(x, y + 8 * q, m.w * 1.12 * q, 24 * q, '#c4dcf0', 0);
      p.ctx.beginPath();
      p.ctx.ellipse(x, y + 6 * q, m.w * q, 34 * q, 0, Math.PI, 0);
      p.ctx.closePath();
      p.ctx.fillStyle = on ? '#ffe9a8' : '#fff';
      p.ctx.fill();
      p.ctx.lineWidth = 3.5;
      p.ctx.strokeStyle = O;
      p.ctx.stroke();
    };
    mound(s.after, 2 - s.t, false);
    mound(s.to, 1 - s.t, true);
    if (s.t < 0.5) mound(s.from, -s.t * 0.8, false);
    const lift = Math.sin(s.t * Math.PI) * 130;
    p.oval(s.x, 392, 42 - lift * 0.12, 9, '#9fbdd6', 0);
    p.line([s.x, 392, s.x, 376 - lift], '#ff8fab60', 3);
    const y = 366 - lift;
    /* 坐在輪胎裡，彈到高處兩手舉高、腳跟著翹 */
    const high = lift / 130;
    p.oval(s.x, y, 46, 18, '#5b5470', 4);
    p.oval(s.x, y - 3, 25, 8, '#fff6e6', 3);
    art.me(s.x, y + 22, 0.9, { a: [-40, 34 - high * 72], b: [40, 34 - high * 72], c: [-30, 50 - high * 8 + Math.sin(clock * 12) * 2], d: [30, 50 - high * 8 - Math.sin(clock * 12) * 2], front: true });
    if (s.score < 4) p.label('按住左右移動，影子對準黃色雪堆', 320, 450, 22);
  },
});
