import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { frogs, members, rules, type State } from './logic';

export const tall = true;
const colors = ['#8fd07a', '#ffd23f', '#ff9fb8', '#8fc8f7', '#c9a0f5', '#ffa95c'];
export default tray<State>(rules, {
  bg: '#4b6fa8',
  panel: '#d7ecff',
  info: (s) => [['這首歌', `${s.song.length} 聲`], ['機會', heartText(s.hearts)]],
  bar: (s) => (s.mode === 'copy' ? s.at / s.song.length : 0),
  status: (s) => (s.mode === 'copy' ? '換你，照順序點青蛙' : '先聽牠們唱一次'),
  end: (s) => [s.song.length > 12 ? '青蛙想請你當指揮' : '唱走音了', `記到 ${s.song.length} 聲。青蛙決定明天再練。`],
  extra(p, s) {
    p.box(-66, -40, 132, 80, 18, '#fffdf8', 4);
    p.text(s.mode === 'copy' ? '換你' : '聽', 0, 1, 38, s.mode === 'copy' ? '#3f9f5f' : '#d9506a');
  },
  draw(p, s, _hand, clock) {
    for (let i = 0; i < 14; i++) p.star((i * 83) % 470 + 6, (i * 47) % 460 + 10, 4 + (i % 3) * 2, '#ffffff60', 0);
    p.ball(438, 44, 26, '#fff3b0', 0);
    p.oval(240, 260, 232, 214, '#5f8fc4', 0);
    for (let i = 0; i < 6; i++) p.arc(90 + i * 62, 246 + (i % 2) * 30, 16, 0.3, 2.8, '#8fb8e0', 3);
    frogs.slice(0, members(s)).forEach(([x, y], i) => {
      const on = s.lit === i;
      const big = on ? 1.14 : 1 + Math.sin(clock * 2 + i) * 0.015;
      p.oval(x, y + 40, 76, 24, '#4f9f68', 4);
      p.at(x, y, () => {
        const c = on ? '#fffbe0' : colors[i]!;
        p.oval(-34, 38, 18, 9, c);
        p.oval(34, 38, 18, 9, c);
        p.oval(0, 14, 46, 32, c, 4);
        for (const side of [-1, 1]) {
          p.ball(side * 22, -18, 15, c, 4);
          p.ball(side * 22, -18, 6, '#5b3a48', 0);
        }
        if (on) {
          p.oval(0, 14, 16, 13, '#d9506a');
          for (const side of [-1, 1]) p.ball(side * 46, 20, 15, '#ffd9e4', 3);
        } else p.arc(0, 4, 18, 0.4, 2.74, undefined, 3.5);
        p.oval(-34, 6, 6, 4, '#ff9fb0', 0);
        p.oval(34, 6, 6, 4, '#ff9fb0', 0);
      }, big);
      if (on) p.label('呱', x + 52, y - 46, 30, '#d9506a');
    });
  },
});
