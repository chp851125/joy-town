import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { BALL, TABLE, WIN, aim, cue, foes, pockets, rules, trace, type State } from './logic';

export const tall = true;
const colors = ['#fffdf8', '#ffd23f', '#6fc9f5', '#ff7f96', '#c9a0f5', '#ffa95c', '#7ddc9a', '#d9706a', '#8a7f9f', '#ffe27a'];
const ball = (p: Pen, x: number, y: number, id: number, r = BALL) => {
  p.ball(x, y, r - 0.5, colors[id]!, 2.2);
  if (id === 9) p.box(x - r * 0.86, y - r * 0.4, r * 1.72, r * 0.8, 2, '#ff7f96', 0);
  if (id) p.ball(x, y, r * 0.46, '#fff', 0), p.text(id, x, y + 0.5, r * 0.86);
  else p.ball(x - r * 0.3, y - r * 0.1, r * 0.13, O, 0), p.ball(x + r * 0.3, y - r * 0.1, r * 0.13, O, 0);
};
export default tray<State, 'a' | 'b' | 'c'>(rules, {
  bg: '#8a5f45',
  panel: '#e8cfae',
  art: { a: guests[4]!, b: guests[2]!, c: guests[1]! },
  half: 60,
  info: (s) => [['你', `${s.mine}／${WIN}`], [foes[s.stage]!.name, `${s.yours}／${WIN}`]],
  status: (s) => (s.mode === 'roll' ? '球還在滾' : s.turn === 'me' ? '按住往後拉，放開就出桿' : `${foes[s.stage]!.name}在瞄準`),
  end: (s) => (s.won ? ['球館老闆', `三位都贏了，最多一桿連進 ${s.best} 顆。`] : ['輸了這局', `輸給${foes[s.stage]!.name}。牠說桌子有點斜，其實沒有。`]),
  extra(p, s, art) {
    art[(['a', 'b', 'c'] as const)[s.stage]!](0, -14, 1.2, s.turn === 'foe' && s.mode === 'aim' ? Math.sin(s.think * 12) * 0.08 : 0);
    p.label(foes[s.stage]!.name, 0, 46, 20);
  },
  draw(p, s, hand) {
    const { x, y, w, h } = TABLE;
    for (let i = 0; i < 6; i++) p.line([0, 20 + i * 92, 480, 20 + i * 92], '#7a5039', 4);
    p.box(x - 24, y - 26, w + 48, h + 52, 22, '#c98f5a', 5);
    p.box(x - 6, y - 6, w + 12, h + 12, 8, '#2f8f6a', 4);
    p.box(x, y, w, h, 2, '#4fb98a', 0);
    p.line([x + 104, y, x + 104, y + h], '#7fd0ab', 2.5);
    p.ball(x + 300, y + h / 2, 3, '#7fd0ab', 0);
    for (const q of pockets) p.ball(q.x, q.y, 15, '#3a2a30', 3);
    for (const b of s.balls) if (b.sink > 0) ball(p, b.x, b.y, b.id, BALL * b.sink);
    for (const b of s.balls) if (!b.in) p.oval(b.x + 2, b.y + 4, BALL, BALL * 0.8, '#1f6f5060', 0);
    for (const b of s.balls) if (!b.in) ball(p, b.x, b.y, b.id);
    const c = cue(s);
    const shot = s.pull ? aim(s, hand) : s.turn === 'foe' && s.mode === 'aim' ? s.plan : undefined;
    if (shot && s.mode === 'aim') {
      const { a, power } = shot;
      const back = 16 + power * 60;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      if (s.turn === 'me' && power > 0.03) {
        const hit = trace(s.balls, c.x, c.y, a);
        const [gx, gy] = [c.x + ux * hit.d, c.y + uy * hit.d];
        for (let d = 14; d < hit.d - 6; d += 12) p.ball(c.x + ux * d, c.y + uy * d, 2, '#fff', 0);
        p.arc(gx, gy, BALL, 0, 6.3, '#fff', 2);
        if (hit.ball) {
          const out = Math.atan2(hit.ball.y - gy, hit.ball.x - gx);
          p.line([hit.ball.x, hit.ball.y, hit.ball.x + Math.cos(out) * 48, hit.ball.y + Math.sin(out) * 48], '#fff', 2.5);
        }
      }
      const stick = [c.x - ux * back, c.y - uy * back, c.x - ux * (back + 170), c.y - uy * (back + 170)];
      p.line(stick, O, 10);
      p.line(stick, '#ffe0b0', 5);
    }
    /* 下面的收球架 */
    p.box(20, 338, 440, 58, 18, '#6d4a36', 4);
    p.box(30, 348, 420, 38, 14, '#4f3426', 0);
    s.balls.filter((b) => b.in && b.id).forEach((b, i) => ball(p, 54 + i * 46, 367, b.id, 17));
    p.box(20, 414, 440, 46, 16, '#fffdf8', 4);
    const power = s.pull ? aim(s, hand).power : 0;
    if (power > 0.02) p.box(26, 420, 428 * power, 34, 11, power > 0.75 ? '#ff7f96' : power > 0.4 ? '#ffd23f' : '#7ddc9a', 0);
    p.text(s.turn === 'me' ? (power ? `力道 ${Math.round(power * 100)}` : '輪到你，按住往後拉') : '等對手出桿', 240, 438, 19);
  },
});
