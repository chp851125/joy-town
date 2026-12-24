import { friends, kongkong } from '../../art/characters';
import { type Act } from '../../game-kit/doll';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[1]!, c: friends[2]! },
  status: (s) => `彈了 ${s.bounces} 下，評審 ${s.judge || '—'} 分`,
  end: (s) => ['噗通', `彈了 ${s.bounces} 下，總分 ${s.score}。${s.bounces > 20 ? '溫泉水只剩一半。' : '危險動作，請勿模仿空空。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffe0c4');
    p.poly([0, 220, 130, 110, 260, 210, 420, 90, 640, 220, 640, 330, 0, 330], '#e8b8a0', 0);
    for (let i = 0; i < 5; i++) p.arc(60 + i * 130, 330 - ((clock * 26 + i * 37) % 110), 14, -1.3, 1.3, '#ffffff90', 6);
    [art.a, art.b, art.c].forEach((judge, i) => {
      const x = 190 + i * 130;
      judge(x, 114, 0.6, s.judgeT ? { a: [-27, -48], b: [27, -48] } : {});
      if (!s.judgeT) return;
      p.box(x - 25, 8, 50, 36, 8, '#fff', 3.5);
      p.text(s.judge, x, 27, 25, s.judge === 10 ? '#ff5d73' : undefined);
    });
    p.box(170, 108, 300, 16, 6, '#c98f60', 4);
    p.box(-10, 380, 660, 110, 0, '#7bd3ee', 4);
    /* 水面上的亮帶就是可以按的範圍 */
    p.box(-10, 380 - s.window, 660, s.window, 0, '#ffffff40', 0);
    p.box(-10, 380 - s.window * 0.25, 660, s.window * 0.25, 0, '#ffd23f80', 0);
    for (let i = 0; i < 8; i++) p.line([i * 90 + Math.sin(clock * 2) * 10, 412 + (i % 3) * 20, i * 90 + 34 + Math.sin(clock * 2) * 10, 412 + (i % 3) * 20], '#fff', 4);
    for (const x of [0, 588]) for (let i = 0; i < 3; i++) p.oval(x + 26, 380 + i * 36, 46, 24, i % 2 ? '#a79bb0' : '#b9b3cc', 4);
    /* 太高就把身體畫在畫面上緣內 */
    const y = Math.max(44, 328 - s.y);
    if (s.over) {
      /* 頭下腳上，只剩兩隻腳在外面 */
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(0, 0, 640, 384);
      p.ctx.clip();
      art.me(s.x, 384, 0.9, { mid: true, r: Math.PI, c: [-15 + Math.sin(clock * 14) * 5, 56], d: [15 + Math.sin(clock * 14) * 5, 56] });
      p.ctx.restore();
    } else {
      /* 高的時候縮起來翻跟斗，快到水面就把手腳打開 */
      const q = Math.min(1, Math.max(0, s.y - 40) / 90);
      const spin = s.bounces && s.judge > 4 ? Math.min(1, Math.max(0, (s.vy + 420) / 840)) : 0;
      const pose: Act = { a: [-38 + q * 12, -30 + q * 54, q * 14], b: [38 - q * 12, -30 + q * 54, q * 14], c: [-14, 58 - q * 15], d: [14, 58 - q * 15] };
      art.me(s.x, y, 0.84, { ...pose, mid: true, front: q > 0.5, r: spin * Math.PI * 2 * -s.way });
    }
    p.oval(s.x, 384, 30, 6, '#4fb0d0', 0);
    p.label('腳碰到黃色水面時按一下', 320, 452, 23);
  },
});
