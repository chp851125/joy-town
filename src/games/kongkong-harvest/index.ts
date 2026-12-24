import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const { SIZE, LEFT, ME } = rules;
export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => heartText(s.hearts),
  end: (s) => ['收工了', `割了 ${s.score} 把稻子。${s.score > 700 ? '夠煮一年份的飯。' : '稻草人說牠本來就站在那裡，空空說好。'}`],
  draw(p, s, art, clock) {
    p.bg('#c9a26a');
    for (const r of s.rows) r.cells.forEach((cell, i) => {
      const x = LEFT + i * SIZE;
      if (cell === 'cut') return p.line([x + 12, r.y + 40, x + 44, r.y + 40], '#b58d56', 3);
      if (cell === 'rice' || cell === 'gold') {
        p.box(x + 1, r.y + 1, SIZE - 2, SIZE - 2, 8, cell === 'gold' ? '#ffd23f' : '#f0d27a', 0);
        for (let n = 0; n < 3; n++) p.line([x + 14 + n * 14, r.y + 48, x + 12 + n * 14 + Math.sin(clock * 2 + x) * 2, r.y + 12], cell === 'gold' ? '#fff6c0' : '#c9a040', 4);
        if (cell === 'gold') p.star(x + 28, r.y + 26, 12, '#fff');
        return;
      }
      p.box(x + 1, r.y + 1, SIZE - 2, SIZE - 2, 8, '#dcb877', 0);
      if (cell === 'rock') p.oval(x + 28, r.y + 32, 23, 18, '#b9b3cc', 3.5);
      else {
        p.line([x + 28, r.y + 52, x + 28, r.y + 20], '#8a5f3a', 6);
        p.line([x + 8, r.y + 32, x + 48, r.y + 32], '#8a5f3a', 6);
        p.box(x + 16, r.y + 26, 24, 20, 4, '#6fc9f5', 2.5);
        p.ball(x + 28, r.y + 14, 11, '#fff6e6', 3);
        p.poly([x + 12, r.y + 8, x + 28, r.y - 8, x + 44, r.y + 8], '#ff9a4a', 3);
      }
    });
    if (s.safe && Math.floor(s.safe * 10) % 2) return;
    p.at(s.x, ME, () => {
      for (const x of [-34, 34]) p.box(x - 9, 0, 18, 38, 7, '#5b5470', 3.5);
      p.box(-27, -10, 54, 64, 12, '#ff6f61', 4);
      p.box(-40, -26, 80, 18, 7, '#dfe6f0', 4);
      for (let i = 0; i < 6; i++) p.line([-32 + i * 13, -26, -32 + i * 13 + Math.sin(clock * 40) * 3, -34], O, 3);
      /* 坐在車上握著把手，車子往哪邊歪就往哪邊傾 */
      const jolt = Math.sin(clock * 24) * 1.5;
      p.line([-24, 4, 24, 4], O, 7);
      art.me(0, 58 + jolt, 0.62, { a: [-37, -24 - jolt], b: [37, -24 - jolt], c: [-17, 46], d: [17, 46], front: true, hold: () => { p.oval(0, -36, 34, 9, '#ffd98a', 3.5); p.oval(0, -42, 18, 11, '#ffd98a', 3.5); } });
    });
  },
});
