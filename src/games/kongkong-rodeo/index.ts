import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { flat } from '../../game-kit/doll';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[1]!, c: friends[3]! },
  status: (s) => `撐了 ${s.time.toFixed(1)} 秒`,
  end: (s) => ['摔下來了', `撐了 ${s.time.toFixed(1)} 秒。${s.time > 30 ? '牛先累了，只是不好意思說。' : '牛連熱身都還沒做完。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffd9a0');
    for (let i = 0; i < 12; i++) [art.a, art.b, art.c][i % 3]!(i * 58 + 4, 196 + (i % 2) * 14, 0.56, { a: [-33, -34 + Math.sin(clock * 9 + i) * 9], b: [33, -34 - Math.sin(clock * 9 + i) * 9], up: Math.abs(Math.sin(clock * 5 + i)) * 8 });
    for (let x = -20; x < 660; x += 92) p.box(x, 180, 16, 90, 4, '#c98f60');
    for (const y of [196, 232]) p.box(-10, y, 660, 14, 4, '#e0a468');
    p.box(-10, 270, 660, 220, 0, '#f0c48a', 4);
    const hop = Math.abs(Math.sin(clock * 7)) * 10 + s.buck * 26;
    p.oval(320, 432, 130 - hop, 18, '#d9a468', 0);
    const lean = Math.sin(clock * 7) * 0.05 + s.tilt * 0.18;
    p.at(320, 340 - hop, () => {
      for (const x of [-70, -38, 40, 72]) p.box(x - 10, 34, 20, 52, 8, '#7d5a4a');
      p.line([-104, -10, -132, 12 + Math.sin(clock * 12) * 10], O, 7);
      p.oval(0, 6, 106, 50, '#9c6b52', 4);
      p.oval(-30, 0, 24, 18, '#fff6e6', 0);
      p.oval(40, 20, 18, 12, '#fff6e6', 0);
      p.poly([92, -56, 78, -86, 104, -66], '#fff6e6');
      p.poly([134, -56, 150, -86, 122, -66], '#fff6e6');
      p.oval(114, -30, 38, 34, '#9c6b52', 4);
      p.oval(120, -12, 27, 16, '#ffc9b5', 3.5);
      for (const x of [110, 130]) p.ball(x, -12, 3.5, O, 0);
      for (const x of [100, 128]) p.line([x - 7, -44, x + 5, -38], O, 5);
      if (!s.over) p.at(-6, -42, () => {
        /* 一手抓牛脖子上的繩子，一手在空中甩，兩腳夾著牛背 */
        const fling = Math.sin(clock * 9) * 8 - s.tilt * 10;
        art.me(0, 34, 1.16, { a: [-38, -34 + fling], b: [34, 28], c: [-34, 54, 10], d: [34, 54, 10], front: true, r: Math.sin(clock * 7) * 0.05 });
        p.line([40, 0, 92, -4], O, 5);
      }, 1, s.tilt);
    }, 1, lean);
    if (s.over) art.me(320 + Math.sign(s.tilt) * 210, 440, 1.16, flat);
    p.box(190, 30, 260, 26, 13, '#fff', 4);
    p.box(190 + 87, 33, 86, 20, 8, '#b9e8a8', 0);
    p.ball(320 + (s.tilt / rules.LIMIT) * 116, 43, 13, Math.abs(s.tilt) > 0.75 ? '#ff5d73' : '#ffd23f', 4);
    p.label('往左倒就按右邊，往右倒就按左邊', 320, 458, 21);
  },
});
