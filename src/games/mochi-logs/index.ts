import { mochi, mochiFlat } from '../../art/characters';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const [DX, DY] = [74, 58];
export default quick(rules, {
  art: { me: mochi(), flat: mochiFlat() },
  status: (s) => `跳了 ${s.score} 根`,
  end: (s) => [s.wrong ? '跳空了' : '掉下瀑布了', `跳了 ${s.score} 根獨木。${s.score > 100 ? '河流的盡頭幫麻糬立了牌子。' : '至少很涼快。'}`],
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
    if (s.over) art.flat(320 + s.wrong * DX, base + 20, 0.9);
    else art.me(320, base - 30 + sink - Math.sin(s.hop * Math.PI) * 22, 1);
    p.box(210, 20, 220, 24, 12, '#fff', 4);
    if (s.left > 0.05) p.box(214, 24, 212 * Math.max(0, s.left), 16, 8, s.left < 0.35 ? '#ff5d73' : '#7ddc9a', 0);
    p.label('下一根在左按左，在右按右', 320, 456, 23);
  },
});
