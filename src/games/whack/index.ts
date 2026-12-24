import { mochi } from '../../art/characters';
import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const spot = (i: number) => ({ x: 130 + (i % 3) * 190, y: 160 + Math.floor(i / 3) * 130 });
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const friend = await kit.sprite(mochi(false), 48, 1.2);
  let s = rules.create();
  let hammer = { x: 320, y: 240, t: 0 };
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒，連擊 ${s.combo}`);
  const mole = (kind: rules.Kind, hits: number, sad: boolean) => {
    const color = kind === 'gold' ? '#ffd23f' : '#b98d6f';
    p.box(-32, -36, 64, 100, 30, color);
    p.oval(0, 2, 20, 14, '#f3dcc2', 0);
    p.ball(0, -5, 6, '#ff8fa3', 2);
    p.ball(-12, -14, 3.4, O, 0);
    p.ball(12, -14, 3.4, O, 0);
    if (sad) p.ball(0, 9, 5, O, 0);
    else p.box(-5, 4, 10, 9, 2, '#fff', 2);
    if (kind === 'helmet' && hits > 1) {
      p.arc(0, -20, 32, Math.PI, 0, O, 3);
      p.poly([-34, -20, -28, -40, -10, -52, 10, -52, 28, -40, 34, -20], '#6fc9f5');
      p.box(-38, -24, 76, 9, 4, '#4a9fd0');
    }
  };
  const hit = (i: number) => {
    const { x, y } = spot(i);
    hammer = { x, y: y - 30, t: 0.18 };
    const r = rules.whack(s, i);
    if (!r) return kit.sound('tap');
    kit.sound(r.kind === 'mochi' ? 'bad' : r.kind === 'gold' ? 'great' : 'good');
    fx.say(x, y - 70, r.kind === 'mochi' ? '是麻糬！-30' : r.points ? `+${r.points}` : '帽子掉了');
    fx.pop(x, y - 40, '#ffd23f');
    hud();
  };
  return {
    start() {
      s = rules.create();
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      hammer.t = Math.max(0, hammer.t - dt);
      rules.step(s, dt, Math.random);
      hud();
      if (!s.time) kit.end(s.score, '時間到', `打中 ${s.hit} 隻，溜走 ${s.missed} 隻。${s.hit > 50 ? '地鼠們決定搬家。' : '地鼠們覺得這裡治安還不錯。'}`);
    },
    draw() {
      p.bg('#a5df94');
      for (let i = 0; i < 30; i++) p.line([(i * 71) % 640, (i * 113) % 480, ((i * 71) % 640) + 5, ((i * 113) % 480) - 9], '#8fcf7e', 4);
      s.holes.forEach((h, i) => {
        const { x, y } = spot(i);
        p.oval(x, y + 14, 66, 22, '#7d6148', 4);
        kit.ctx.save();
        kit.ctx.beginPath();
        kit.ctx.rect(x - 80, y - 130, 160, 144);
        kit.ctx.ellipse(x, y + 14, 64, 20, 0, 0, Math.PI);
        kit.ctx.clip();
        const up = rules.height(h);
        if (h.kind) p.at(x, y + 66 - up * 78, () => (h.kind === 'mochi' ? friend(0, 0, 1.1) : mole(h.kind!, h.hits, h.bonk > 0)));
        kit.ctx.restore();
        p.arc(x, y - 10, 72, 0.6, Math.PI - 0.6, '#8fcf7e', 9);
        p.text(i + 1, x + 78, y + 16, 15, '#6fae5f');
      });
      p.at(hammer.x + 46, hammer.y - 10, () => {
        p.box(-7, -4, 14, 66, 6, '#e0a468');
        p.box(-34, -26, 68, 34, 10, '#ff6f61');
      }, 1, hammer.t ? -0.9 : 0.35);
      fx.draw();
    },
    down(at) {
      const i = s.holes.findIndex((_, n) => Math.abs(spot(n).x - at.x) < 80 && at.y > spot(n).y - 85 && at.y < spot(n).y + 45);
      hammer = { x: at.x, y: at.y, t: 0.18 };
      if (i >= 0) hit(i);
    },
    move: (at) => void (!at.touch && Object.assign(hammer, { x: at.x, y: at.y })),
    key(code) {
      const n = Number(/^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1] ?? 0);
      if (n) hit(n - 1);
      return n > 0;
    },
  };
};
export default create;
