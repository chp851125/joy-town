import { kongkong } from '../../art/characters';
import { cheer } from '../../game-kit/doll';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const look = (color: string) => kongkong(color);
export default quick(rules, {
  cast: { p0: look(rules.parents[0]!.color), p1: look(rules.parents[1]!.color), p2: look(rules.parents[2]!.color), p3: look(rules.parents[3]!.color), k0: look(rules.kids[0]!.color), k1: look(rules.kids[1]!.color), k2: look(rules.kids[2]!.color), k3: look(rules.kids[3]!.color), k4: look(rules.kids[4]!.color), k5: look(rules.kids[5]!.color) },
  status: (s) => `${heartText(s.hearts)}　配對 ${s.streak} 組`,
  end: (s) => ['研究所下班了', `配對成功 ${s.streak} 組。${s.streak > 25 ? '可以開一間調色盤店了。' : '有幾個小孩看起來很困惑。'}`],
  draw(p, s, art, clock) {
    const big = [art.p0, art.p1, art.p2, art.p3];
    const small = [art.k0, art.k1, art.k2, art.k3, art.k4, art.k5];
    p.bg('#d8efe4');
    for (let i = 0; i < 6; i++) p.box(20 + i * 104, 14, 80, 46, 8, '#c6e4d6', 0);
    p.box(-10, 316, 660, 180, 0, '#b9d8cb', 4);
    const up = Math.min(1, s.t * 5);
    s.pair.forEach((kind, i) => {
      const x = 170 + i * 300;
      p.oval(x, 250, 82, 24, '#5b4a66', 4);
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(x - 100, 60, 200, 190);
      p.ctx.ellipse(x, 250, 80, 22, 0, 0, Math.PI);
      p.ctx.clip();
      big[kind]!(x, 400 - up * 120, 1.2, { a: [-34, -34 + Math.sin(clock * 8 + i) * 5], b: [34, -34 - Math.sin(clock * 8 + i) * 5] });
      p.ctx.restore();
      p.label(rules.parents[kind]!.name, x, 296, 22);
    });
    p.text('＋', 320, 200, 60, '#fff');
    p.box(200, 84, 240, 18, 9, '#fff', 3);
    const left = Math.max(0, 1 - s.t / s.limit);
    if (left > 0.05) p.box(203, 87, 234 * left, 12, 6, left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    rules.spots.forEach((q, i) => {
      const kind = s.order[i]!;
      const right = s.rest && kind === s.answer;
      p.box(q.x - 42, q.y - 62, 84, 118, 16, right ? '#ffe27a' : '#fffdf8', right ? 5 : 3);
      small[kind]!(q.x, q.y + 27, 0.74, right ? cheer(clock * 14) : {});
      p.text(i + 1, q.x, q.y + 42, 16);
    });
  },
});
