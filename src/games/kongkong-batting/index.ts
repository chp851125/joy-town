import { friends, kongkong } from '../../art/characters';
import { mix, type Point } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), foe: friends[3]! },
  status: (s) => `${heartText(s.hearts)}　第 ${s.pitches} 球`,
  end: (s) => ['比賽結束', `打中 ${s.score} 顆，撐到第 ${s.pitches} 球。${s.score > 40 ? '投手把手套收起來了。' : '投手說他還有更多顆。'}`],
  draw(p, s, art, clock) {
    p.bg('#bdeaff');
    p.box(-10, 90, 660, 60, 0, '#7cc88a', 4);
    p.box(-10, 146, 660, 350, 0, '#a5df94', 0);
    p.poly([320, 170, 600, 330, 320, 500, 40, 330], '#e8c08a', 0);
    p.oval(320, 182, 64, 17, '#d9a86e', 3);
    /* 投手抬腿、手往後拉，球出去時手甩下來 */
    const wind = s.wait && s.wait < 0.45 ? 1 - s.wait / 0.45 : 0;
    const threw = !s.wait && s.t < 0.35;
    art.foe(320, 176, 0.78, wind ? { a: [-34, -14], b: [36, 10 - wind * 54], c: [-24, 56 - wind * 24], r: wind * 0.16 } : threw ? { a: [-36, 6], b: [6, 34], c: [-22, 56], d: [16, 50], r: -0.18, front: true } : {});
    p.poly([288, 430, 352, 430, 352, 450, 320, 474, 288, 450], '#fff', 4);
    /* 揮棒：從右肩後面甩到左前方 */
    const q = s.wait > 0.5 ? Math.min(1, (0.9 - s.wait) / 0.14) : 0;
    const swing = s.pitches ? q : 0;
    const grip = mix([22, -16], [-38, 6], swing);
    const other: Point = [grip[0] - 3, grip[1] + 12];
    art.me(552, 474, 1.12, {
      a: other, b: grip, c: [-20 - swing * 6, 56], d: [18, 56 - swing * 4], r: -0.06 - swing * 0.08, front: true,
      hold: () => p.at(grip[0], grip[1] + 14, () => p.box(-7, -92, 15, 96, 7, '#e0a468', 4), 1, 0.45 - swing * 2.5),
    });
    if (!s.wait) for (const b of s.balls) {
      if (b.hit) continue;
      const q = rules.place(s, b);
      p.oval(q.x, q.y + q.r * 1.5, q.r * 0.8, q.r * 0.25, '#00000018', 0);
      p.ball(q.x, q.y, q.r, '#fff', 3.5);
      p.arc(q.x - q.r * 0.9, q.y, q.r * 0.8, -0.9, 0.9, '#ff5d73', 2.5);
      p.arc(q.x + q.r * 0.9, q.y, q.r * 0.8, Math.PI - 0.9, Math.PI + 0.9, '#ff5d73', 2.5);
    }
    if (s.pitches < 3) p.label('球分開後，每一顆都要點到', 320, 40 + Math.sin(clock * 3) * 2, 24);
  },
});
