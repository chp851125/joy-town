import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { rules, SHOWN, type State } from './logic';

export const tall = true;
const H = 64;
const joint = (p: Pen, x: number, y: number, leaf: number) => {
  if (leaf) for (const [dy, a] of [[-8, -0.35], [6, 0], [20, 0.35]] as const) p.at(x + leaf * 28, y + dy, () => { p.oval(leaf * 46, 0, 48, 11, '#5fb865', 3.5); p.line([leaf * 10, 0, leaf * 78, 0], '#3f8f49', 2.5); }, 1, a * leaf);
  p.box(x - 27, y - H / 2, 54, H, 8, '#a5d86a', 4);
  p.box(x - 19, y - H / 2 + 8, 9, H - 16, 4, '#cdeea0', 0);
  p.box(x - 31, y + H / 2 - 7, 62, 11, 5, '#8cc455', 3.5);
};
const panda = (p: Pen, s: State, clock: number) => {
  const swing = s.swing * 0.9;
  const bob = Math.sin(clock * 5) * 2;
  p.oval(0, 76, 44, 9, '#6fae5c', 0);
  p.ball(-20, 66, 14, '#4a3f55', 3.5);
  p.ball(20, 66, 14, '#4a3f55', 3.5);
  p.oval(0, 38 + bob * 0.4, 36, 34, '#fff', 4);
  p.ball(-25, -38 + bob, 13, '#4a3f55', 3.5);
  p.ball(25, -38 + bob, 13, '#4a3f55', 3.5);
  p.oval(0, -14 + bob, 40, 34, '#fff', 4);
  for (const d of [-1, 1]) {
    p.oval(d * 15, -14 + bob, 10, 12, '#4a3f55', 0, d * 0.4);
    if (s.hit) p.line([d * 15 - 4, -18 + bob, d * 15 + 4, -10 + bob], '#fff', 3), p.line([d * 15 + 4, -18 + bob, d * 15 - 4, -10 + bob], '#fff', 3);
    else p.ball(d * 14, -14 + bob, 4, '#fff', 0);
    p.oval(d * 26, 2 + bob, 5, 3.4, '#ff9fb0', 0);
  }
  p.oval(0, -2 + bob, 5, 3.5, O, 0);
  /* 斧頭往右砍 */
  p.at(16, 26, () => {
    p.line([0, 0, 44, -26], O, 12);
    p.line([0, 0, 44, -26], '#d9a066', 6);
    p.poly([36, -42, 60, -34, 58, -8, 40, -16], '#dfe6f0', 3.5);
    p.ball(4, -2, 11, '#4a3f55', 3.5);
  }, 1, swing - 0.5);
};
export default tray<State>(rules, {
  bg: '#cdeefa',
  panel: '#dff3cd',
  info: (s) => [['砍了', `${s.score} 節`]],
  bar: (s) => s.time,
  tools: () => [{ label: '左邊砍', icon: (p) => p.poly([14, -16, -16, 0, 14, 16], '#7ddc9a') }, { label: '右邊砍', icon: (p) => p.poly([-14, -16, 16, 0, -14, 16], '#7ddc9a') }],
  status: (s) => (s.begun ? '不要站在葉子下面' : '按左邊或右邊開始砍'),
  end: (s) => [s.hit ? '被葉子打到了' : '太慢了', `砍了 ${s.score} 節。${s.score > 150 ? '這個月的晚餐都有了。' : '熊貓說先吃一點墊肚子。'}`],
  draw(p, s, _hand, clock) {
    p.poly([0, 330, 90, 210, 200, 320, 330, 190, 480, 330, 480, 420, 0, 420], '#b7e0a8', 0);
    for (const x of [40, 92, 402, 450]) p.box(x - 7, -10, 14, 420, 6, '#b5dc94', 0);
    p.box(-10, 396, 500, 100, 0, '#8fd07a', 4);
    const base = 366;
    for (let i = SHOWN - 1; i >= 0; i--) joint(p, 240, base - i * H - s.drop * H * 0.6, s.stalk[i]!);
    p.box(202, base + 28, 76, 20, 8, '#7fae4c', 4);
    for (const f of s.fly) p.at(240 + f.side * f.t * 620, base + f.t * f.t * 700 - f.t * 160, () => joint(p, 0, 0, f.leaf), 1, f.side * f.t * 7);
    p.at(240 + s.side * 102, base - 26, () => {
      p.ctx.scale(-s.side, 1);
      panda(p, s, clock);
    }, 1);
  },
});
