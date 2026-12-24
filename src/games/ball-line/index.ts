import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const colors = ['#ff7f96', '#6fc9f5', '#ffd23f', '#7ddc9a'];
export default quick(rules, {
  status: (s) => `剩 ${s.balls} 顆球，連成 ${s.made} 條線`,
  end: (s) => ['球推完了', `連成 ${s.made} 條線，${rules.prize(s.made) ? `換到${rules.prize(s.made)}！` : '再差一點就有銅賞。'}球自己說它本來想進隔壁洞。`],
  draw(p, s) {
    p.bg('#6b5aa6');
    for (let i = 0; i < 14; i++) p.ball(20 + (i % 2) * 600, 26 + Math.floor(i / 2) * 70, 10, colors[i % 4]!, 3);
    p.box(140, 20, 360, 448, 24, '#8a5a3c', 5);
    p.box(156, 36, 328, 418, 14, '#5fb58a', 3);
    p.box(156, 330, 328, 124, 14, '#e0a468', 3);
    /* 按住時亮出目前力道會到的那一排 */
    if (s.hold) p.box(164, rules.hole(rules.rowOf(s.power) * 4).y - 29, 312, 58, 14, '#ffffff40', 0);
    s.full.forEach((full, i) => {
      const { x, y } = rules.hole(i);
      const win = full && rules.lines.some((l) => l.includes(i) && l.every((q) => s.full[q]));
      p.ball(x, y, 25, win ? '#ffd23f' : '#3c6e58', 4);
      if (full) {
        p.ball(x, y, 19, colors[i % 4]!, 3);
        p.ball(x - 6, y - 7, 4, '#ffffffb0', 0);
      }
    });
    const ball = (x: number, y: number, r: number) => { p.ball(x, y, r, '#ff7f96', 4); p.ball(x - r * 0.3, y - r * 0.35, r * 0.2, '#ffffffc0', 0); };
    if (s.roll) {
      const t = 1 - (1 - s.roll.t) ** 2;
      ball(s.roll.x + (s.roll.tx - s.roll.x) * t, 410 + (s.roll.ty - 410) * t, 22 - t * 3);
    } else if (s.balls > 0) {
      p.ctx.setLineDash([4, 12]);
      p.line([s.x, 380, s.x, 330], '#fff', 5);
      p.ctx.setLineDash([]);
      ball(s.x, 410 + (s.hold ? s.power * 14 : 0), 22);
    }
    p.box(540, 100, 56, 280, 18, '#fff', 4);
    for (let i = 0; i < 4; i++) {
      p.box(546, 106 + i * 67, 44, 63, 8, s.hold && rules.rowOf(s.power) === i ? '#ffd23f' : '#eee4f4', 0);
      p.text(`${i + 1} 排`, 568, 138 + i * 67, 16);
    }
    if (s.hold) p.poly([538, 374 - s.power * 268, 520, 362 - s.power * 268, 520, 386 - s.power * 268], '#ff5d73');
    p.label(s.hold ? '放開推出去' : '按住集力', 568, 408, 17);
    rules.prizes.forEach(([name, need], i) => {
      p.box(26, 120 + i * 66, 92, 54, 12, s.made >= need ? '#ffd23f' : '#fff');
      p.text(name, 72, 138 + i * 66, 17);
      p.text(`${need} 條線`, 72, 160 + i * 66, 15, O);
    });
    for (let i = 0; i < s.balls; i++) p.ball(34 + (i % 4) * 26, 352 + Math.floor(i / 4) * 28, 10, colors[i % 4]!, 3);
  },
});
