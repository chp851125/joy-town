import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { FROM, binX, places, rules, stage, type State } from './logic';

export const tall = true;
const items = [
  (p: Pen) => { p.poly([-20, -6, -10, -20, 6, -18, 19, -9, 20, 8, 8, 19, -9, 18, -21, 8], '#fffdf8', 3); p.line([-12, -6, -2, 0, -6, 10], '#cfc8d8', 2.5); p.line([4, -10, 8, 0, 14, 3], '#cfc8d8', 2.5); },
  (p: Pen) => { p.oval(0, 2, 13, 17, '#ff9f4a', 3); p.oval(-14, 8, 8, 11, '#ffd9a0', 3, 0.7); p.oval(14, 8, 8, 11, '#ffd9a0', 3, -0.7); p.line([0, -14, 2, -21], '#5fae5f', 5); },
  (p: Pen) => { p.box(-13, -20, 26, 40, 5, '#8fdcec', 3); p.box(-13, -8, 26, 14, 0, '#fff', 0); p.line([4, -20, 8, -32, 15, -34], '#ff7f96', 4); },
  (p: Pen) => { p.oval(0, 0, 12, 20, '#ffd23f', 3, 0.6); p.line([8, -14, 13, -20], O, 5); },
];
export default tray<State>(rules, {
  bg: '#cfe3e8',
  panel: '#d5e8d8',
  info: (s) => [['進了', s.made], ['連進', s.streak], ['機會', heartText(s.hearts)]],
  status: (s) => (s.wind ? `風往${s.wind > 0 ? '右' : '左'}吹 ${Math.abs(s.wind).toFixed(1)}，往上滑丟出去` : '往上滑，把紙團丟進垃圾桶'),
  end: (s) => [s.made >= 20 ? '投籃部部長' : '下班了', `丟進 ${s.made} 個，最多連進 ${s.best} 個。掃地的時候記得繞過去。`],
  extra(p, s) {
    /* 風向牌 */
    const k = s.wind;
    p.ball(0, 0, 58, '#fffdf8', 4);
    p.text(places[stage(s.made)]!.name, 0, -34, 17, '#8a7f86');
    p.text(Math.abs(k).toFixed(1), 0, 34, 24);
    if (!k) return p.line([-14, 0, 14, 0], '#a0a8b0', 7);
    const m = Math.sign(k) * (14 + Math.abs(k) * 4);
    p.line([-m, 0, m, 0], '#ff7f96', 7);
    p.line([m - Math.sign(k) * 11, -10, m, 0, m - Math.sign(k) * 11, 10], '#ff7f96', 7);
  },
  draw(p, s, hand, clock) {
    /* 辦公室：牆、窗、地板的透視線 */
    p.box(-5, 170, 490, 320, 0, '#e8d0b0', 0);
    for (let i = -7; i <= 7; i++) p.line([240 + i * 40, 170, 240 + i * 110, 480], '#d9bd98', 2.5);
    p.line([0, 170, 480, 170], O, 4);
    p.box(150, 24, 180, 104, 10, '#a9dcf5', 4);
    p.line([240, 24, 240, 128], O, 4);
    for (const [x, y] of [[185, 60], [290, 84]]) p.oval(x! + Math.sin(clock * 0.3) * 6, y!, 24, 10, '#fff', 0);
    p.box(20, 84, 70, 86, 6, '#b9a0d9', 4);
    for (let i = 0; i < 3; i++) p.box(28, 92 + i * 25, 54, 20, 3, '#d5c4ee', 2);
    p.box(392, 60, 60, 44, 4, '#fff', 3);
    p.line([400, 92, 414, 76, 426, 86, 444, 68], '#ff7f96', 3);
    /* 電風扇，站在風吹來的那一邊 */
    const side = s.wind >= 0 ? 44 : 436;
    p.line([side, 296, side, 360], O, 9);
    p.oval(side, 364, 34, 9, '#8fa8c9', 3.5);
    p.ball(side, 270, 36, '#f2fbff', 4);
    p.at(side, 270, () => { for (let i = 0; i < 3; i++) p.at(0, 0, () => p.oval(0, -16, 9, 15, '#8fc7ff', 2.5), 1, (i * Math.PI * 2) / 3); }, 1, clock * (2 + Math.abs(s.wind) * 5));
    p.ball(side, 270, 6, '#ff7f96', 2.5);
    const flow = Math.sign(s.wind);
    if (flow) for (let i = 0; i < 4; i++) {
      const q = (clock * (0.4 + Math.abs(s.wind) * 0.15) + i / 4) % 1;
      const x = side + flow * (50 + q * 320);
      p.line([x, 236 + i * 22, x + flow * (14 + Math.abs(s.wind) * 6), 236 + i * 22], '#ffffffb0', 4);
    }
    const [bx, { y, half }] = [binX(s), s.bin];
    for (const l of s.litter) p.at(l.x, l.y, () => items[0]!(p), 0.45);
    const f = s.fly;
    const paper = () => {
      if (!f) return p.at(FROM.x, FROM.y, () => items[s.item]!(p), 1.5);
      const t = Math.min(1, f.t);
      const size = 1.5 + (half / 42 - 1.5) * 0.72 * t;
      const x = FROM.x + (f.x - f.drift - FROM.x) * t + f.drift * t * t;
      let py = FROM.y + (f.y - 14 - FROM.y) * t - Math.sin(t * Math.PI) * f.high;
      let px = x;
      if (f.t > 1) {
        const u = f.t - 1;
        if (f.end === 'in') {
          if (u > 0.3) return;
          px += (bx - x) * Math.min(1, u * 3);
          py += u * 110;
        } else {
          px += Math.sign(f.x - bx || 1) * u * 70;
          py += u * 90 - Math.abs(Math.sin(u * 7)) * 22 * (1 - u);
        }
      }
      p.at(px, py, () => items[s.item]!(p), size * 0.9, f.t * 7);
    };
    const inBin = f && f.t > 1 && f.end === 'in';
    const back = () => p.oval(bx, y, half, half * 0.3, '#4a5560', 3.5);
    const front = () => {
      p.ctx.beginPath();
      p.ctx.moveTo(bx - half, y);
      p.ctx.ellipse(bx, y, half, half * 0.3, 0, Math.PI, 0, true);
      p.ctx.lineTo(bx + half * 0.74, y + half * 1.75);
      p.ctx.ellipse(bx, y + half * 1.75, half * 0.74, half * 0.2, 0, 0, Math.PI);
      p.ctx.closePath();
      p.ctx.fillStyle = '#7fa8c9';
      p.ctx.fill();
      p.ctx.lineWidth = 3.5;
      p.ctx.strokeStyle = O;
      p.ctx.stroke();
      for (const i of [-0.5, 0, 0.5]) p.line([bx + half * i, y + half * 0.5, bx + half * i * 0.8, y + half * 1.7], '#5f88a8', 3);
    };
    p.oval(bx, y + half * 1.8, half * 1.05, half * 0.26, '#5b3a4830', 0);
    back();
    if (inBin) paper(), front();
    else front(), paper();
    if (!f && s.pull && s.pull.y - hand.y > 12) {
      const a = Math.atan2(hand.x - s.pull.x, s.pull.y - hand.y);
      for (let i = 1; i < 6; i++) p.ball(FROM.x + Math.sin(a) * (30 + i * 20), FROM.y - Math.cos(a) * (30 + i * 20), 6 - i * 0.6, '#ff7f96', 0);
    } else if (!f) {
      const q = (clock * 40) % 26;
      p.line([FROM.x - 12, FROM.y - 48 - q, FROM.x, FROM.y - 60 - q, FROM.x + 12, FROM.y - 48 - q], '#ff7f96', 6);
    }
  },
});
