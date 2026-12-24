import { friends, mochi } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick, type Side } from '../../game-kit/quick';
import type { Pen } from '../../game-kit/pen';
import type { Sprite } from '../../game-kit/types';
import * as rules from './logic';

const dancer = (p: Pen, body: Sprite, x: number, y: number, size: number, up: Side, bob: number) => {
  for (const side of [-1, 1] as const) {
    const lift = side === up;
    const from = [x + side * 30 * size, y + 2 * size];
    const to = lift ? [x + side * 48 * size, y - 46 * size] : [x + side * 46 * size, y + 22 * size];
    p.line([...from, ...to], O, 15 * size);
    p.line([...from, ...to], '#fffdf8', 9 * size);
    if (lift) p.ball(to[0]!, to[1]!, 9 * size, '#ffd23f', 3);
  }
  body(x + up * 5, y - bob, size);
};
export default quick(rules, {
  art: { me: mochi(), a: friends[0]!, b: friends[1]! },
  status: (s) => `${heartText(s.hearts)}　第 ${s.round} 段，${s.moves.length} 拍`,
  end: (s) => ['音樂停了', `跳對 ${s.score} 拍。${s.score > 60 ? '舞池幫麻糬留了一個位置。' : '前面兩位假裝不認識麻糬。'}`],
  draw(p, s, art, clock) {
    p.bg('#5b3f86');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) p.box(x * 80 - 40, 300 + y * 40, 80, 40, 0, ['#ff8fab', '#ffd23f', '#6fc9f5', '#7ddc9a'][(x + y + Math.floor(s.t / s.beat + 9)) % 4]!, 3);
    p.line([320, 0, 320, 40], O, 4);
    p.ball(320, 66, 32, '#dfe6f0', 4);
    for (let i = 0; i < 9; i++) p.ball(300 + (i % 3) * 20, 48 + Math.floor(i / 3) * 18, 6, (i + Math.floor(clock * 4)) % 3 ? '#fff' : '#a9dcf5', 0);
    const bob = Math.abs(Math.sin((s.t / s.beat) * Math.PI)) * 9;
    const lead = rules.leader(s);
    dancer(p, art.a, 130, 270, 1.15, lead, bob);
    dancer(p, art.b, 250, 290, 1.15, lead, bob);
    dancer(p, art.me, 460, 280, 1.5, s.pose, s.phase === 'rest' && s.done > 0 ? bob * 2 : bob);
    const wide = s.moves.length * 44;
    p.box(320 - wide / 2 - 14, 408, wide + 28, 54, 20, '#fffdf8', 4);
    s.moves.forEach((_, i) => p.ball(320 - wide / 2 + 22 + i * 44, 435, 14, s.phase === 'copy' && i < s.done ? '#7ddc9a' : s.phase === 'show' && s.t > i * s.beat ? '#ffd23f' : '#e4dce0', 3));
    p.label(s.phase === 'show' ? '看前面怎麼舉' : s.phase === 'copy' ? '換你！' : '', 460, 156, 30, '#ff5d73');
  },
});
