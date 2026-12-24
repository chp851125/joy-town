import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { flat } from '../../game-kit/doll';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

/** 空空身上或空中的衣物，原點是身體中間 */
const cloth = [
  (p: Pen) => { p.poly([-24, 14, 24, 14, 22, 44, 5, 44, 0, 32, -5, 44, -22, 44], '#5aa9f0', 3); p.line([-23, 19, 23, 19], '#ffd23f', 3); },
  (p: Pen) => { p.box(-25, 8, 50, 14, 4, '#ff7f96', 3); p.line([-10, 9, -10, 21], '#fff', 3); p.line([10, 9, 10, 21], '#fff', 3); },
  (p: Pen) => { p.oval(0, -36, 34, 7, '#ffb35c', 3); p.box(-17, -58, 34, 22, 8, '#ffb35c', 3); p.line([-16, -42, 16, -42], '#fff', 4); },
];
const flying = [
  (p: Pen) => p.at(0, -29, () => cloth[0]!(p)),
  (p: Pen) => { p.poly([-20, -16, -34, -4, -26, 6, -18, 0, -18, 20, 18, 20, 18, 0, 26, 6, 34, -4, 20, -16], '#ff7f96', 3); p.star(0, 3, 8, '#fff', 0); },
  (p: Pen) => p.at(0, 44, () => cloth[2]!(p)),
];
export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[1]! },
  status: (s) => `第 ${Math.min(s.jump + 1, rules.JUMPS)}／${rules.JUMPS} 跳，高度 ${Math.ceil(s.high)} 公尺`,
  end: (s) => ['五跳都跳完了', `穿好全身落地 ${s.dressed} 次。${s.dressed > 3 ? '地面上的人假裝沒看到前面那段。' : '地面上的人都轉過頭去了。'}`],
  draw(p, s, art, clock) {
    p.bg('#8fd3fa');
    for (let i = 0; i < 9; i++) {
      const y = ((((i * 173 + s.high * 2.3) % 620) + 620) % 620) - 70;
      const x = (i * 211) % 640;
      for (const [dx, r] of [[-24, 15], [0, 22], [24, 15]]) p.ball(x + dx!, y, r!, '#ffffffc0', 0);
    }
    /* 地面從下面升上來 */
    const ground = 254 + s.high * 1.3;
    if (ground < 520) {
      p.poly([0, ground + 14, 160, ground - 50, 330, ground + 6, 500, ground - 40, 640, ground + 14], '#b7e0a8', 0);
      p.box(-10, ground, 660, 300, 0, '#8fd07a', 4);
      p.oval(320, ground + 40, 120, 20, '#fff6d8', 4);
      p.oval(320, ground + 40, 60, 10, '#ff8fa3', 3);
      art.a(90, ground + 44, 0.8, { a: [-34, -36], b: [34, -36] });
      art.b(560, ground + 44, 0.8, { a: [-34, -36], b: [34, -36] });
    }
    for (const t of s.things) p.at(t.x, t.y, () => {
      if (t.kind < 3) return flying[t.kind]!(p);
      p.ctx.scale(t.vx < 0 ? -1 : 1, 1);
      const flap = Math.sin(clock * 16) * 14;
      p.oval(0, 0, 22, 16, '#ffdb58', 3.5);
      p.poly([20, -4, 34, 0, 20, 5], '#ff9a4a', 3);
      p.poly([-8, -4, 6, -4, -8, -20 - flap], '#ffc93c', 3);
      p.ball(10, -5, 2.6, O, 0);
    }, 1.1, t.kind < 3 ? Math.sin(clock * 5 + t.kind) * 0.2 : 0);
    const down = s.result === 'crash';
    const y = rules.ME_Y;
    const dress = () => s.on.forEach((on, i) => on && cloth[i]!(p));
    if (s.open && !down) {
      const sway = Math.sin(clock * 2.4) * 0.06;
      p.at(s.x, y, () => {
        for (const x of [-70, -24, 24, 70]) p.line([x, -92, x > 0 ? 26 : -26, -22], O, 2.5);
        p.ctx.beginPath();
        p.ctx.arc(0, -92, 82, Math.PI, 0);
        p.ctx.closePath();
        p.ctx.fillStyle = '#ff7f96';
        p.ctx.fill();
        p.poly([-28, -92, -20, -150, 0, -173, 20, -150, 28, -92], '#fff', 0);
        p.arc(0, -92, 82, Math.PI, 0, O, 4);
        p.line([-82, -92, 82, -92], O, 4);
      }, 1, s.result ? 0 : sway);
      art.me(s.x, y + 66, 1.06, { a: [-27, -28], b: [27, -28], c: [-10, 58], d: [12, 56], hold: dress });
    } else if (down) art.me(s.x, y + 96, 1.06, { ...flat, hold: dress });
    else {
      const w = Math.sin(clock * 14) * 5;
      art.me(s.x, y, 1.06, { mid: true, a: [-44, -16 + w], b: [44, -16 - w], c: [-26, 48 + w], d: [26, 48 - w], r: s.dizzy ? s.dizzy * 9 : Math.sin(clock * 3) * 0.08, dizzy: s.dizzy > 0, hold: dress });
    }
    /* 高度計：綠色那段開傘最剛好 */
    p.box(24, 90, 26, 280, 13, '#fff', 4);
    const at = (h: number) => 366 - (h / rules.TOP) * 272;
    p.box(28, at(rules.LATE), 18, at(rules.SAFE) - at(rules.LATE), 4, '#7ddc9a', 0);
    p.box(28, at(rules.SAFE), 18, 366 - at(rules.SAFE), 6, '#ff5d73', 0);
    p.poly([52, at(s.high), 72, at(s.high) - 11, 72, at(s.high) + 11], '#ffd23f', 3.5);
    rules.wear.forEach((_, i) => {
      p.ball(490 + i * 54, 440, 24, s.on[i] ? '#fff' : '#ffffff70', 3.5);
      p.ctx.globalAlpha = s.on[i] ? 1 : 0.35;
      p.at(490 + i * 54, i === 2 ? 442 : 440, () => flying[i]!(p), 0.58);
      p.ctx.globalAlpha = 1;
    });
    p.button({ ...rules.button, id: 'open', label: '開傘' }, !s.open && s.high < rules.LATE && s.high > rules.SAFE, s.open > 0);
  },
});
