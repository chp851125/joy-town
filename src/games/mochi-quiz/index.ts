import { friends, mochi } from '../../art/characters';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: mochi(), foe: friends[3]!, host: friends[4]! },
  status: (s) => `${heartText(s.hearts)}　答對 ${s.score} 題`,
  end: (s) => ['節目結束', `答對 ${s.score} 題，對手 999 分。${s.score > 25 ? '對手開始冒汗了。' : '觀眾說重在參與。'}`],
  draw(p, s, art, clock) {
    p.bg('#6a63b8');
    for (let i = 0; i < 9; i++) p.poly([320, -60, i * 100 - 120, 340, i * 100 - 70, 340], i % 2 ? '#7a73c8' : '#7069c0', 0);
    p.box(-10, 340, 660, 150, 0, '#4b4a8f', 4);
    p.box(70, 26, 500, 116, 22, '#fffdf8', 5);
    p.text(s.q.text, 320, 72, 34);
    p.box(110, 106, 420, 16, 8, '#e4dce0', 0);
    const left = Math.max(0, 1 - s.t / s.limit);
    if (left > 0.03) p.box(110, 106, 420 * left, 16, 8, left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    const nod = s.last === 'right' ? Math.abs(Math.sin(clock * 14)) * 14 : 0;
    art.me(110, 252 - nod, 1.35, s.last === 'wrong' ? 0.3 : 0);
    art.host(320, 236, 1.05);
    /* 對手的手慢慢靠近鈴 */
    art.foe(530 - Math.min(1, s.t / s.limit) * 22, 252, 1.35);
    for (const [x, text, color] of [[110, s.score, '#ff8fa3'], [530, 999, '#6fc9f5']] as const) {
      p.box(x - 62, 296, 124, 62, 12, color, 4);
      p.box(x - 40, 310, 80, 34, 8, '#fffdf8', 3);
      p.text(text, x, 328, 24);
    }
    s.q.options.forEach((text, i) => {
      const color = s.rest && i === s.q.right ? '#9be8ae' : i ? '#a9dcf5' : '#ffc4d6';
      p.box(30 + i * 300, 376, 280, 82, 22, color, 5);
      p.text(`${i ? '→' : '←'}`, 62 + i * 300, 417, 24, '#ffffff');
      p.text(text, 180 + i * 300, 418, 34);
    });
  },
});
