import { friends, mochi } from '../../art/characters';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: mochi(false), foe: friends[3]! },
  status: (s) => `${heartText(s.hearts)}　第 ${s.pitches} 球`,
  end: (s) => ['比賽結束', `打中 ${s.score} 顆，撐到第 ${s.pitches} 球。${s.score > 40 ? '投手把手套收起來了。' : '投手說他還有更多顆。'}`],
  draw(p, s, art, clock) {
    p.bg('#bdeaff');
    p.box(-10, 90, 660, 60, 0, '#7cc88a', 4);
    p.box(-10, 146, 660, 350, 0, '#a5df94', 0);
    p.poly([320, 170, 600, 330, 320, 500, 40, 330], '#e8c08a', 0);
    p.oval(320, 182, 64, 17, '#d9a86e', 3);
    const wind = s.wait && s.wait < 0.35 ? -0.25 : 0;
    art.foe(320, 142, 0.9, wind);
    p.poly([288, 430, 352, 430, 352, 450, 320, 474, 288, 450], '#fff', 4);
    p.at(548, 410, () => {
      art.me(0, 0, 1.5);
      p.at(-34, -6, () => {
        p.box(-8, -92, 18, 92, 8, '#e0a468', 4);
      }, 1, s.wait > 0.6 ? -1.8 : 0.35);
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
