import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { LEFT, RIGHT, LANE, FLOOR, SLOT } = rules;
export default quick(rules, {
  status: (s) => `剩 ${s.balls} 顆鋼珠`,
  end: (s) => ['鋼珠打完了', `總共 ${s.score} 分，${rules.prize(s.score) ? `換到${rules.prize(s.score)}！` : '差一點就有銅賞。'}釘子們辛苦了。`],
  draw(p, s, _art, clock) {
    p.bg('#c2495e');
    for (let i = 0; i < 12; i++) p.ball(20 + (i % 2) * 600, 30 + Math.floor(i / 2) * 84, 9, (i + Math.floor(clock * 3)) % 2 ? '#ffd23f' : '#fff', 3);
    p.box(LEFT - 26, 14, LANE - LEFT + 60, 452, 34, '#8a5a3c', 5);
    p.box(LEFT - 8, 34, LANE - LEFT + 26, 408, 24, '#fff3d6', 4);
    p.ball(300, 240, 92, '#ffe6ad', 0);
    p.star(300, 240, 70, '#ffdf8a', 0);
    p.box(RIGHT + 2, 110, 9, 332, 4, '#8a5a3c', 3);
    rules.slots.forEach((n, i) => {
      p.box(LEFT + i * SLOT + 3, 384, SLOT - 6, FLOOR - 384 + 8, 6, n > 50 ? '#ffd23f' : n > 20 ? '#ffb3c8' : n > 10 ? '#b9e2f7' : '#e4dce0', 2.5);
      p.text(n, LEFT + (i + 0.5) * SLOT, 400, 18);
    });
    for (const c of rules.cups) {
      p.poly([c.x - 17, c.y - 5, c.x + 17, c.y - 5, c.x + 12, c.y + 17, c.x - 12, c.y + 17], c.points > 100 ? '#ffd23f' : '#ff9fb8', 3);
      p.text(c.points, c.x, c.y + 7, 13);
    }
    for (const q of rules.pins) p.ball(q.x, q.y, q.r, '#d9a441', 2);
    for (const q of [...s.rest, ...(s.ball ? [s.ball] : [])]) {
      p.ball(q.x, q.y, rules.R, '#aeb9cc', 2.5);
      p.ball(q.x - 2.5, q.y - 2.5, 2.2, '#fff', 0);
    }
    /* 彈簧 */
    const y = 408 + s.pull * 30;
    for (let i = 0; i < 5; i++) p.line([LANE - 8, y + i * ((452 - y) / 5), LANE + 8, y + (i + 0.5) * ((452 - y) / 5)], '#7f8bb0', 4);
    p.box(LANE - 10, y - 4, 20, 9, 4, '#ff5d73', 3);
    if (!s.ball && s.balls > 0) p.ball(LANE, y - 13, rules.R, '#aeb9cc', 2.5);
    p.box(560, 170, 54, 200, 18, '#fff', 4);
    if (s.pull > 0.04) p.box(565, 365 - 190 * s.pull, 44, 190 * s.pull, 12, `hsl(${50 - s.pull * 50} 95% 62%)`, 0);
    p.label('力道', 587, 154, 18);
    p.label(s.hold ? '放開彈出去' : '按住拉彈簧', 580, 396, 17);
    rules.goals.forEach(([name, need], i) => {
      p.box(8, 150 + i * 62, 88, 52, 12, s.score >= need ? '#ffd23f' : '#fff');
      p.text(name, 52, 168 + i * 62, 17);
      p.text(`${need} 分`, 52, 188 + i * 62, 15, O);
    });
  },
});
