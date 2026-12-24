import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { flat } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), a: friends[1]!, b: friends[3]!, c: friends[2]! },
  status: (s) => `${heartText(s.hearts)}　這次 ${rules.kilos(s.round)} 公斤`,
  end: (s) => ['手舉不起來了', s.best ? `最重舉到 ${s.best} 公斤。${s.best > 110 ? '評審懷疑鐵塊是空的。' : '明天連筷子都拿不動。'}` : '鐵塊動都沒動，空空也是。'],
  draw(p, s, art, clock) {
    p.bg('#d8cdf5');
    for (let i = 0; i < 5; i++) p.box(30 + i * 124, 70, 84, 150, 42, '#c9bbef', 0);
    p.box(-10, 300, 660, 190, 0, '#e8b888', 4);
    /* 評審 */
    p.box(60, 236, 520, 70, 10, '#8a6fb5', 4);
    [art.a, art.b, art.c].forEach((who, i) => who(150 + i * 170, 262, 0.7, s.result === 'up' ? { a: [-34, -36], b: [34, -36], up: Math.abs(Math.sin(clock * 8 + i)) * 8 } : { a: [-26, 24, 12], b: [26, 24, 12] }));
    p.box(60, 236, 520, 70, 10, '#8a6fb5', 4);
    for (let i = 0; i < 3; i++) p.box(122 + i * 170, 250, 56, 38, 8, '#fff'), p.text(s.result === 'up' ? '過' : s.result === 'drop' ? '×' : '？', 150 + i * 170, 270, 22, s.result === 'up' ? '#2f9f5a' : O);
    p.box(170, 416, 300, 30, 8, '#75606c', 4);
    /* 手跟著槓往上 */
    const lift = s.result === 'drop' ? 0 : s.result === 'up' ? 1 : s.power;
    const shake = !s.result && lift > 0.05 ? Math.sin(clock * 40) * 1.6 : 0;
    const hand = 34 - lift * 88;
    const bar = 416 + (hand - 62) * 1.2 + shake;
    const tilt = s.result ? 0 : s.push * 0.05;
    const size = Math.min(58, 26 + s.round * 4);
    const plates = () => p.at(320, bar, () => {
      p.box(-172, -5, 344, 10, 5, '#c9d2e0', 3.5);
      for (const d of [-1, 1]) {
        p.box(d * 148 - 12, -size, 24, size * 2, 8, '#ff7f96', 4);
        p.box(d * 122 - 9, -size * 0.75, 18, size * 1.5, 7, '#6fc9f5', 4);
      }
    }, 1, tilt);
    if (s.result === 'drop') {
      art.me(320, 418, 1.2, flat);
      plates();
    } else {
      const low = lift < 0.5;
      art.me(320, 416, 1.2, { a: [-46, hand, 8], b: [46, hand, 8], c: [-22, 56, low ? 12 : 3], d: [22, 56, low ? 12 : 3], sy: 1 - (1 - lift) * 0.08 });
      plates();
      for (const d of [-1, 1]) p.ball(320 + d * 55, bar + d * 55 * tilt, 8, '#fff3dc', 3.5);
    }
    p.box(140, 26, 360, 26, 13, '#fff', 4);
    if (s.power > 0.05) p.box(144, 30, 352 * Math.min(1, s.power), 18, 9, '#ffd23f', 0);
    p.box(140, 58, 360 * Math.max(0, s.left / rules.LIMIT), 8, 4, s.left < 2 ? '#ff5d73' : '#7ddc9a', 0);
    for (const [d, x] of [[-1, 74], [1, 566]] as const) {
      const on = !s.rest && s.last !== d;
      p.box(x - 50, 356, 100, 76, 18, on ? '#ffd23f' : '#fff', 4);
      p.text(d < 0 ? '← 左' : '右 →', x, 395, 25, on ? O : '#b9a4ae');
    }
  },
});
