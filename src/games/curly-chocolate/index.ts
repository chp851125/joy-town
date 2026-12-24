import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { cook: curlyHead() },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，裝滿 ${s.boxes} 盒`,
  end: (s) => [s.hearts > 0 ? '工廠下班' : '機器被關掉了', `做了 ${s.filled} 顆，裝滿 ${s.boxes} 盒。${s.boxes > 4 ? '捲捲的毛現在是可可色的。' : '捲捲說試吃也算工作。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffdfe8');
    for (let i = 0; i < 6; i++) p.box(i * 120 - 20, 0, 60, 300, 0, '#ffd3df', 0);
    /* 黑板：接下來五顆 */
    p.box(20, 18, 238, 96, 12, '#4f6b57', 5);
    p.text('訂單', 56, 40, 17, '#fff');
    const list = s.molds.filter((m) => m.got < 0).slice(0, 5);
    list.forEach((m, i) => {
      p.ball(54 + i * 43, 80, i ? 14 : 20, rules.flavours[m.want]!.color, i ? 2.5 : 4);
      if (!i) p.arc(54, 80, 26, 0, Math.PI * 2, '#ffe27a', 4);
    });
    art.cook(560, 100, 1.15);
    p.box(rules.NOZZLE - 46, -10, 92, 130, 14, '#8a93b0', 4);
    p.poly([rules.NOZZLE - 26, 120, rules.NOZZLE + 26, 120, rules.NOZZLE + 13, 160, rules.NOZZLE - 13, 160], '#dfe6f0', 4);
    p.ball(rules.NOZZLE, 60, 26, s.pour ? rules.flavours[s.color]!.color : '#fff', 4);
    if (s.pour) p.box(rules.NOZZLE - 8, 160, 16, 110, 7, rules.flavours[s.color]!.color, 0);
    p.box(-10, 300, 660, 40, 8, '#5b5470', 4);
    for (let i = 0; i < 13; i++) p.ball(((((i * 56 - clock * s.speed) % 728) + 728) % 728) - 40, 320, 9, '#8a83a0', 0);
    p.box(rules.NOZZLE - rules.HALF, 238, rules.HALF * 2, 66, 12, '#ffd23f50', 0);
    for (const m of s.molds) {
      if (m.x > 700) continue;
      p.box(m.x - 38, 262, 76, 38, 10, '#dfe6f0', 4);
      const fill = m.got >= 0 ? rules.flavours[m.got]!.color : '#b9c2d6';
      p.heart(m.x, 279, 1.45, fill);
      if (m.got >= 0 && !m.good) p.text('×', m.x, 250, 28, '#ff5d73');
    }
    rules.buttons.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 18, rules.flavours[i]!.color, 4);
      p.text(rules.flavours[i]!.name, b.x + b.w / 2, b.y + 32, 22, i < 2 ? '#fff' : O);
    });
    p.text('愛心滑到黃色框裡，按訂單上圈起來的口味', 320, 374, 20);
  },
});
