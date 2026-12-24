import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { die } from './dice';
import { dieX, rules, slotBox, slots, value, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#9ad9b8',
  panel: '#ffe9c4',
  info: (s) => [['還能擲', `${s.rolls} 次`], ['填了', `${s.card.filter((x) => x !== undefined).length}／12`]],
  tools: (s) => [{ label: s.rolls === 3 ? '擲骰子' : '再擲一次', on: s.rolls > 0, off: !s.rolls || s.keep.every(Boolean), icon: (p) => die(p, 0, 0, 5, 17, 0.2) }],
  status: (s) => (s.rolls === 3 ? '先擲骰子' : s.rolls ? '點骰子可以留住，滿意了就挑一格填分數' : '挑一格填分數'),
  end: (s) => [s.score >= 220 ? '骰子很聽話' : s.score >= 150 ? '手氣還可以' : '骰子有自己的想法', `十二格一共 ${s.score} 分。`],
  draw(p, s, _hand, clock) {
    p.box(8, 8, 464, 106, 22, '#6fbf94', 4);
    s.dice.forEach((d, i) => {
      const spin = s.spin > 0 && !s.keep[i];
      const n = spin ? 1 + Math.floor(clock * 20 + i * 3) % 6 : d;
      die(p, dieX(i), 58 - (spin ? Math.abs(Math.sin(s.spin * 9 + i)) * 14 : 0), n, 31, spin ? Math.sin(clock * 20 + i) * 0.5 : 0, s.rolls === 3 ? '#e6efe9' : s.keep[i] ? '#ffe27a' : '#fff');
      if (s.keep[i]) p.label('留', dieX(i), 102, 17, '#d9506a');
    });
    slots.forEach((name, i) => {
      const b = slotBox(i);
      const done = s.card[i];
      const now = s.rolls < 3 && s.spin <= 0 ? value(s.dice, i) : 0;
      p.box(b.x, b.y, b.w, b.h, 13, done !== undefined ? '#cfe8da' : now >= 15 ? '#fff1b8' : '#fffdf8', 3);
      p.text(name, b.x + 16, b.y + 26, 21, O, 'left');
      p.text(done ?? (s.rolls < 3 ? now : ''), b.x + b.w - 18, b.y + 26, 24, done !== undefined ? O : '#c79aa8', 'right');
    });
  },
});
