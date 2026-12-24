import { guests } from '../../art/guests';
import { tray } from '../../game-kit/tray';
import { FULL, muzzle, rules, type State } from './logic';

export const tall = true;
export default tray<State, 'me' | 'foe'>(rules, {
  bg: '#bfe6ff',
  panel: '#ffe9c4',
  art: { me: guests[0]!, foe: guests[4]! },
  info: (s) => [['第幾關', `${s.level + 1}／6`], ['風', s.wind ? `${s.wind > 0 ? '往右' : '往左'} ${Math.abs(Math.round(s.wind / 5))}` : '沒有']],
  status: (s) => (s.turn ? '對面在瞄準' : '按住往後拉，放開就丟過去'),
  end: (s) => [s.hp[0] > 0 ? '布丁戰爭結束' : '被布丁淹沒了', s.hp[0] > 0 ? '六關都打贏了，山也平了。' : `打到第 ${s.level + 1} 關。其實滿甜的。`],
  extra(p, s) {
    p.box(-70, -44, 140, 88, 18, '#fffdf8', 4);
    p.text('力道', 0, -22, 16, '#8a6f86');
    p.text(`${Math.round(Math.hypot(s.aim.vx, s.aim.vy) / 4.2)}`, -32, 14, 30);
    p.at(34, 14, () => {
      p.arc(0, 0, 22, 0, 7, '#e8dcd6', 4);
      p.line([0, 0, 20, 0], '#ff7f96', 5);
    }, 1, Math.atan2(s.aim.vy, s.aim.vx));
  },
  draw(p, s, hand, clock, art) {
    for (let i = 0; i < 4; i++) {
      const x = ((i * 150 + clock * s.wind * 0.4) % 600 + 600) % 600 - 60;
      const y = 50 + (i % 3) * 40;
      p.ball(x, y, 17, '#fff', 0);
      p.ball(x + 19, y + 3, 13, '#fff', 0);
      p.ball(x - 18, y + 4, 12, '#fff', 0);
    }
    for (const q of s.old) p.ball(q.x, q.y, 1.6, '#5b3a4838', 0);
    p.poly([-6, 490, ...s.ground.flatMap((y, x) => (x % 3 ? [] : [x, y])), 486, s.ground[480]!, 486, 490], '#b98a5f', 4);
    p.line(s.ground.flatMap((y, x) => (x % 3 ? [] : [x, y + 5])), '#7dcf6a', 9);
    for (const who of [0, 1] as const) {
      const m = muzzle(s, who);
      const a = who ? -2.3 : Math.atan2(s.aim.vy, s.aim.vx);
      p.at(m.x, m.y + 6, () => p.box(0, -6, 32, 12, 5, '#8a93a8', 3), 1, a);
      (who ? art.foe : art.me)(m.x, m.y + 5, 0.62);
      p.box(m.x - 28, m.y + 28, 56, 10, 5, '#fff', 2.5);
      if (s.hp[who] > 0) p.box(m.x - 28, m.y + 28, 56 * (s.hp[who] / FULL), 10, 5, who ? '#ff7f96' : '#7ddc9a', 2.5);
    }
    if (s.pull) {
      p.line([s.pull.x, s.pull.y, hand.x, hand.y], '#ffffffb0', 5);
      p.ball(s.pull.x, s.pull.y, 7, '#fff', 3);
      p.ball(hand.x, hand.y, 10, '#ff7f96', 3);
    }
    if (!s.turn && !s.ball && s.wait <= 0) {
      const m = muzzle(s, 0);
      for (let i = 1; i < 6; i++) p.ball(m.x + s.aim.vx * i * 0.07, m.y + s.aim.vy * i * 0.07 + 130 * (i * 0.07) ** 2, 4.5 - i * 0.5, '#ff7f96', 0);
    }
    if (s.ball) p.at(s.ball.x, s.ball.y, () => { p.poly([-9, -7, 9, -7, 12, 9, -12, 9], '#ffe27a', 2.5); p.box(-10, -11, 20, 7, 3, '#b0713f', 2.5); }, 1, clock * 8);
    if (s.ball && s.ball.y < 0) p.poly([s.ball.x, 6, s.ball.x - 9, 20, s.ball.x + 9, 20], '#ff7f96', 2.5);
    if (s.boom) for (let i = 0; i < 9; i++) p.ball(s.boom.x + Math.cos(i * 0.7) * s.boom.t * 80, s.boom.y + Math.sin(i * 0.7) * s.boom.t * 80, 15 * (1 - s.boom.t / 0.6), i % 2 ? '#ffe27a' : '#b0713f', 2);
  },
});
