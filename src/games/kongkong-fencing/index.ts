import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { run, type Act } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import type { Pen } from '../../game-kit/pen';
import * as rules from './logic';

const sword = (p: Pen, x: number, y: number, way: number, long: number) => {
  p.line([x, y, x + way * long, y - 4], O, 8);
  p.line([x, y, x + way * long, y - 4], '#e6edf5', 4);
  p.line([x + way * 4, y - 9, x + way * 4, y + 8], '#ffb02e', 6);
};
export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[1]!, c: friends[3]!, boss: friends[2]! },
  status: (s) => `${heartText(s.hearts)}　打倒 ${s.beaten} 位`,
  end: (s) => ['謝幕', `打倒 ${s.beaten} 位。${s.beaten > 35 ? '臨時演員說要加薪。' : '觀眾還沒坐熱。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffe0b0');
    p.ball(320, 130, 74, '#ffb98a', 0);
    p.poly([0, 330, 120, 200, 240, 300, 420, 180, 640, 320], '#f3c690', 0);
    p.box(-10, 322, 660, 170, 0, '#c98f60', 4);
    for (let y = 350; y < 480; y += 32) p.line([0, y, 640, y], '#b57a42', 3);
    for (const side of [0, 1]) p.box(side ? 580 : -10, -10, 70, 380, 10, '#d9455a', 4);
    p.box(-10, -10, 660, 44, 10, '#d9455a', 4);
    p.oval(320, 330, rules.REACH, 14, '#ffffff50', 0);
    for (const e of s.enemies) {
      const x = 320 + e.side * e.d;
      const body = [art.a, art.b, art.c, art.boss][e.kind]!;
      const gone = 0.5 - e.down;
      const helmet = () => e.kind === 3 && p.box(-25, -48, 50, 26, 9, '#8a93b0', 3.5);
      if (e.down) {
        body(x + e.side * gone * 240, 280 - gone * 260, e.kind === 3 ? 1.1 : 0.88, { mid: true, dizzy: true, r: e.side * gone * 9, a: [-38, -20], b: [38, -20], c: [-24, 50], d: [24, 50], hold: helmet });
        continue;
      }
      /* 舉著劍跑過來 */
      const reach: Act = e.side > 0 ? { a: [-36, 8] } : { b: [36, 8] };
      body(x, 332, e.kind === 3 ? 1.1 : 0.88, { ...run(e.d * 0.1), ...reach, front: true, r: -e.side * 0.08, hold: () => { helmet(); sword(p, -e.side * 38, 8, -e.side, 40); } });
    }
    /* 弓箭步往前刺，另一手往後揚 */
    const f = s.face;
    const q = s.swing ? Math.sin((s.swing / 0.16) * Math.PI * 0.8 + 0.3) : 0;
    const tip = [f * (34 + q * 18), 4] as const;
    const back = [-f * 34, s.stun ? 10 : -22 - q * 8] as const;
    const [front, rear] = [[f * (20 + q * 18), 56], [-f * (22 + q * 10), 56]] as const;
    art.me(320 + q * f * 14, 334, 1.05, {
      a: f > 0 ? back : tip, b: f > 0 ? tip : back, c: f > 0 ? rear : front, d: f > 0 ? front : rear, front: true, dizzy: s.stun > 0,
      r: s.stun ? Math.sin(clock * 30) * 0.15 : q * f * 0.12,
      hold: () => {
        p.box(-23, -28, 46, 9, 3, '#ff6f86', 3);
        p.line([-f * 23, -24, -f * 38, -20 + Math.sin(clock * 9) * 4], '#ff6f86', 6);
        sword(p, tip[0], tip[1], f, 46 + q * 34);
      },
    });
    if (s.beaten < 3) p.label('敵人走進亮圈再出手', 320, 430, 24);
  },
});
