import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { mix, run, type Point } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), f0: friends[0]!, f1: friends[1]!, f2: friends[2]!, f3: friends[3]!, f4: friends[4]! },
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
      const y = 322 - Math.abs(Math.sin(g.x * 0.09)) * 3;
      /* 一手端盤子走過來，吃飽的搖搖手 */
      line[g.color]!(g.x + 40, 354, 0.82, { ...run(g.x * 0.09, 0.8), a: g.full ? [-34, 20] : [-36, 42], b: g.full ? [36, -30 + Math.sin(clock * 14) * 8] : [28, 28], front: !g.full });
      if (g.full) {
        p.box(g.x + 6, y - 78, 60, 30, 12, '#fff', 3);
        p.text('飽了', g.x + 36, y - 62, 18);
        continue;
      }
      p.oval(g.x, y + 18, 33, 11, '#fff', 4);
      p.oval(g.x - 7, y + 12, 17, 9, '#fffdf8', 2.5);
      if (g.served) p.oval(g.x + 8, y + 13, 16, 8, '#c9812f', 2.5);
    }
    for (const x of [120, 292]) p.box(x, 214, 16, 62, 4, '#b57a42', 4);
    p.box(104, 202, 220, 18, 7, '#e0a468', 4);
    /* 湯杓從鍋子裡往前上方甩 */
    const q = s.wait ? Math.min(1, (0.3 - s.wait) / 0.09) * Math.min(1, s.wait / 0.12) : 0;
    const ladle = mix([rules.PLATE - 84, 134], [rules.PLATE - 66, 62], q);
    const grip = mix([rules.PLATE - 122, 122], [rules.PLATE - 118, 92], q);
    const local = ([x, y]: Point): Point => [x - 164, y - 204 + 62];
    p.line([grip[0], grip[1], ladle[0], ladle[1]], O, 8);
    p.ball(ladle[0], ladle[1], 12, '#dfe6f0', 3.5);
    art.me(164, 204, 1, { a: [-26, 26, 12], b: local(grip), r: q * 0.08, front: true });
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
