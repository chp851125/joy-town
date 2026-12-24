import { friends, mochi } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: mochi(), f0: friends[0]!, f1: friends[1]!, f2: friends[2]!, f3: friends[3]!, f4: friends[4]! },
  status: (s) => heartText(s.hearts),
  end: (s) => ['咖哩見底了', `拿到 ${s.score} 分。${s.score > 45 ? '大家都說要再來一盤。' : '地板吃得比客人多。'}`],
  draw(p, s, art, clock) {
    const line = [art.f0, art.f1, art.f2, art.f3, art.f4];
    p.bg('#bfe8c0');
    p.poly([0, 200, 160, 110, 330, 190, 500, 100, 640, 180, 640, 300, 0, 300], '#9ed8a2', 0);
    p.box(-10, 270, 660, 230, 0, '#e8d3a0', 4);
    /* 咖哩會落在這裡 */
    p.oval(rules.PLATE, 366, 46, 14, '#ffb35c90', 0);
    for (const g of s.guests) {
      const y = 322 + Math.abs(Math.sin(clock * 8 + g.color)) * -5;
      line[g.color]!(g.x + 34, y, 1);
      if (g.full) {
        p.box(g.x + 6, y - 78, 60, 30, 12, '#fff', 3);
        p.text('飽了', g.x + 36, y - 62, 18);
        continue;
      }
      p.oval(g.x, y + 18, 33, 11, '#fff', 4);
      p.oval(g.x - 7, y + 12, 17, 9, '#fffdf8', 2.5);
      if (g.served) p.oval(g.x + 8, y + 13, 16, 8, '#c9812f', 2.5);
    }
    art.me(rules.PLATE - 160, 120, 1.25);
    p.line([rules.PLATE - 128, 118, rules.PLATE - 92, s.wait > 0.15 ? 70 : 128], O, 8);
    p.ball(rules.PLATE - 90, s.wait > 0.15 ? 68 : 130, 12, '#dfe6f0', 3.5);
    p.box(rules.PLATE - 122, 148, 92, 58, 14, '#8a93b0', 4);
    p.oval(rules.PLATE - 76, 148, 46, 13, '#c9812f', 4);
    for (const q of s.shots) {
      const x = rules.PLATE - 90 + 90 * q.t;
      const y = 90 + 250 * q.t - Math.sin(q.t * Math.PI) * 90;
      p.ball(x, y, 13, '#c9812f', 3);
      p.ball(x - 12, y - 8, 5, '#c9812f', 2);
    }
    p.label('咖哩半秒後落在橘色圈，早一點丟', 320, 440, 23);
  },
});
