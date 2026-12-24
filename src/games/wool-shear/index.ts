import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

interface Fluff { x: number; y: number; vx: number; vy: number; r: number; color: string; rest: boolean }
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let fluff: Fluff[] = [];
  let tool = { x: 540, y: 180 };
  let held = false;
  let buzz = 0;
  let clock = 0;
  let clear = 0;
  const hud = () => kit.hud(s.score, `${rules.guests[s.guest]!.name}　剩 ${rules.left(s)} 撮毛`);
  const shave = (x: number, y: number) => {
    if (clear) return;
    const { color } = rules.guests[s.guest]!;
    const cut = rules.shave(s, { x, y });
    for (const t of cut) fluff.push({ x: t.x, y: t.y, vx: (t.x - 320) * 0.7 + Math.sin(t.x) * 40, vy: -90 - Math.abs(Math.sin(t.y)) * 90, r: t.r * 0.72, color, rest: false });
    if (fluff.length > 160) fluff.splice(0, fluff.length - 160);
    if (cut.length && buzz <= 0) {
      kit.sound('pop');
      buzz = 0.07;
    }
    if (!rules.left(s)) {
      clear = 2.2;
      kit.sound('great');
      fx.say(320, 130, '好涼！');
    }
    hud();
  };
  const go = (to: { x: number; y: number }) => {
    const n = Math.ceil(Math.hypot(to.x - tool.x, to.y - tool.y) / 14) || 1;
    if (held) for (let i = 1; i <= n; i++) shave(tool.x + ((to.x - tool.x) * i) / n, tool.y + ((to.y - tool.y) * i) / n);
    tool = { x: to.x, y: to.y };
  };
  return {
    start() {
      s = rules.create();
      fluff = [];
      clear = 0;
      held = false;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      buzz -= dt;
      fx.update(dt);
      for (const f of fluff) {
        if (f.rest) continue;
        f.vy += 420 * dt;
        f.vx *= 1 - dt * 1.2;
        f.x = Math.max(14, Math.min(626, f.x + f.vx * dt));
        f.y += f.vy * dt;
        if (f.y > 452 - ((f.r * 7) % 26)) f.rest = true;
      }
      if (!clear || (clear -= dt) > 0) return;
      clear = 0;
      if (!rules.next(s)) return kit.end(s.score, '四位都剃好了', `掃出 ${s.total} 撮毛，夠織一件給大木桶穿的毛衣。`);
      hud();
    },
    draw() {
      const g = rules.guests[s.guest]!;
      p.bg('#c9ecd4');
      p.box(-10, 380, 660, 120, 0, '#a5df94', 4);
      p.at(320, 0, () => {
        const hop = clear ? Math.abs(Math.sin(clock * 9)) * 14 : 0;
        p.at(0, -hop, () => {
          for (const x of [-105, -45, 45, 105]) p.box(x - 13, 350, 26, 78, 11, '#5b4a66');
          p.oval(0, 275, 165, 106, g.skin, 5);
          p.at(-320, 0, () => {
            for (const layer of [0, 1]) for (const t of s.tufts) if (!t.off && t.layer === layer) {
              p.ball(t.x, t.y, t.r, g.color, 3);
              p.arc(t.x, t.y, t.r * 0.45, clock + t.x, clock + t.x + 3.6, '#00000022', 3);
            }
          });
          p.oval(-172, 178, 26, 13, g.skin, 4, -0.5);
          p.oval(-68, 178, 26, 13, g.skin, 4, 0.5);
          p.oval(-120, 205, 58, 54, g.skin, 5);
          p.ball(-140, 156, 19, g.color, 3.5);
          p.ball(-118, 146, 22, g.color, 3.5);
          p.ball(-96, 157, 18, g.color, 3.5);
          p.face(-120, 205, 2, clear ? 'smile' : 'flat');
        });
      });
      for (const f of fluff) {
        p.ball(f.x, f.y, f.r, f.color, 2.5);
        p.arc(f.x, f.y, f.r * 0.4, 0, 3.8, '#00000022', 2.5);
      }
      const shake = held ? Math.sin(clock * 70) * 1.6 : 0;
      p.at(tool.x + shake, tool.y, () => {
        p.line([14, 16, 58, 66], O, 32);
        p.line([14, 16, 58, 66], '#ff8fab', 23);
        p.poly([-20, 4, 4, -20, 22, -2, -2, 22], '#dfe6f0');
        for (let i = 0; i < 4; i++) p.line([-20 + i * 7, 3 - i * 7, -26 + i * 7, -3 - i * 7], O, 3);
      });
      fx.draw();
    },
    down(at) {
      tool = { x: at.x, y: at.y };
      held = true;
      go(at);
    },
    move: go,
    up: () => void (held = false),
  };
};
export default create;
