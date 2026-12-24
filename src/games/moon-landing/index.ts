import { guests } from '../../art/guests';
import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { SAFE, rules, type State } from './logic';

export const tall = true;
export default tray<State, 'pilot'>(rules, {
  bg: '#3b3f6e',
  panel: '#dcd8f5',
  art: { pilot: guests[1]! },
  info: (s) => [['第幾趟', s.level + 1], ['小艇', heartText(s.ships)], ['油', `${Math.ceil(s.fuel)}%`]],
  bar: (s) => s.fuel / 100,
  status: () => '按住噴射，按哪邊就往哪邊飛',
  end: (s) => [s.level > 8 ? '月球歡迎你' : '小艇全部變成隕石坑', `成功降落 ${s.level} 次。月亮上多了幾個洞。`],
  extra(p, s) {
    /* 速度表：綠色是能安全降落的範圍 */
    p.box(-70, -48, 140, 96, 18, '#fffdf8', 4);
    p.text('下降', -38, -28, 15, '#8a6f86');
    p.text('橫移', 36, -28, 15, '#8a6f86');
    p.text(Math.max(0, Math.round(s.vy)), -38, 6, 32, s.vy <= SAFE.vy ? '#3f9f5f' : '#e0405a');
    p.text(Math.abs(Math.round(s.vx)), 36, 6, 32, Math.abs(s.vx) <= SAFE.vx ? '#3f9f5f' : '#e0405a');
    p.text(`${SAFE.vy} 以下`, -36, 34, 12);
    p.text(`${SAFE.vx} 以下`, 36, 34, 12);
  },
  draw(p, s, _hand, clock, art) {
    for (let i = 0; i < 26; i++) p.ball((i * 97) % 480, (i * 61) % 330, 1 + (i % 3), '#ffffffb0', 0);
    p.ball(400, 80, 34, '#8fc8f7', 4);
    p.oval(392, 72, 16, 9, '#8fd07a', 0);
    p.oval(410, 92, 12, 7, '#8fd07a', 0);
    p.poly([-6, 490, ...s.ground.flatMap((y, i) => [i * 24, y]), 486, 490], '#cfcbe0', 4);
    [[60, 460, 16], [200, 466, 20], [330, 458, 14], [430, 468, 18]].forEach(([x, y, r]) => p.oval(x!, y!, r!, r! * 0.4, '#b4afcc', 0));
    for (const pad of s.pads) {
      p.box(pad.x, pad.y - 3, pad.w, 11, 4, pad.times > 1 ? '#ffd23f' : '#7ddc9a', 3);
      p.text(`${pad.times} 倍`, pad.x + pad.w / 2, pad.y + 24, 15);
    }
    if (s.mode === 'crash') {
      for (let i = 0; i < 10; i++) p.ball(s.x + Math.cos(i * 0.63) * (1.5 - s.t) * 60, s.y + Math.sin(i * 0.63) * (1.5 - s.t) * 50, Math.max(0, 12 * (s.t / 1.5)), i % 2 ? '#ffd23f' : '#ff8f6b', 2);
      art.pilot(s.x, s.y - (1.5 - s.t) * 34, 0.4, (1.5 - s.t) * 3);
      return;
    }
    p.at(s.x, s.y, () => {
      if (s.burn) p.poly([-7, 12, 0, 30 + Math.sin(clock * 50) * 7, 7, 12], '#ffb02e', 2.5);
      p.line([-9, 8, -15, 20, -19, 20], undefined, 3.5);
      p.line([9, 8, 15, 20, 19, 20], undefined, 3.5);
      p.box(-14, -2, 28, 14, 5, '#ffd23f', 3);
      p.ball(0, -10, 15, '#dff3ff', 3);
    }, 1, s.tilt);
    art.pilot(s.x, s.y - 8, 0.32, s.tilt);
  },
});
