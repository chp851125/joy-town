import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { CHILI, HEARTS, rules, type State } from './logic';

export const tall = true;
/** 外皮、果肉、種子 */
const looks = [['#4fa862', '#ff6f7d', '#5b3a48'], ['#ffa23f', '#ffd08a', '#fff'], ['#e8505a', '#fff3d6', '#8a5640'], ['#9ad15a', '#e9f7b8', '#5b3a48'], ['#b98af0', '#efe0ff', '#7a5ab0']] as const;
const whole = (p: Pen, kind: number, r: number) => {
  if (kind === CHILI) {
    p.poly([-9, -20, 9, -20, 13, 2, 4, 24, -10, 34, -4, 14, -11, 0], '#ff4d4d', 3.5);
    p.line([0, -20, 5, -31], '#3f9f55', 6);
    p.line([-4, -10, -2, 2], '#ffb3ae', 3);
    p.face(0, -5, 0.6, 'sad');
    return;
  }
  const [skin, flesh] = looks[kind]!;
  p.ball(0, 0, r, skin, 4);
  if (!kind) for (const x of [-16, 0, 16]) p.line([x * 0.9, -22 + Math.abs(x) * 0.3, x, 0, x * 0.9, 22 - Math.abs(x) * 0.3], '#2f7f45', 4);
  p.oval(-10, -13, 6, 4, kind ? '#ffffffa0' : flesh + '60', 0, -0.6);
  if (kind) p.line([0, -r + 2, 5, -r - 9], '#5f8f45', 5);
};
const half = (p: Pen, kind: number, r: number, side: number) => {
  const [skin, flesh, seed] = looks[kind] ?? ['#ff4d4d', '#ffb3ae', '#ffe27a'];
  const { ctx } = p;
  for (const [q, fill] of [[r, skin], [r - 6, flesh]] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, q, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (q === r) p.ctx.lineWidth = 4, ctx.strokeStyle = O, ctx.stroke();
  }
  for (const x of [-11, 0, 11]) p.oval(x, side * 9, 2, 3.4, seed, 0);
};
export default tray<State>(rules, {
  bg: '#c98f60',
  panel: '#ffe7c2',
  info: (s) => [['切了', `${s.cuts} 個`], ['一刀最多', `${s.best} 個`]],
  bar: (s) => (s.score % 100) / 100,
  extra(p, s) {
    for (let i = 0; i < HEARTS; i++) p.heart(-48 + (i % 3) * 48 + (i > 2 ? 24 : 0), i > 2 ? 28 : -18, 1.7, i < s.hearts ? '#ff6f86' : '#ffffff90');
  },
  status: () => '滑過去切開，看到辣椒要忍住',
  end: (s) => ['果汁灑了一地', `切了 ${s.cuts} 個水果，一刀最多 ${s.best} 個。${s.score > 400 ? '隔壁在問要不要開果汁店。' : '手有點黏。'}`],
  draw(p, s) {
    for (let i = 0; i < 6; i++) p.box(-6, i * 82, 492, 82, 0, i % 2 ? '#d09868' : '#c98f60', 0), p.line([0, i * 82, 480, i * 82], '#b47c50', 3);
    for (const f of s.list) {
      if (!f.cut) {
        p.at(f.x, f.y, () => whole(p, f.kind, f.r), 1, f.kind === CHILI ? Math.sin(f.a) * 0.4 : f.a);
        continue;
      }
      const gap = 4 + f.cut * 90;
      for (const d of [-1, 1]) p.at(f.x - Math.sin(f.way) * gap * d, f.y + Math.cos(f.way) * gap * d, () => half(p, f.kind, f.r, d), 1, f.way + f.cut * d * 1.5);
      if (f.cut < 0.25) for (let i = 0; i < 6; i++) p.ball(f.x + Math.cos(i * 1.05) * f.cut * 260, f.y + Math.sin(i * 1.05) * f.cut * 260, 6 - f.cut * 20, looks[f.kind]?.[1] ?? '#ff4d4d', 0);
    }
    for (let i = 1; i < s.trail.length; i++) {
      const [a, b] = [s.trail[i - 1]!, s.trail[i]!];
      p.line([a.x, a.y, b.x, b.y], '#fff', 2 + b.t * 60);
    }
  },
});
