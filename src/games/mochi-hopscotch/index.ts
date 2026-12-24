import { mochi, mochiFlat } from '../../art/characters';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: mochi(false), flat: mochiFlat() },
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
    if (s.safe && s.safe > 0.35) art.flat(x(0), 372, 1);
    else {
      const y = 262 - Math.sin(s.hop * Math.PI) * 44;
      const legs = s.stumps[0] === 1 ? [0] : [-20, 20];
      for (const d of legs) p.line([x(0) + d * 0.6, y + 22, x(0) + d, y + 52], '#5b3a48', 9);
      art.me(x(0), y, 1.15);
    }
    p.box(40, 412, 250, 54, 18, '#fffdf8', 4);
    p.text('← 一根：單腳', 165, 440, 23);
    p.box(350, 412, 250, 54, 18, '#fffdf8', 4);
    p.text('兩根：雙腳 →', 475, 440, 23);
  },
});
