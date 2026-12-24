import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { FLOOR, LEFT, LINE, RIGHT, fruits, rules, type State } from './logic';

export const tall = true;
const colors = ['#7f8fe8', '#ff5d73', '#ff7f96', '#b08ae0', '#ffa547', '#ff6262', '#d5e36a', '#ffb99a', '#ffd23f', '#a5d99a', '#5fbf6a'];
/** 以半徑 1 為單位畫，外框另外算才不會跟著變粗 */
const fruit = (p: Pen, kind: number, r: number, mood: 'flat' | 'smile' | 'wow' = 'smile') => {
  const lw = Math.min(4, 2 + r / 24);
  const leaf = (x: number, y: number, k = 1) => p.oval(x * r, y * r, r * 0.3 * k, r * 0.15 * k, '#7ddc9a', lw * 0.8, -0.4);
  if (kind === 8) for (const a of [-0.5, 0, 0.5]) p.oval(Math.sin(a) * r * 1.02, -Math.cos(a) * r * 1.02, r * 0.14, r * 0.3, '#5fbf6a', lw, a);
  p.ball(0, 0, r - lw / 2, colors[kind]!, lw);
  if (kind === 0) p.star(0, -r * 0.55, r * 0.34, '#5a69c4', 0);
  if (kind === 1) p.line([0, -r * 0.8, r * 0.3, -r * 1.25], '#5fb865', lw);
  if (kind === 2) for (let i = 0; i < 7; i++) p.oval(Math.cos(i * 2.4) * r * 0.62, Math.sin(i * 2.4) * r * 0.62, r * 0.05, r * 0.08, '#fff0b8', 0);
  if (kind === 3) for (let i = 0; i < 6; i++) p.arc(Math.cos(i * 1.05) * r * 0.55, Math.sin(i * 1.05) * r * 0.55, r * 0.26, 0, 6.3, '#8f68c9', lw * 0.7);
  if (kind === 4) for (let i = 0; i < 8; i++) p.ball(Math.cos(i * 0.8) * r * 0.75, Math.sin(i * 0.8) * r * 0.75, r * 0.03, '#e07f1f', 0);
  if (kind === 5 || kind === 4 || kind === 6) p.line([0, -r * 0.82, r * 0.06, -r * 1.05], O, lw), leaf(0.28, -0.96, 0.8);
  if (kind === 7) p.arc(r * 0.5, -r * 0.7, r * 0.9, 1.9, 2.9, '#f08f78', lw), leaf(0.1, -0.9);
  if (kind === 8) for (let i = -2; i <= 2; i++) p.line([i * r * 0.36 - r * 0.25, -r * 0.6, i * r * 0.36 + r * 0.25, r * 0.6], '#e5a92a', lw * 0.6), p.line([i * r * 0.36 + r * 0.25, -r * 0.6, i * r * 0.36 - r * 0.25, r * 0.6], '#e5a92a', lw * 0.6);
  if (kind === 9) for (let i = -2; i <= 2; i++) p.arc(i * r * 0.9, 0, r * 0.95, i > 0 ? 2.5 : -0.6, i > 0 ? 3.8 : 0.6, '#cfeec4', lw * 0.7);
  if (kind === 10) for (let i = -2; i <= 2; i++) p.line([i * r * 0.34, -r * Math.sqrt(1 - (i * 0.38) ** 2) * 0.9, i * r * 0.4 + r * 0.06, -r * 0.3, i * r * 0.4 - r * 0.06, r * 0.3, i * r * 0.34, r * Math.sqrt(1 - (i * 0.38) ** 2) * 0.9], '#3f8a48', lw * 2);
  p.oval(-r * 0.42, -r * 0.5, r * 0.18, r * 0.1, '#ffffffa0', 0, -0.6);
  p.face(0, r * 0.05, r / 30, mood);
};
export default tray<State>(rules, {
  bg: '#ffe3c2',
  panel: '#ffd19a',
  info: (s) => [['最大', fruits[s.biggest]!.name], ['顆數', s.list.length]],
  status: () => '一樣的碰在一起會變大，別滿到紅線',
  end: (s) => ['滿出來了', `最大做到${fruits[s.biggest]!.name}。水果攤問你要不要來上班。`],
  extra(p, s) {
    p.label('下一顆', 0, -70, 17);
    p.box(-44, -56, 88, 84, 20, '#ffffffb0', 3);
    p.at(0, -12, () => fruit(p, s.next, fruits[s.next]!.r));
    /* 進化順序 */
    fruits.forEach((_, i) => p.at(-62 + (i % 6) * 25, 48 + Math.floor(i / 6) * 28, () => { p.ctx.globalAlpha = i <= Math.max(4, s.biggest) ? 1 : 0.35; fruit(p, i, 9.5); p.ctx.globalAlpha = 1; }));
  },
  draw(p, s, _hand, clock) {
    p.oval(240, 474, 190, 12, '#f0c48f', 0);
    p.box(LEFT - 8, LINE - 24, RIGHT - LEFT + 16, FLOOR - LINE + 32, 22, '#fff8ec', 0);
    const danger = s.full > 0 || s.list.some((f) => f.age > 1 && f.y - fruits[f.kind]!.r < LINE + 40);
    if (danger) for (let x = LEFT; x < RIGHT; x += 24) p.line([x, LINE, x + 12, LINE], Math.sin(clock * 10) > 0 ? '#ff5d73' : '#ffb0b8', 4);
    const { r } = fruits[s.now]!;
    const x = Math.max(LEFT + r, Math.min(RIGHT - r, s.x));
    if (s.wait <= 0 && !s.over) {
      p.line([x, 60 + r, x, FLOOR], '#e8cfae', 3);
      p.at(x, 52, () => fruit(p, s.now, r));
      p.line([x - 26, 6, x - 26, 18, x, 26, x + 26, 18, x + 26, 6], O, 6);
    }
    for (const f of s.list) p.at(f.x, f.y, () => fruit(p, f.kind, fruits[f.kind]!.r * Math.min(1.06, 0.6 + f.grow * 2.4), f.age < 0.7 ? 'wow' : 'smile'), 1, f.a);
    p.line([LEFT - 6, LINE - 22, LEFT - 6, FLOOR + 5, RIGHT + 6, FLOOR + 5, RIGHT + 6, LINE - 22], O, 13);
    p.line([LEFT - 6, LINE - 22, LEFT - 6, FLOOR + 5, RIGHT + 6, FLOOR + 5, RIGHT + 6, LINE - 22], '#8fdcec', 6);
  },
});
