import { kongkong } from '../../art/characters';
import { type Act } from '../../game-kit/doll';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const [DX, DY] = [74, 58];
export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `跳了 ${s.score} 根`,
  end: (s) => [s.wrong ? '跳空了' : '掉下瀑布了', `跳了 ${s.score} 根獨木。${s.score > 100 ? '河流的盡頭幫空空立了牌子。' : '至少很涼快。'}`],
  draw(p, s, art, clock) {
    p.bg('#7bd3ee');
    for (let i = 0; i < 22; i++) {
      const y = (i * 53 + clock * 130) % 520 - 20;
      p.line([(i * 131) % 640, y, (i * 131) % 640, y + 26], '#ffffff70', 5);
    }
    p.poly([0, 0, 70, 0, 40, 480, 0, 480], '#8fcf7e', 4);
    p.poly([640, 0, 570, 0, 600, 480, 640, 480], '#8fcf7e', 4);
    p.box(-10, 428, 660, 60, 0, '#fff', 0);
    for (let i = 0; i < 12; i++) p.ball(i * 60 - 8, 432 + Math.sin(clock * 5 + i) * 5, 30, '#e8f8fd', 0);
    const base = 330;
    /* 往前跳時整條河往後退 */
    const back = s.over && s.wrong ? 0 : s.hop;
    const ox = 320 - s.from * DX * back;
    const oy = base - DY * back;
    let x = 0;
    const spots = s.path.map((d, i) => ({ x: ox + (x += d * DX), y: oy - (i + 1) * DY }));
    for (const q of [...spots].reverse()) {
      p.oval(q.x, q.y + 12, 42, 12, '#5fb9d6', 0);
      p.box(q.x - 38, q.y - 8, 76, 26, 13, '#c98f60', 4);
      p.oval(q.x + 26, q.y + 5, 8, 11, '#f0d2a0', 3);
    }
    const sink = s.score ? (1 - Math.max(0, s.left)) * 14 : 0;
    p.box(ox - 38, oy - 8 + sink, 76, 26, 13, s.left < 0.35 ? '#ff9a7a' : '#d9a066', 4);
    if (s.over) {
      /* 掉進水裡，剩上半身在揮手 */
      const x = 320 + s.wrong * DX;
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(0, 0, 640, base + 16);
      p.ctx.clip();
      art.me(x, base + 34, 0.86, { dizzy: true, a: [-34, -38 + Math.sin(clock * 16) * 8], b: [34, -38 - Math.sin(clock * 16) * 8] });
      p.ctx.restore();
      p.oval(x, base + 16, 44, 10, '#fff', 3);
    } else {
      const air = Math.sin(s.hop * Math.PI);
      const shaky = Math.sin(clock * 22) * Math.max(0, 0.5 - s.left) * 2;
      const pose: Act = s.hop ? { a: [-36, -34], b: [36, -34], c: [-20 + s.from * 6, 56 - air * 14], d: [20 + s.from * 6, 56 - air * 8], r: -s.from * air * 0.22 } : { a: [-40, 2 + shaky * 14], b: [40, 2 - shaky * 14], c: [-15, 56], d: [15, 56], r: shaky * 0.1 };
      art.me(320, base - 1 + sink, 0.86, { ...pose, up: air * 24 });
    }
    p.box(210, 20, 220, 24, 12, '#fff', 4);
    if (s.left > 0.05) p.box(214, 24, 212 * Math.max(0, s.left), 16, 8, s.left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    p.label('下一根在左按左，在右按右', 320, 456, 23);
  },
});
