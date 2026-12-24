import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，喝完 ${s.bottles} 瓶`,
  end: (s) => ['牛奶時間結束', `喝完 ${s.bottles} 瓶，嗆到 ${s.chokes} 次。${s.bottles > 9 ? '喝進去的，都從另一頭流出來了。' : '空空說好，再來一瓶。'}`],
  draw(p, s, art, clock) {
    p.bg('#c4f1ea');
    for (let x = 0; x < 640; x += 64) for (let y = 0; y < 330; y += 55) p.box(x + 2, y + 2, 60, 51, 6, '#d4f6f1', 0);
    p.box(-10, 330, 660, 170, 0, '#e8c08a', 4);
    for (let i = 0; i < 3; i++) p.arc(70 + i * 40, 270 - ((clock * 24 + i * 30) % 90), 12, -1.2, 1.2, '#ffffffb0', 5);
    if (s.cough) {
      /* 彎腰咳，兩手撐膝蓋 */
      art.me(310, 344, 1.35, { dizzy: true, a: [-22, 40, 14], b: [22, 40, 14], c: [-18, 56], d: [18, 56], front: true, r: -0.3 + Math.sin(clock * 40) * 0.03, sy: 0.92 });
      for (let i = 0; i < 6; i++) p.ball(236 - i * 17, 262 + Math.sin(clock * 9 + i) * 22 + i * 7, 7, '#fff', 2.5);
    } else {
      /* 一手插腰，一手舉瓶子，頭往後仰 */
      const lean = -0.1 - s.gulp * 0.5;
      art.me(292, 344, 1.35, { a: [-23, 27, 20], b: [66, -20], c: [-18, 56], d: [18, 56], r: lean, sx: 1 + s.choke * 0.12, front: true });
    }
    p.at(s.cough ? 470 : 366, s.cough ? 330 : 224 - s.gulp * 30, () => {
      p.box(-26, -58, 52, 116, 14, '#ffffff90', 4);
      const h = 104 * s.left;
      p.box(-20, 52 - h, 40, h, 9, '#fff', 0);
      p.box(-17, -80, 34, 24, 7, '#6fc9f5', 4);
      p.box(-20, -6, 40, 26, 0, '#ff8fa3', 0);
      p.text('奶', 0, 8, 18, '#fff');
    }, 1, s.cough ? 1.5 : -2 - s.gulp);
    if (!s.cough) p.ball(371, 232 - s.gulp * 30, 9, '#fff3dc', 4);
    p.box(36, 96, 34, 210, 17, '#fff', 4);
    p.box(40, 100, 26, 62, 13, '#ffc2cc', 0);
    const h = 200 * s.choke;
    if (h > 8) p.box(42, 302 - h, 22, h - 1, 10, s.choke > 0.7 ? '#ff5d73' : '#ffd23f', 0);
    p.label(s.choke > 0.7 ? '危險！' : '嗆到', 53, 76, 20, s.choke > 0.7 ? '#ff5d73' : O);
    p.box(574, 96, 34, 210, 17, '#fff', 4);
    p.box(578, 100 + 202 * (1 - s.left), 26, 202 * s.left, 12, '#a9dcf5', 0);
    p.label('牛奶', 591, 76, 20);
    for (let i = 0; i < Math.min(14, s.bottles); i++) p.box(60 + i * 38, 404, 24, 48, 7, '#fff');
    p.label(s.cough ? '咳咳咳…' : '按一下喝一口，紅了就停一下', 320, 376, 22);
  },
});
