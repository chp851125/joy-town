import { mochi } from '../../art/characters';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const snack = (p: Pen, i: rules.Item) => {
  const burnt = i.flaw === 1;
  if (i.kind === 0) {
    p.box(-32, 6, 64, 20, 9, burnt ? '#4d3b42' : '#e8b06e', 4);
    p.box(-34, -4, 68, 11, 5, i.flaw === 4 ? '#6fc9f5' : '#8a4f3a', 3);
    p.box(-32, -12, 64, 9, 4, '#8fd07a', 3);
    p.box(-32, -34, 64, 24, 14, burnt ? '#4d3b42' : '#f0b45f', 4);
  } else if (i.kind === 1) {
    p.ball(0, -4, 31, burnt ? '#4d3b42' : '#ff9fb8', 4);
    p.ball(0, -4, 10, i.flaw === 4 ? '#7ddc9a' : '#fff', 3.5);
    for (const [x, y] of [[-18, -14], [16, -18], [18, 6], [-14, 12]]) p.line([x!, y!, x! + 5, y! - 4], '#ffe27a', 4);
  } else {
    p.poly([-24, 26, 24, 26, 32, -8, -32, -8], burnt ? '#4d3b42' : '#ffe27a', 4);
    p.oval(0, -10, 32, 10, i.flaw === 4 ? '#c9a0f5' : '#b0713f', 4);
    p.ball(0, -22, 8, '#ff5d6c', 3);
  }
  if (i.flaw === 2) for (const [x, y] of [[30, -26], [36, -8], [26, -38]]) p.ball(x!, y!, 14, '#cfe3ea', 0);
};
export default quick(rules, {
  art: { me: mochi() },
  status: (s) => `${heartText(s.hearts)}　出貨 ${s.passed} 個`,
  end: (s) => ['工廠停工', `檢查了 ${s.passed} 個點心。${s.score > 90 ? '廠長想幫麻糬掛一張照片。' : '有幾個焦掉的已經上架了。'}`],
  draw(p, s, art, clock) {
    p.bg('#cfe3ea');
    for (let x = 0; x < 640; x += 128) p.box(x + 20, 26, 88, 60, 10, '#dff3ff', 3);
    art.me(rules.GATE, 178, 1.35);
    const y = s.hand ? 262 : 214;
    for (const d of [-1, 1]) {
      p.line([rules.GATE + d * 40, 190, rules.GATE + d * 26, y], O, 17);
      p.line([rules.GATE + d * 40, 190, rules.GATE + d * 26, y], '#fffdf8', 10);
    }
    p.box(-10, 326, 660, 34, 8, '#5b5470', 4);
    for (let i = 0; i < 12; i++) p.line([((((i * 60 - clock * s.speed) % 720) + 720) % 720) - 40, 332, ((((i * 60 - clock * s.speed) % 720) + 720) % 720) - 54, 354], '#8a83a0', 4);
    for (let x = 20; x < 640; x += 100) p.box(x, 360, 18, 130, 4, '#8a93b0', 4);
    p.box(rules.GATE - rules.HALF, 246, rules.HALF * 2, 86, 14, '#ff5d7320', 4);
    for (const i of s.items) p.at(i.x + (i.gone ? i.gone * 260 : 0), 298 - (i.gone ? Math.sin(i.gone * 5) * 170 : 0), () => snack(p, i), 1, (i.flaw === 3 ? Math.PI : 0) + i.gone * 9);
    if (s.passed < 4) p.label('焦的、咬過的、倒的、怪的，拍掉！', 320, 420, 24);
  },
});
