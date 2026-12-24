import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { cheer, flat, type Act } from '../../game-kit/doll';
import { heartText, quick, type Side } from '../../game-kit/quick';
import type { Pen } from '../../game-kit/pen';
import * as rules from './logic';

const { sin, abs, PI } = Math;
/** 舉哪隻手就往哪邊頂屁股、抬另一腳；沒舉的時候照拍子左右踏步。beat 一拍加 1 */
const move = (p: Pen, up: Side, beat: number): Act => {
  const step = sin(beat * PI);
  const bob = abs(step) * 5;
  const glow = (x: number, y: number) => () => p.ball(x, y - 5, 9, '#ffd23f', 3);
  if (up < 0) return { a: [-36, -46], b: [27, 25, 14], c: [-14, 56], d: [27, 48], r: 0.15, up: bob, hold: glow(-36, -46) };
  if (up > 0) return { a: [-27, 25, 14], b: [36, -46], c: [-27, 48], d: [14, 56], r: -0.15, up: bob, hold: glow(36, -46) };
  return { a: [-32, 12 + step * 10], b: [32, 12 - step * 10], c: [-13 - step * 3, 56 - Math.max(0, step) * 9], d: [13 - step * 3, 56 - Math.max(0, -step) * 9], r: step * 0.06, up: bob };
};
export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[1]! },
  status: (s) => `${heartText(s.hearts)}　第 ${s.round} 段，${s.moves.length} 拍`,
  end: (s) => ['音樂停了', `跳對 ${s.score} 拍。${s.score > 60 ? '舞池幫空空留了一個位置。' : '前面兩位假裝不認識空空。'}`],
  draw(p, s, art, clock) {
    p.bg('#5b3f86');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) p.box(x * 80 - 40, 300 + y * 40, 80, 40, 0, ['#ff8fab', '#ffd23f', '#6fc9f5', '#7ddc9a'][(x + y + Math.floor(s.t / s.beat + 9)) % 4]!, 3);
    p.line([320, 0, 320, 40], O, 4);
    p.ball(320, 66, 32, '#dfe6f0', 4);
    for (let i = 0; i < 9; i++) p.ball(300 + (i % 3) * 20, 48 + Math.floor(i / 3) * 18, 6, (i + Math.floor(clock * 4)) % 3 ? '#fff' : '#a9dcf5', 0);
    const beat = s.t / s.beat;
    const lead = rules.leader(s);
    art.a(130, 340, 1.02, move(p, lead, beat));
    art.b(250, 366, 1.02, move(p, lead, beat));
    /* 整段跳對就兩手一起舉、連跳帶轉 */
    const win = s.phase === 'rest' && s.done > 0;
    art.me(460, 372, 1.4, win ? { ...cheer(s.t * 12), c: [-24, 50], d: [24, 50], up: abs(sin(s.t * 9)) * 26, r: sin(s.t * 9) * 0.2 } : s.phase === 'rest' && s.done < 0 ? flat : move(p, s.pose, beat));
    const wide = s.moves.length * 44;
    p.box(320 - wide / 2 - 14, 410, wide + 28, 54, 20, '#fffdf8', 4);
    s.moves.forEach((_, i) => p.ball(320 - wide / 2 + 22 + i * 44, 435, 14, s.phase === 'copy' && i < s.done ? '#7ddc9a' : s.phase === 'show' && s.t > i * s.beat ? '#ffd23f' : '#e4dce0', 3));
    p.label(s.phase === 'show' ? '看前面怎麼舉' : s.phase === 'copy' ? '換你！' : '', 460, 190, 30, '#ff5d73');
  },
});
