import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import { blobs, tray } from '../../game-kit/tray';
import { DEEP, HALF, TOP, left, middle, names, progress, rules, tools, type State } from './logic';

export const tall = true;
const skins = [['#ffd3dc', '#f7a9b8'], ['#ffc98a', '#f0a25c'], ['#d9b08a', '#b98660'], ['#ffc2d2', '#ff9fb8']];
export default tray<State, 'a' | 'b' | 'c' | 'd'>(rules, {
  bg: '#fff',
  panel: '#ffe3b0',
  art: { a: guests[1]!, b: guests[0]!, c: guests[2]!, d: guests[4]! },
  half: 60,
  tools: (s) => tools.map((label, i) => ({
    label,
    on: s.tool === i,
    icon: (p) => {
      if (i === 0) p.line([-14, -10, -8, -14, 18, 16], O, 9), p.line([-14, -10, -8, -14, 18, 16], '#e8c08a', 4.5);
      if (i === 1) p.poly([0, -16, 11, 4, 0, 16, -11, 4], '#6fc9f5', 2.5), p.line([-4, 4, 0, 9], '#fff', 3);
      if (i === 2) p.line([-10, -10, 14, 14], O, 7), p.line([-10, -10, 14, 14], '#8fc7ff', 3), p.oval(-11, -11, 9, 6, '#fff', 2.5, 0.78), p.oval(15, 15, 9, 6, '#fff', 2.5, 0.78);
    },
  })),
  info: (s) => [['客人', names[s.client]!], ['剩下', `${left(s)} 塊`]],
  bar: progress,
  status: (s) => (s.rest > 0 ? `${names[s.client]}眯起眼睛` : left(s) ? '從中間慢慢運出來，別碰到牆壁' : '用棉花棒把粉粉的擦掉'),
  end: (s) => ['掏完四位', `得到 ${Math.round(s.score)} 分。四位客人現在連你在想什麼都聽得到。`],
  draw(p, s, hand, clock, art) {
    const [skin, dark] = skins[s.client]!;
    p.box(-10, TOP - 14, 500, 460, 0, skin!, 5);
    const side = (m: number, extra: number) => Array.from({ length: 25 }, (_, i) => {
      const y = TOP - 14 + (i / 24) * (DEEP - TOP + 14);
      return [middle(y, s.bend) + m * (HALF + extra), y];
    });
    const tube = (extra: number) => [...side(-1, extra), ...side(1, extra).reverse()].flat();
    p.poly(tube(22), dark!, 0);
    p.poly(tube(0), s.pain > 0 ? '#ff9f9f' : '#ffece6', 4);
    p.oval(middle(DEEP, s.bend), DEEP, HALF, 20, '#e6dcf5', 4);
    p.arc(middle(DEEP, s.bend), DEEP - 4, 26, 0.3, Math.PI - 0.3, '#fff', 4);
    p.box(middle(TOP, s.bend) - 90, TOP - 34, 180, 22, 11, skin!, 4);
    p.text('出口', middle(TOP, s.bend), TOP - 23, 15);
    blobs(p, s.dust, '#f2d98a');
    s.wax.forEach((x, i) => {
      if (x.done) return;
      const k = x.r;
      const color = x.hard ? (x.soft >= 1 ? '#d9a04a' : '#8f5f35') : '#e8b04a';
      const points = Array.from({ length: 8 }, (_, n) => [x.x + Math.cos(n * 0.785) * k * (0.85 + ((n * 7 + x.look) % 4) * 0.1), x.y + Math.sin(n * 0.785) * k * (0.85 + ((n * 5 + x.look) % 4) * 0.1)]).flat();
      p.poly(points, color, i === s.carry ? 5 : 3);
      p.ball(x.x - k * 0.3, x.y - k * 0.3, k * 0.2, '#ffffff80', 0);
      if (x.hard && x.soft > 0 && x.soft < 1) p.arc(x.x, x.y, k + 8, -1.57, -1.57 + x.soft * 6.28, '#6fc9f5', 5);
    });
    const face = art[(['a', 'b', 'c', 'd'] as const)[s.client]!];
    const spot = s.bend > 0 ? 70 : 410;
    face(spot, 396, 1.15 + Math.sin(clock * 3) * 0.02, s.pain > 0 ? Math.sin(clock * 40) * 0.1 : 0);
    if (s.pain > 0) p.label('痛！', spot, 330, 24, '#e0506a');
    else if (s.rest > 0) p.heart(spot + 40, 340, 1.4);
    if (s.tool === 0) p.line([hand.x, hand.y, hand.x + 9, hand.y - 8, hand.x + 30, hand.y - 90], O, 11), p.line([hand.x, hand.y, hand.x + 9, hand.y - 8, hand.x + 30, hand.y - 90], '#e8c08a', 6);
    if (s.tool === 1) p.poly([hand.x, hand.y - 6, hand.x + 14, hand.y - 34, hand.x + 14, hand.y - 80, hand.x - 14, hand.y - 80, hand.x - 14, hand.y - 34], '#bfe6fa', 3), hand.hold && p.ball(hand.x, hand.y + 6 + ((clock * 60) % 20), 6, '#6fc9f5', 2);
    if (s.tool === 2) p.line([hand.x, hand.y, hand.x + 20, hand.y - 90], O, 9), p.line([hand.x, hand.y, hand.x + 20, hand.y - 90], '#8fc7ff', 4), p.oval(hand.x, hand.y, 13, 20, '#fff', 3, 0.2);
  },
});
