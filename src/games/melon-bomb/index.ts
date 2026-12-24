import { guests } from '../../art/guests';
import { heartText } from '../../game-kit/quick';
import { snacks } from '../../game-kit/snacks';
import { tray } from '../../game-kit/tray';
import { C, FUSE, M, N, rules, type State } from './logic';

export const tall = true;
const bugs = ['#c9a0f5', '#ffa95c', '#ff7f96'];
export default tray<State, 'me'>(rules, {
  bg: '#8a6f5a',
  panel: '#dff2c9',
  art: { me: guests[2]! },
  info: (s) => [['第幾關', s.level + 1], ['蟲子', s.bugs.length], ['命', heartText(s.hearts)]],
  tools: (s) => [{ label: '放西瓜', on: s.melons.length < s.most, icon: (p) => { p.ball(0, 0, 17, '#5fb865', 3); p.arc(-4, 0, 13, -0.9, 0.9, '#2f7f45', 3); p.arc(4, 0, 13, 2.2, 4.1, '#2f7f45', 3); } }],
  status: (s) => `西瓜 ${s.most - s.melons.length}／${s.most}　範圍 ${s.range} 格`,
  end: (s) => [s.level > 5 ? '菜園恢復和平' : '被西瓜汁淹沒', `清掉 ${s.level} 關。木箱裡本來就沒有東西。`],
  draw(p, s, _hand, clock, art) {
    const spot = (i: number) => [M + (i % N) * C, M + Math.floor(i / N) * C] as const;
    p.box(M - 4, M - 4, N * C + 8, N * C + 8, 10, '#b8dd94', 4);
    s.map.forEach((v, i) => {
      const [x, y] = spot(i);
      if (((i % N) + Math.floor(i / N)) % 2) p.box(x, y, C, C, 0, '#aed488', 0);
      if (v === 1) {
        p.box(x + 2, y + 4, C - 4, C - 5, 10, '#8f98ae', 3);
        p.box(x + 5, y + 4, C - 10, C - 17, 8, '#b9c2d6', 0);
      } else if (v === 2) {
        p.box(x + 3, y + 4, C - 6, C - 6, 6, '#d9a066', 3);
        p.line([x + 9, y + 11, x + C - 9, y + C - 9], '#b0713f', 4);
        p.line([x + C - 9, y + 11, x + 9, y + C - 9], '#b0713f', 4);
      }
    });
    for (const [i, kind] of s.items) {
      const [x, y] = spot(i);
      p.ball(x + C / 2, y + C / 2 + Math.sin(clock * 5) * 2, 16, '#fff', 3);
      p.at(x + C / 2, y + C / 2 + Math.sin(clock * 5) * 2, () => snacks[{ range: 5, more: 8, fast: 12 }[kind]]!(p), 0.6);
    }
    for (const m of s.melons) {
      const [x, y] = spot(m.i);
      const big = 1 + Math.sin((FUSE - m.t) * (6 + (FUSE - m.t) * 5)) * 0.1;
      p.at(x + C / 2, y + C / 2 + 2, () => { p.ball(0, 0, 16, m.t < 0.5 ? '#ff8f6b' : '#5fb865', 3); p.arc(-4, 0, 12, -0.9, 0.9, '#2f7f45', 3); p.arc(4, 0, 12, 2.2, 4.1, '#2f7f45', 3); p.line([0, -15, 5, -22], undefined, 3); p.star(6, -23, 6, '#ffd23f', 1.5); }, big);
    }
    for (const [i, t] of s.fire) {
      const [x, y] = spot(i);
      const q = Math.min(1, t * 4);
      p.ball(x + C / 2, y + C / 2, 22 * q, '#ff7f96', 0);
      p.ball(x + C / 2, y + C / 2, 14 * q, '#ffd9c0', 0);
      for (const k of [0, 2, 4]) p.oval(x + C / 2 + Math.cos(k + i) * 12, y + C / 2 + Math.sin(k + i) * 12, 2, 3.5, '#5b3a48', 0);
    }
    for (const b of s.bugs) {
      const [x, y] = [M + (b.x + 0.5) * C, M + (b.y + 0.5) * C + Math.sin(clock * 9 + b.kind) * 2];
      for (const k of [-1, 1]) p.line([x + k * 5, y - 11, x + k * 9, y - 19], undefined, 2.5);
      p.oval(x, y, 16, 14, bugs[b.kind]!, 3);
      p.face(x, y - 2, 0.75, b.kind === 2 ? 'wow' : 'flat');
    }
    if (s.safe <= 0 || Math.floor(clock * 12) % 2) art.me(M + (s.me.x + 0.5) * C, M + (s.me.y + 0.5) * C - 2, 0.6);
  },
});
