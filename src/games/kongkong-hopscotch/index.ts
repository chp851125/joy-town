import { kongkong } from '../../art/characters';
import { type Act } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `${heartText(s.hearts)}　跳了 ${s.score} 格`,
  end: (s) => ['池塘很涼', `跳了 ${s.score} 格。${s.score > 60 ? '青蛙們開始抄筆記。' : '青蛙說牠從小就會了。'}`],
  draw(p, s, art, clock) {
    p.bg('#c4f1ea');
    p.box(-10, 190, 660, 300, 0, '#6fc9f5', 4);
    for (let i = 0; i < 9; i++) p.ball(i * 84 - 10, 186 - (i % 3) * 8, 40, i % 2 ? '#8fd07a' : '#7cc46a', 0);
    p.box(-10, 196, 660, 20, 0, '#6fc9f5', 0);
    for (let i = 0; i < 9; i++) p.line([(i * 83 + clock * -40 + 700) % 700 - 30, 240 + (i * 47) % 220, (i * 83 + clock * -40 + 700) % 700, 240 + (i * 47) % 220], '#ffffff90', 4);
    const x0 = 250 - s.shift;
    const x = (i: number) => x0 + i * rules.GAP;
    s.stumps.forEach((count, i) => {
      if (x(i) > 720) return;
      for (const d of count === 1 ? [0] : [-22, 22]) {
        p.oval(x(i) + d, 384, 28, 8, '#ffffff80', 0);
        p.box(x(i) + d - 17, 320, 34, 64, 8, i ? '#c98f60' : '#b57a42', 4);
        p.oval(x(i) + d, 320, 17, 7, '#f0d2a0', 3.5);
      }
    });
    if (s.safe && s.safe > 0.35) {
      /* 掉進水裡，兩手舉高 */
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(0, 0, 640, 384);
      p.ctx.clip();
      art.me(x(0), 400 + Math.sin(clock * 16) * 5, 1, { a: [-34, -42], b: [34, -42], dizzy: true });
      p.ctx.restore();
      p.oval(x(0), 384, 46, 10, '#fff', 3);
    } else {
      const air = Math.sin(s.hop * Math.PI);
      const wave = Math.sin(clock * 7) * 5;
      /* 單腳站時縮起一隻腳、張開手平衡；雙腳就踩滿兩根 */
      const pose: Act = s.stumps[0] === 1 ? { a: [-42, 0 + wave], b: [42, 0 - wave], c: [-20, 38, 8], d: [0, 56], r: wave * 0.008 } : { a: [-34, 18], b: [34, 18], c: [-22, 56], d: [22, 56] };
      art.me(x(0), 324, 1, { ...pose, up: air * 46, ...(air > 0.3 ? { a: [-36, -36], b: [36, -36] } : {}) });
    }
    p.box(40, 412, 250, 54, 18, '#fffdf8', 4);
    p.text('← 一根：單腳', 165, 440, 23);
    p.box(350, 412, 250, 54, 18, '#fffdf8', 4);
    p.text('兩根：雙腳 →', 475, 440, 23);
  },
});
