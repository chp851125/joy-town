import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { mix } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), foe: friends[3]!, host: friends[4]! },
  status: (s) => `${heartText(s.hearts)}　答對 ${s.score} 題`,
  end: (s) => ['節目結束', `答對 ${s.score} 題，對手 999 分。${s.score > 25 ? '對手開始冒汗了。' : '主持人問空空懂不懂，空空說好。'}`],
  draw(p, s, art, clock) {
    p.bg('#6a63b8');
    for (let i = 0; i < 9; i++) p.poly([320, -60, i * 100 - 120, 340, i * 100 - 70, 340], i % 2 ? '#7a73c8' : '#7069c0', 0);
    p.box(-10, 340, 660, 150, 0, '#4b4a8f', 4);
    p.box(70, 26, 500, 116, 22, '#fffdf8', 5);
    p.text(s.q.text, 320, 72, 34);
    p.box(110, 106, 420, 16, 8, '#e4dce0', 0);
    const left = Math.max(0, 1 - s.t / s.limit);
    if (left > 0.03) p.box(110, 106, 420 * left, 16, 8, left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    const beat = Math.sin(clock * 14);
    /* 答對拍鈴歡呼，答錯抱頭 */
    art.me(96, 352, 1.12, s.last === 'right' ? { a: [-34, -40 + beat * 5], b: [46, 0], up: Math.abs(beat) * 8, front: true } : s.last === 'wrong' ? { a: [-16, -24, 14], b: [16, -24, 14], front: true, dizzy: true, r: 0.08 } : { a: [-27, 22, 14], b: [42, -26 + Math.sin(clock * 5) * 3] });
    art.host(320, 348, 1, { a: [-30, 24], b: [15, 14, 20], front: true, hold: () => { p.line([13, 10, 20, 30], O, 8); p.ball(12, 8, 7, '#dfe6f0', 3); } });
    /* 對手的手慢慢靠近鈴 */
    const reach = Math.min(1, s.t / s.limit);
    art.foe(544, 352, 1.12, { a: mix([-38, -38], [-46, 0], reach), b: [27, 22, 14], front: true, r: -reach * 0.06 });
    for (const [x, down] of [[148, s.last === 'right'], [492, s.last === 'wrong']] as const) {
      p.ball(x, down ? 291 : 287, 5, '#fff', 3);
      p.oval(x, 297, 17, down ? 7 : 10, '#ffd23f', 3.5);
    }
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
