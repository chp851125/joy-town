import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const papers = ['#fffaf0', '#ffe3ea', '#e0f1fb', '#fff1c4'];
const envelope = (p: Pen, q: rules.Letter, who: (x: number, y: number, s?: number) => void) => {
  p.box(-110, -70, 220, 140, 10, papers[q.color]!, 5);
  p.line([-106, -66, 0, 6, 106, -66], '#00000018', 4);
  who(-46, 14, 1.05);
  p.line([14, 30, 88, 30], '#c9b6a8', 5);
  p.line([14, 48, 66, 48], '#c9b6a8', 5);
  if (q.stamp) { p.box(58, -58, 40, 46, 3, '#7ddc9a', 3); p.star(78, -35, 13, '#fff', 2); }
  if (q.urgent) p.at(16, -28, () => { p.box(-32, -17, 64, 34, 7, '#ffffff00', 0); p.arc(0, 0, 27, 0, 7, '#e0304a', 4); p.text('急', 0, 1, 30, '#e0304a'); }, 1, -0.2);
};
export default quick(rules, {
  art: { cook: curlyHead(), g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，送出 ${s.sent} 封`,
  end: (s) => [s.hearts > 0 ? '今天的信送完了' : '郵局先關門', `分了 ${s.sent} 封信。有一封寄給「捲捲收」，裡面是理髮店折價券。`],
  draw(p, s, art, clock) {
    const who = [art.g0, art.g1, art.g2, art.g3];
    p.bg('#cfe6f2');
    p.box(-10, 306, 660, 190, 0, '#c98f5a', 4);
    p.box(-10, 196, 420, 26, 0, '#8a83a0', 4);
    for (let i = 0; i < 8; i++) p.ball(((i * 58 + clock * 40) % 440) - 20, 209, 7, '#5b5470', 0);
    s.queue.forEach((q, i) => p.at(150 - i * 86, 164, () => envelope(p, q, who[q.to]!), 0.36));
    p.at(320, 178, () => envelope(p, s.now, who[s.now.to]!), 1.15, Math.sin(clock * 3) * 0.02);
    p.box(200, 268, 240, 16, 8, '#fff', 3);
    p.box(203, 271, 234 * Math.max(0, s.now.left / s.now.most), 10, 5, s.now.left > 0.9 ? '#7ddc9a' : '#ff7f7f', 0);
    art.cook(556, 150, 1.4, Math.sin(clock * 5) * 0.05);
    rules.buttons.forEach((b, i) => {
      const lift = s.gone?.box === i ? -6 : 0;
      p.box(b.x, b.y + lift, b.w, b.h, 18, ['#ffd9a8', '#fff', '#e3c4a4', '#c9efb9', '#ff8f8f', '#b9b3cc'][i]!, 4);
      p.box(b.x + 14, b.y + 14 + lift, b.w - 28, 10, 5, O, 0);
      if (i < 4) who[i]!(b.x + b.w / 2, b.y + 64 + lift, 0.72);
      else p.text(i === 4 ? '急' : '↩', b.x + b.w / 2, b.y + 60 + lift, 36);
      p.text(rules.boxes[i]!, b.x + b.w / 2, b.y + 100 + lift, 15);
    });
    if (s.gone) { const b = rules.buttons[s.gone.box]!; const t = s.gone.age / 0.3; const g = s.gone.letter; p.at(320 + (b.x + b.w / 2 - 320) * t, 178 + (b.y + 20 - 178) * t, () => envelope(p, g, who[g.to]!), 1 - t * 0.75); }
    p.label(s.sent < 8 ? '畫誰就投誰的信箱' : s.sent < 18 ? '有「急」字的投快遞' : '沒貼郵票的要退回', 320, 40, 22);
  },
});
