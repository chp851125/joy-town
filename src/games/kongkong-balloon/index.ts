import { flavors, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { run } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const colors = ['#ff7f96', '#6fc9f5', '#7ddc9a', '#c9a0f5', '#ffd23f'];
export default quick(rules, {
  cast: { me: kongkong(), f0: kongkong(flavors[0]), f1: kongkong(flavors[1]), f2: kongkong(flavors[2]), f3: kongkong(flavors[3]), f4: kongkong(flavors[4]) },
  status: (s) => `${heartText(s.hearts)}　送出 ${s.served} 顆`,
  end: (s) => ['氣球發完了', `送出 ${s.served} 顆氣球。${s.served > 25 ? '遊樂園快要飛起來了。' : '空空的嘴巴兩頭都通，只好用打氣筒。'}`],
  draw(p, s, art, clock) {
    const crowd = [art.f0, art.f1, art.f2, art.f3, art.f4];
    p.bg('#bdeaff');
    p.arc(520, 180, 110, 0, Math.PI * 2, '#fff', 8);
    for (let i = 0; i < 6; i++) {
      const a = clock * 0.2 + (i * Math.PI) / 3;
      p.line([520, 180, 520 + Math.cos(a) * 110, 180 + Math.sin(a) * 110], '#fff', 5);
      p.ball(520 + Math.cos(a) * 110, 180 + Math.sin(a) * 110, 14, colors[i % 5]!, 3);
    }
    p.box(-10, 370, 660, 120, 0, '#a5df94', 4);
    const first = s.queue[0]!;
    const want = rules.sizes[first.want]!;
    if (s.fly) p.at(200 + (0.7 - s.fly) * 260, 180 - (0.7 - s.fly) * 60, () => {
      p.line([0, 40, 6, 110], O, 3);
      p.oval(0, 0, 42, 48, '#ffb98a', 4);
    });
    p.ctx.setLineDash([9, 8]);
    p.arc(200, 172, want.r, 0, Math.PI * 2, '#ff5d73', 4);
    p.ctx.setLineDash([]);
    if (s.r > 3) {
      const wobble = s.r > want.r + rules.OK ? Math.sin(clock * 50) * 2 : 0;
      p.ball(200 + wobble, 172, s.r, colors[first.color]!, 4);
      p.oval(200 - s.r * 0.35, 172 - s.r * 0.4, s.r * 0.16, s.r * 0.24, '#ffffffc0', 0);
    }
    p.line([200, 172 + s.r, 200, 300], O, 4);
    p.box(170, 296, 60, 74, 12, '#8a93b0', 4);
    p.box(180, 280, 40, 18, 7, '#dfe6f0', 4);
    /* 打氣筒：兩手抓著把手往下壓 */
    const push = s.pumping ? (Math.sin(clock * 16) + 1) / 2 : 0;
    const grip = 286 + push * 34;
    p.line([170, 362, 146, 362], O, 6);
    p.box(132, 330, 24, 42, 5, '#ff6f61', 4);
    p.line([144, 330, 144, grip], O, 6);
    p.line([128, grip, 160, grip], O, 9);
    art.me(92, 376, 1.12, { a: [34, (grip - 376) / 1.12 + 62], b: [58, (grip - 376) / 1.12 + 62], front: true, r: push * 0.1, sy: 1 - push * 0.06 });
    [...s.queue].reverse().forEach((g) => {
      const size = [0.75, 1, 1.35][g.want]!;
      crowd[g.color]!(g.x + 40, 372, size * 0.74, { ...run(g.x * 0.12 / size, 0.7), ...(g === first ? { a: [-36, -30 + Math.sin(clock * 9) * 6] } : {}) });
      if (g !== first && g.x > 620) return;
      p.box(g.x + 14, 262 - 40 * size, 52, 40, 14, '#fff', 3);
      p.text(rules.sizes[g.want]!.name, g.x + 40, 283 - 40 * size, 24);
    });
    p.label('按住打氣，吹到紅圈大小就放開', 320, 446, 23);
  },
});
