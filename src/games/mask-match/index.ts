import { O } from '../../art/draw';
import { cellAt } from '../../game-kit/grid';
import { effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [X, Y, CW, CH] = [60, 26, 104, 108];
/** 十種動物面具：耳朵、臉和花紋 */
const masks: ((p: Pen) => void)[] = [
  (p) => { p.poly([-32, -8, -30, -38, -8, -24], '#ffb35c'); p.poly([32, -8, 30, -38, 8, -24], '#ffb35c'); p.oval(0, 0, 34, 29, '#ffb35c'); p.oval(0, 11, 17, 12, '#fff', 0); },
  (p) => { p.oval(-13, -36, 8, 20, '#fff'); p.oval(13, -36, 8, 20, '#fff'); p.oval(0, 2, 31, 28, '#fff'); },
  (p) => { p.ball(-24, -22, 12, '#b98d6f'); p.ball(24, -22, 12, '#b98d6f'); p.oval(0, 0, 34, 30, '#b98d6f'); p.oval(0, 12, 15, 11, '#f3dcc2', 0); },
  (p) => { p.ball(-16, -24, 12, '#8fd07a'); p.ball(16, -24, 12, '#8fd07a'); p.oval(0, 2, 37, 27, '#8fd07a'); },
  (p) => { p.ball(-25, -21, 11, '#6b5570'); p.ball(25, -21, 11, '#6b5570'); p.oval(0, 0, 34, 30, '#fff'); p.oval(-13, 0, 10, 11, '#6b5570', 0); p.oval(13, 0, 10, 11, '#6b5570', 0); p.ball(-7, 0, 4, '#fff', 0); p.ball(7, 0, 4, '#fff', 0); },
  (p) => { p.poly([-26, -14, -30, -34, -10, -26], '#ffb3c8'); p.poly([26, -14, 30, -34, 10, -26], '#ffb3c8'); p.oval(0, 0, 34, 29, '#ffb3c8'); p.oval(0, 12, 13, 9, '#ff8fab', 2); },
  (p) => { p.poly([-7, -24, 0, -40, 7, -24], '#ff6f61'); p.oval(0, 2, 32, 30, '#ffe27a'); p.poly([-7, 9, 7, 9, 0, 20], '#ff9a4a', 2); },
  (p) => { p.oval(-36, -4, 14, 18, '#b9c6e8'); p.oval(36, -4, 14, 18, '#b9c6e8'); p.oval(0, 0, 30, 28, '#b9c6e8'); p.line([0, 10, 0, 28, 8, 34], O, 12); p.line([0, 10, 0, 28, 8, 34], '#b9c6e8', 6); },
  (p) => { for (let i = 0; i < 10; i++) p.ball(Math.cos(i * 0.628) * 30, Math.sin(i * 0.628) * 27, 11, '#e08a4a'); p.oval(0, 1, 27, 24, '#ffd08a'); },
  (p) => { p.oval(0, -2, 33, 30, '#ff8f7a'); for (const x of [-24, -8, 8, 24]) p.oval(x, 28, 8, 9, '#ff8f7a'); },
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let turn = s.masks.map(() => 1);
  let wait = 0;
  const hud = () => kit.hud(s.score, s.peek > 0 ? `先記住！${Math.ceil(s.peek)}` : `還能翻錯 ${s.lives} 次`);
  return {
    start() {
      s = rules.create(Math.random);
      wait = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      rules.step(s, dt);
      turn = s.masks.map((x, i) => turn[i]! + Math.sign(Number(x.open) - turn[i]!) * Math.min(dt * 5, Math.abs(Number(x.open) - turn[i]!)));
      hud();
      if (s.lives <= 0 && (wait += dt) > 1) return kit.end(s.score, '翻錯太多次了', `玩到第 ${s.round} 輪。面具們互相交換位置，假裝沒事。`);
      if (rules.isClear(s) && (wait += dt) > 1) {
        s = rules.create(Math.random, s.round + 1, s.score + s.lives * 10, Math.min(12, s.lives + 3));
        wait = 0;
      }
    },
    draw() {
      p.bg('#4b4a8f');
      p.box(X - 18, Y - 14, CW * 5 + 36, CH * 4 + 22, 18, '#e0a468', 4);
      s.masks.forEach((mask, i) => {
        const [x, y] = [X + (i % rules.W) * CW + CW / 2, Y + Math.floor(i / rules.W) * CH + CH / 2 - 4];
        p.box(x - 47, y - 49, 94, 98, 14, '#c98f60', 0);
        if (mask.gone && !wait) p.box(x - 43, y - 45, 86, 90, 12, '#ffe0b0', 0);
        const t = turn[i]!;
        const wide = Math.abs(1 - 2 * t);
        p.at(x, y, () => {
          kit.ctx.scale(Math.max(0.04, wide), 1);
          if (t > 0.5) {
            p.box(-43, -45, 86, 90, 12, mask.gone ? '#ffe27a' : '#fffdf8');
            p.at(0, 4, () => {
              masks[mask.kind]!(p);
              p.face(0, 1, 0.95, 'smile');
            }, 0.85);
          } else {
            p.box(-43, -45, 86, 90, 12, '#6b5570');
            p.text('？', 0, 2, 42, '#ffd23f');
          }
        });
      });
      fx.draw();
    },
    down(at) {
      const i = cellAt({ x: (at.x - X) / CW, y: (at.y - Y) / CH }, 0, 0, 1, rules.W, rules.H);
      const r = i < 0 || s.lives <= 0 ? '' : rules.flip(s, i);
      if (!r) return;
      kit.sound(r === 'pair' ? 'good' : r === 'wrong' ? 'bad' : 'tap');
      if (r === 'pair') fx.say(at.x, at.y - 30, `+${20 * Math.min(5, s.streak)}`);
      if (rules.isClear(s)) kit.sound('great');
    },
  };
};
export default create;
