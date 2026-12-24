import { guests } from '../../art/guests';
import { tray } from '../../game-kit/tray';
import { TIME, lean, radius, rules, topY, type State } from './logic';

export const tall = true;
const flavors = ['#fffaf0', '#ffb3c8', '#b5dd9a', '#b98560'];
const names = ['牛奶', '草莓', '抹茶', '巧克力'];
export default tray<State, 'a' | 'b' | 'c' | 'd'>(rules, {
  bg: '#c9ecf7',
  panel: '#ffe3ee',
  art: { a: guests[0]!, b: guests[1]!, c: guests[2]!, d: guests[3]! },
  info: (s) => [['時間', `${Math.ceil(TIME - s.time)} 秒`], ['賣出', `${s.served} 支`], ['倒掉', s.fell]],
  tools: (s) => [{ label: '交給客人', on: s.layers.length >= s.want, off: s.layers.length < 3 || s.rest > 0 }],
  status: (s) => `${names[s.flavor]}要 ${s.want} 層，現在 ${s.layers.length} 層，按住擠`,
  end: (s) => [s.best > 7 ? '霜淇淋塔達人' : s.served > 5 ? '生意不錯' : '地板比較甜', `賣出 ${s.served} 支，${s.best} 支層數剛剛好，倒了 ${s.fell} 支。`],
  extra(p, s, art) {
    const who = [art.a, art.b, art.c, art.d][s.served % 4]!;
    who(-34, 14, 0.95);
    p.box(4, -52, 72, 76, 16, '#fffdf8', 3.5);
    p.text('我要', 40, -34, 16, '#8a6f86');
    p.text(`${s.want}層`, 40, -4, 26, '#d9506a');
  },
  draw(p, s, hand, clock) {
    for (let i = 0; i < 7; i++) p.box(i * 80 - 20, 0, 40, 60, 0, i % 2 ? '#fff' : '#ff9fb8', 0);
    p.box(-10, 420, 500, 80, 0, '#f0c298', 4);
    const color = flavors[s.flavor]!;
    /* 目標高度 */
    const y = topY(s.want) + 6;
    p.ctx.setLineDash([8, 8]);
    p.line([s.cone - 74, y, s.cone + 74, y], '#d9506a', 3);
    p.ctx.setLineDash([]);
    const fall = s.result === 'fall' ? Math.min(1.5, (1.3 - s.rest) * 2) * Math.sign(s.layers.reduce((a, b) => a + b, 0) || 1) : lean(s.layers) * Math.sin(clock * 6) * 0.03;
    p.at(s.cone, 356, () => {
      s.layers.forEach((x, i) => p.oval(x, -i * 17 - 4, radius(i, s.want), 13, color, 3.5));
      const top = s.layers.at(-1);
      if (top !== undefined) p.poly([top - 9, -s.layers.length * 17 + 6, top + 4, -s.layers.length * 17 - 12, top + 11, -s.layers.length * 17 + 6], color, 3);
    }, 1, fall);
    p.poly([s.cone - 34, 372, s.cone + 34, 372, s.cone, 462], '#e8b06a', 4);
    p.line([s.cone - 20, 376, s.cone + 9, 440], '#c98f4a', 3);
    p.line([s.cone + 20, 376, s.cone - 9, 440], '#c98f4a', 3);
    p.box(s.cone - 42, 354, 84, 20, 9, '#f2c384', 4);
    p.face(s.cone, 392, 0.7, s.result === 'fall' ? 'sad' : lean(s.layers) > 0.6 ? 'wow' : 'smile');
    for (const d of s.drops) p.oval(d.x, d.y, 15, 10, color, 3);
    p.box(-10, 22, 500, 14, 0, '#a7b3c6', 3);
    p.box(s.nozzle - 44, 8, 88, 54, 14, '#dfe6f0', 4);
    p.face(s.nozzle, 30, 1, 'flat');
    p.poly([s.nozzle - 20, 62, s.nozzle + 20, 62, s.nozzle + 11, 88, s.nozzle - 11, 88], '#a7b3c6', 4);
    if (hand.hold && s.rest <= 0) p.oval(s.nozzle, 94, 12, 8, color, 3);
  },
});
