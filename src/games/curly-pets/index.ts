import { curlyHead } from '../../art/characters';
import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const fur = ['#ffb35c', '#fff', '#c99a6b', '#8fd07a', '#ffb3c8'];
const tool = (p: Pen, i: number) => {
  if (i === 0) { p.box(-17, -4, 34, 24, 8, '#ffd23f', 3); for (const [x, y] of [[-10, -8], [2, -13], [12, -7]]) p.ball(x!, y!, 7, '#fff', 2.5); }
  if (i === 1) { p.box(-5, -2, 10, 24, 4, '#8a93b0', 3); p.box(-17, -14, 34, 14, 7, '#6fc9f5', 3); for (const x of [-10, 0, 10]) p.line([x, -18, x, -24], '#6fc9f5', 3); }
  if (i === 2) { p.box(-4, 0, 11, 22, 4, '#8a5f6e', 3); p.box(-20, -14, 34, 18, 9, '#ff8fa3', 3); p.box(-26, -11, 9, 12, 2, '#fff', 3); }
  if (i === 3) { p.box(-19, -10, 38, 11, 5, '#c98f60', 3); for (const x of [-14, -7, 0, 7, 14]) p.line([x, 2, x, 14], O, 2.5); }
};
export default quick(rules, {
  art: { cook: curlyHead(), g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]! },
  half: 56,
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，洗好 ${s.count} 隻`,
  end: (s) => ['今天洗完了', `洗好 ${s.count} 隻。${s.count > 5 ? '整條街都是肥皂香。' : '捲捲自己反而最濕。'}`],
  draw(p, s, art, clock, input) {
    const faces = [art.g0, art.g1, art.g2, art.g3, art.g4];
    p.bg('#cdeefa');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) p.box(x * 74, y * 74, 70, 70, 6, '#daf3fc', 0);
    p.box(-10, 330, 660, 160, 0, '#a9dce8', 4);
    p.oval(320, 316, 178, 34, '#fff', 5);
    const { x, y } = rules.CENTER;
    const hop = s.rest ? Math.abs(Math.sin(clock * 9)) * 16 : 0;
    const color = fur[s.pet]!;
    for (const d of [-1, 1]) p.oval(x + d * 58, y + 88 - hop, 28, 15, color, 4);
    p.oval(x, y + 20 - hop, 128, 88, color, 4);
    p.oval(x, y + 44 - hop, 72, 46, '#ffffffb0', 0);
    faces[s.pet]!(x, y - 38 - hop, 2.1);
    rules.patches.forEach((q, i) => {
      const done = s.done[i]!;
      const [px, py] = [q.x, q.y - hop];
      const turn = (i * 1.7) % 1;
      if (done === 0) { p.oval(px, py, 17 + turn * 5, 13, '#8a6a4ab0', 0, turn); p.ball(px + 9, py - 7, 4, '#6e5238b0', 0); }
      if (done === 1) for (const [dx, dy, r] of [[-8, 2, 11], [8, -3, 13], [3, 9, 9]]) p.ball(px + dx!, py + dy!, r!, '#ffffffd8', 2);
      if (done === 2) for (const d of [-7, 7]) { p.ball(px + d, py + ((clock * 24 + i * 7) % 12), 5, '#6fc9f5', 2); }
      if (done === 3) p.line([px - 9, py + 6, px - 3, py - 7, px + 3, py + 5, px + 10, py - 6], '#8a6f5ca0', 3);
      if (done === 4 && i % 4 === 0) p.star(px, py, 7 + Math.sin(clock * 6 + i) * 3, '#fff', 0);
    });
    art.cook(74, 150, 1.2);
    p.box(20, 212, 108, 44, 14, '#fff', 4);
    p.text(s.rest ? '好香！' : `先${rules.tools[s.stage]!.name}`, 74, 235, 20);
    rules.tools.forEach((_, i) => p.ball(526 + (i % 2) * 48, 62 + Math.floor(i / 2) * 48, 17, i < s.stage || s.rest ? '#7ddc9a' : i === s.stage ? '#ffd23f' : '#fff', 3.5));
    rules.tools.forEach((_, i) => p.text(i + 1, 526 + (i % 2) * 48, 63 + Math.floor(i / 2) * 48, 17));
    rules.buttons.forEach((b, i) => {
      const next = i === s.stage && s.tool !== i && !s.rest;
      p.box(b.x, b.y + (next ? Math.sin(clock * 8) * 3 : 0), b.w, b.h, 18, s.tool === i ? '#ffe27a' : '#fff', s.tool === i ? 5 : 3.5);
      p.at(b.x + 34, b.y + 36, () => tool(p, i), 1.05);
      p.text(rules.tools[i]!.name, b.x + 88, b.y + 36, 21);
    });
    if (s.tool >= 0 && input.y < 385) p.at(input.x, input.y, () => tool(p, s.tool), 1.6);
  },
});
