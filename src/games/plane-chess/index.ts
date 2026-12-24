import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { die } from '../dice-five/dice';
import { C, can, HOME, names, ring, rules, xy, type State } from './logic';

export const tall = true;
const tint = ['#ffa95c', '#f2a0c0', '#b98a6a', '#86cf72'];
const pale = ['#ffe3c4', '#ffe0ec', '#ead6c4', '#d8f2cf'];
const plane = (p: Pen, color: string) => {
  p.poly([-4, -3, -10, -17, -3, -17, 6, -3], color, 2.5);
  p.poly([-4, 3, -10, 17, -3, 17, 6, 3], color, 2.5);
  p.poly([-13, 0, -18, -8, -12, -8, -7, 0, -12, 8, -18, 8], color, 2.5);
  p.oval(0, 0, 16, 6.5, color, 2.5);
  p.oval(8, 0, 4, 3, '#fff', 1.5);
};
export default tray<State, 'a' | 'b' | 'c' | 'd'>(rules, {
  bg: '#9fd6ef',
  panel: '#fff0c9',
  art: { a: guests[0]!, b: guests[1]!, c: guests[2]!, d: guests[3]! },
  info: (s) => [['輪到', names[s.turn]!], ['第', `${s.rounds} 輪`]],
  tools: (s) => [{ label: '擲骰子', on: !s.turn && s.phase === 'roll', off: s.turn > 0 || s.phase !== 'roll', icon: (p) => die(p, 0, 0, 5, 17, 0.2) }],
  extra(p, s) {
    const spin = s.phase === 'spin';
    die(p, 0, spin ? -Math.abs(Math.sin(s.wait * 12)) * 26 : 0, spin ? 1 + (Math.floor(s.wait * 22) % 6) : s.dice, 44, spin ? s.wait * 8 : 0, pale[s.turn]);
    p.label(names[s.turn]!, 0, 64, 20);
  },
  status: (s) => (s.turn ? `${names[s.turn]}在想` : s.phase === 'pick' ? '選一架飛機' : s.phase === 'roll' ? '換你擲骰子' : `擲到 ${s.dice}`),
  end: (s) => { const r = s.rank.indexOf(0); return [r ? `第 ${r + 1} 個到家` : '第一個到家！', `飛了 ${s.rounds} 輪，撞回 ${s.hits} 架。${r ? '行李晚點才會到。' : '機長廣播：謝謝各位陪跑。'}`]; },
  draw(p, s, _hand, clock, art) {
    [[0, 0], [9, 0], [9, 9], [0, 9]].forEach(([x, y], who) => {
      p.box(x! * C + 5, y! * C + 5, 6 * C - 10, 6 * C - 10, 24, tint[who]!, 4);
      p.box(x! * C + 26, y! * C + 26, 6 * C - 52, 6 * C - 52, 18, '#ffffffc0', 0);
      const low = who > 1;
      [art.a, art.b, art.c, art.d][who]!((x! + 3) * C, (y! + (low ? 4.55 : 1.45)) * C, 0.62);
      for (let i = 0; i < 2; i++) p.ball(...xy(who, -1, i), 21, pale[who]!, 3);
    });
    ring.forEach(([x, y], i) => p.box(x * C + 1, y * C + 1, C - 2, C - 2, 8, tint[i % 4]!, 2.5));
    ring.forEach(([x, y]) => p.ball((x + 0.5) * C, (y + 0.5) * C, 8.5, '#ffffffb0', 0));
    for (let who = 0; who < 4; who++) {
      for (let a = 51; a < HOME; a++) { const [x, y] = xy(who, a, 0); p.box(x - C / 2 + 1, y - C / 2 + 1, C - 2, C - 2, 8, pale[who]!, 2.5); }
      /* 起飛的格子和捷徑 */
      const [sx, sy] = xy(who, 0, 0);
      p.star(sx, sy, 11, '#fff', 2);
      const [a, b] = [xy(who, 16, 0), xy(who, 28, 0)];
      for (let i = 1; i < 9; i++) p.ball(a[0] + ((b[0] - a[0]) * i) / 9, a[1] + ((b[1] - a[1]) * i) / 9, 3, tint[who]!, 1.5);
    }
    const m = 7.5 * C;
    for (let who = 0; who < 4; who++) p.at(m, m, () => p.poly([-1.5 * C, -1.5 * C, -1.5 * C, 1.5 * C, 0, 0], tint[who]!, 3), 1, (who * Math.PI) / 2);
    s.at.forEach((list, who) => list.forEach((a, i) => {
      let [x, y] = xy(who, a, i);
      if (a >= 0 && a < HOME && list[0] === list[1]) y += i ? 6 : -6;
      const pick = !who && s.phase === 'pick' && can(a, s.dice);
      if (pick) p.ball(x, y, 21 + Math.sin(clock * 7) * 3, '#fff', 3.5);
      const go = s.phase === 'walk' && who === s.turn && i === s.moving;
      p.at(x, y - (go ? 5 : 0), () => plane(p, tint[who]!), go ? 1.25 : 1, (who * Math.PI) / 2);
    }));
    if (s.phase === 'pick') p.label('點一架飛機', 240, 240, 24, O);
  },
});
