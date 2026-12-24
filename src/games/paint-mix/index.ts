import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { MOST, ROUNDS, count, css, mix, paints, rules, type State } from './logic';

export const tall = true;
/** 要上色的東西，左半邊是題目、右半邊是自己調的 */
const shapes: ((p: Pen, color: string) => void)[] = [
  (p, c) => (p.oval(0, 6, 92, 84, c, 5), p.line([0, -76, 4, -102], O, 6)),
  (p, c) => p.heart(0, 4, 7.4, c),
  (p, c) => p.star(0, 8, 104, c, 5),
  (p, c) => (p.poly([-70, -20, 70, -20, 54, 92, -54, 92], c, 5), p.box(-80, -44, 160, 32, 10, c, 5)),
];
export default tray<State>(rules, {
  bg: '#fdeedd',
  panel: '#f3d9bb',
  tools: (s) => [
    ...paints.map((x, i) => ({
      label: s.drops[i] ? `${x.name} ${s.drops[i]}` : x.name,
      off: s.rest > 0,
      icon: (p: Pen) => (p.box(-10, -20, 20, 9, 3, '#fff', 2.5), p.box(-14, -12, 28, 30, 7, css(x.color), 2.5), p.line([-7, -4, -7, 8], '#ffffff90', 4)),
    })),
    { label: '倒掉', off: !count(s) || s.rest > 0, icon: (p) => (p.arc(0, 0, 11, -0.6, 4, O, 4), p.poly([10, -14, 14, -2, 2, -4], O, 0)) },
    { label: '就這個', off: !count(s) || s.rest > 0, on: count(s) > 0, icon: (p) => (p.line([-11, 0, -3, 9, 13, -10], O, 9), p.line([-11, 0, -3, 9, 13, -10], '#7ddc9a', 5)) },
  ],
  info: (s) => [['第幾題', `${s.round + 1}／${ROUNDS}`], ['顏料', `${count(s)}／${MOST}`]],
  status: (s) => (s.rest > 0 ? `像 ${s.last}%` : '左邊是題目，一滴一滴調出一樣的顏色'),
  end: (s) => ['調色盤洗好了', `平均像 ${Math.round(s.list.reduce((a, b) => a + b, 0) / s.list.length)}%。剩下的顏料混在一起，都變成咖啡色了。`],
  draw(p, s, _hand, clock) {
    const { ctx } = p;
    const mine = css(mix(s.drops));
    /* 畫架 */
    p.line([120, 330, 84, 470], O, 16), p.line([360, 330, 396, 470], O, 16);
    p.line([120, 330, 84, 470], '#d98a5a', 9), p.line([360, 330, 396, 470], '#d98a5a', 9);
    p.box(70, 30, 340, 270, 12, '#fffdf8', 5);
    p.box(60, 296, 360, 20, 8, '#d98a5a', 4);
    const shape = shapes[s.round % shapes.length]!;
    for (const right of [false, true]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(right ? 240 : 60, 20, 180, 290);
      ctx.clip();
      p.at(240, 160, () => shape(p, right ? mine : css(s.goal)), 1.08);
      ctx.restore();
    }
    p.line([240, 40, 240, 288], '#5b3a4860', 3);
    p.label('題目', 108, 56, 19);
    p.label('你調的', 366, 56, 19);
    /* 調色杯 */
    p.oval(240, 446, 74, 14, '#e8cfae', 0);
    const level = Math.min(1, count(s) / MOST) * 82;
    p.box(182, 350, 116, 96, 16, '#ffffffb0', 4);
    if (level) p.box(186, 442 - level, 108, level, 12, mine, 0), p.oval(240, 442 - level + Math.sin(clock * 4) * 1.5, 53, 6, '#ffffff50', 0);
    p.box(182, 350, 116, 96, 16, '', 4);
    if (s.fall > 0) p.ball(240, 330 + (0.3 - s.fall) * 260, 11, css(paints[s.falling]!.color), 3);
    if (s.rest > 0) p.box(150, 134, 180, 62, 20, '#fffdf8', 4), p.text(`像 ${s.last}%`, 240, 166, 30);
  },
});
