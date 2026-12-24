import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { TOP, BOTTOM } = rules;
const [CX, CY] = [270, 224];
const body = (p: Pen, kind: number, color: string, lw = 5) => {
  if (kind === 0) p.oval(0, 0, 138, 130, color, lw);
  if (kind === 1) { p.ball(0, 22, 112, color, lw); p.ball(0, -66, 64, color, lw); p.ball(0, 22, 109, color, 0); }
  if (kind === 2) p.oval(0, 6, 146, 118, color, lw);
  if (kind === 3) p.oval(0, 0, 120, 136, color, lw);
};
export default quick(rules, {
  status: (s) => `${rules.fruits[s.fruit]!.name}　削了 ${Math.floor(s.done * 100)}%，斷掉 ${s.breaks} 次`,
  end: (s) => ['水果拼盤完成', `四顆水果 ${s.score} 分。${s.score > 360 ? '皮長到可以拿來當圍巾。' : '斷掉的皮，泡茶剛剛好。'}`],
  draw(p, s, _art, clock, input) {
    const { ctx } = p;
    const { skin, meat } = rules.fruits[s.fruit]!;
    p.bg('#d5efe0');
    p.box(-10, 392, 660, 110, 0, '#e0b07c', 5);
    p.oval(CX, 398, 170, 26, '#fff', 5);
    p.at(CX, CY, () => {
      body(p, s.fruit, meat);
      if (s.fruit === 3) for (let i = 0; i < 70; i++) p.ball(Math.cos(i * 2.4) * Math.sqrt(i / 70) * 108, Math.sin(i * 2.4) * Math.sqrt(i / 70) * 122, 2.6, O, 0);
      /* 還沒削的皮在下面 */
      ctx.save();
      ctx.beginPath();
      const y = s.want - CY;
      if (s.done < 1) {
        ctx.moveTo(-170, 180);
        ctx.lineTo(-170, y - 16);
        for (let x = -170; x <= 170; x += 17) ctx.lineTo(x, y + Math.sin(x * 0.012) * 18);
        ctx.lineTo(170, 180);
        ctx.closePath();
        ctx.clip();
        body(p, s.fruit, skin);
        for (let i = 0; i < 12; i++) { const x = ((i * 53 + clock * (s.held ? 90 : 0)) % 300) - 150; p.oval(x, -80 + ((i * 47) % 190), 4, 2.5, '#ffffff70', 0); }
        p.oval(-60, 30, 20, 34, '#ffffff50', 0, 0.3);
      }
      ctx.restore();
      /* 刀痕，會跟著轉 */
      for (let i = 1; i < s.done * 9; i++) p.arc(0, -150 + i * 30, 160, 1.2 + Math.sin(clock + i) * 0.02, 1.95, '#00000010', 4);
      if (s.done >= 1) p.face(0, 0, 3.4);
      if (s.fruit !== 2) { p.line([0, -126, 8, -156], O, 7); p.oval(28, -152, 20, 9, '#6cc46a', 4, -0.3); } else for (let i = 0; i < 4; i++) p.oval((i - 1.5) * 26, -108, 20, 11, '#6cc46a', 4, (i - 1.5) * 0.4);
    });
    if (s.done < 1) {
      const w = rules.width(s);
      p.box(452, s.want - w, 96, w * 2, 12, '#7ddc9a90', 3);
      p.box(452, s.want - w * 0.55, 96, w * 1.1, 8, '#4fc07ab0', 0);
      /* 一直掛著的那條皮 */
      const long = Math.min(1, s.run * 1.3);
      if (s.run > 0.01) {
        const pts: number[] = [];
        for (let i = 0; i <= 26 * long + 2; i++) pts.push(408 + Math.sin(i * 0.8 + clock * 2) * 20 + i * 1.6, s.want + i * ((BOTTOM + 90 - s.want) / 27));
        p.line(pts, O, 22);
        p.line(pts, skin, 15);
      }
    }
    /* 刀子 */
    const y = s.done < 1 ? s.knife : TOP;
    const good = s.off < rules.width(s);
    p.at(410, y, () => {
      p.poly([-14, 0, 96, -16, 104, 8, 0, 12], '#e6edf5', 4);
      p.box(98, -16, 90, 28, 12, '#5b7fc7', 4);
    }, 1, s.held ? Math.sin(clock * 30) * 0.01 : 0.1);
    for (let i = 0; i < s.breaks && i < 8; i++) p.arc(90 + i * 46, 446, 13, i, i + 4.6, skin, 9);
    p.label(s.done >= 1 ? '' : !s.held ? '按住開始削，跟著綠色的帶子上下移' : good ? '就是這樣' : '偏掉了！', 500, 34, input.hold ? 24 : 16, s.held && !good ? '#e0304a' : O);
  },
});
