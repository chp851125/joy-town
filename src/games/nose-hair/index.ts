import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { SECONDS, nostrils, rules, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#c9b5e8',
  panel: '#b39ddb',
  info: (s) => [['時間', Math.ceil(s.time)], ['拔掉', `${s.count} 根`]],
  bar: (s) => s.time / SECONDS,
  status: () => '抓住往下快速一拉，慢慢磨會癢',
  end: (s) => ['拔完收工', `拔了 ${s.count} 根，打了 ${s.blown} 個噴嚏。海象說呼吸有回音。`],
  extra(p, s) {
    p.label('癢度', 0, -62, 17);
    p.box(-20, -46, 40, 104, 18, '#ffffff90', 3);
    const h = Math.min(1, s.itch) * 96;
    if (h > 6) p.box(-16, 54 - h, 32, h, 14, s.itch > 0.7 ? '#ff6f86' : s.itch > 0.4 ? '#ffd23f' : '#7ddc9a', 0);
    p.box(-20, -46, 40, 104, 18, '', 3);
  },
  draw(p, s, hand, clock) {
    const shake = s.sneeze > 1 ? Math.sin(clock * 90) * 9 : s.itch > 0.6 ? Math.sin(clock * 50) * 3 : 0;
    p.at(shake, 0, () => {
      /* 海象的臉，鼻子占滿畫面 */
      p.oval(240, 200, 250, 236, '#a98f86', 5);
      for (const x of [110, 370]) {
        p.ball(x, 78, 20, '#fff', 4);
        s.sneeze > 0 || s.grab >= 0 ? p.line([x - 16, 78, x + 16, 78], O, 6) : p.ball(x + Math.sin(clock) * 5, 80, 9, O, 0);
        p.line([x - 24, 40, x + 24, 46 + (x > 240 ? -8 : 0)], O, 7);
      }
      p.oval(92, 330, 110, 88, '#e3cfc4', 5);
      p.oval(388, 330, 110, 88, '#e3cfc4', 5);
      p.oval(240, 210, 176, 128, '#d97f86', 5);
      p.oval(200, 140, 50, 22, '#ffffff50', 0, -0.4);
      nostrils.forEach((n) => p.oval(n.x, n.y, 62 + Math.sin(clock * 3) * 2, 46, '#96505c', 5));
      for (const m of [-1, 1]) p.poly([240 + m * 96, 402, 240 + m * 150, 402, 240 + m * 118, 482], '#fffdf0', 4);
      for (let i = 0; i < 6; i++) p.ball(44 + i * 22 + (i > 2 ? 280 : 0), 330 + (i % 2) * 24, 4, '#a98f86', 0);
    });
    s.hairs.forEach((h, i) => {
      const held = i === s.grab;
      const sway = Math.sin(clock * 2.4 + h.phase) * 9;
      const [tx, ty] = held ? [hand.x, hand.y] : [h.x + sway, h.y + h.long * h.grow];
      const points = [h.x + shake, h.y, (h.x + tx) / 2 + (held ? 0 : sway * 0.8), (h.y + ty) / 2, tx, ty];
      p.line(points, h.gray ? O : '#3a2530', h.gray ? 8 : 6);
      if (h.gray) p.line(points, '#fff', 4);
      if (held) p.line([h.x - 14, h.y - 4, h.x, h.y + 10, h.x + 14, h.y - 4], '#d97f86', 7);
    });
    if (s.sneeze > 0) {
      p.label('哈啾！', 240, 380, 58, '#e0506a');
      for (let i = 0; i < 14; i++) p.ball(((i * 67) % 440) + 20, 330 + (1.5 - s.sneeze) * (60 + (i % 5) * 30), 7, '#dff6ff', 2);
    } else {
      p.line([hand.x, hand.y, hand.x + 14, hand.y + 70], O, 12), p.line([hand.x, hand.y, hand.x + 44, hand.y + 58], O, 12);
      p.line([hand.x, hand.y, hand.x + 14, hand.y + 70], '#e6e9f5', 7), p.line([hand.x, hand.y, hand.x + 44, hand.y + 58], '#e6e9f5', 7);
    }
  },
});
