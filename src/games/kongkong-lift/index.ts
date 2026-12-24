import { friends, kongkong } from '../../art/characters';
import { cloud } from '../../art/props';
import { O } from '../../art/draw';
import { flat, sit } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[1]!, c: friends[2]!, d: friends[3]! },
  art: { cloud: cloud(0, 0, 1.4) },
  status: (s) => `${heartText(s.hearts)}　坐上去 ${s.count} 位`,
  end: (s) => ['纜車停駛', `送了 ${s.count} 位上山。${s.count > 25 ? '山頂已經站不下了。' : '剩下的決定用走的。'}`],
  draw(p, s, art, clock) {
    const line = [art.me, art.a, art.b, art.c, art.d];
    p.bg('#cfeaff');
    art.cloud(130, 80, 1);
    art.cloud(480, 60, 1.3);
    p.poly([0, 330, 150, 190, 280, 300, 440, 150, 640, 310, 640, 480, 0, 480], '#e4f1fb', 0);
    p.poly([440, 150, 486, 194, 452, 188, 430, 200, 402, 188], '#fff', 0);
    p.box(-10, 370, 660, 130, 0, '#fff', 4);
    p.line([0, 60, 640, 60], O, 5);
    for (const c of s.chairs) {
      const x = c.x;
      const y = c.rider >= 0 ? 306 - Math.max(0, rules.SEAT - x) * 0.5 : 306;
      p.line([x + 34, 60, x + 34, y + 10], O, 6);
      p.box(x - 34, y + 6, 72, 18, 8, '#ff6f61', 4);
      p.box(x + 26, y - 44, 14, 62, 7, '#ff8a7a', 4);
      if (c.rider >= 0) line[c.rider]!(x - 4, y + 26, 0.8, { ...sit(clock * 5), a: [-30, 30], b: [34, -34 + Math.sin(clock * 6) * 6], c: [-14, 58 + Math.sin(clock * 5) * 3], d: [14, 58 - Math.sin(clock * 5) * 3] });
    }
    /* 正在等的那一位，後面排隊 */
    for (let i = 4; i > 0; i--) line[(s.count + i) % 5]!(rules.SEAT - i * 54, 392, 0.78, { sy: 1 + Math.sin(clock * 3 + i) * 0.015, a: [-30, 24 + Math.sin(clock * 3 + i) * 3] });
    p.box(rules.SEAT - 30, 364, 60, 46, 10, '#eaf5ff', 4);
    /* 屁股往後翹，等椅子來 */
    line[s.count % 5]!(rules.SEAT, s.fall ? 404 : 368, 0.8, s.fall ? flat : { a: [-34, 10], b: [34, 10], c: [-15, 52, 8], d: [15, 52, 8], sy: 0.95, r: Math.sin(clock * 4) * 0.03 });
    p.box(rules.SEAT - 36, 408, 72, 10, 5, '#7ddc9a', 3);
    p.label('椅子到綠線上面時按一下', 420, 440, 22);
  },
});
