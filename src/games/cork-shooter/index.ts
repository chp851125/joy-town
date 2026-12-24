import { plopHead } from '../../art/characters';
import { chick } from '../../art/props';
import { O } from '../../art/draw';
import { clamp, effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const toy = (p: Pen, kind: number) => {
  if (kind === 0) {
    p.poly([-12, 0, -26, -10, -26, 10], '#ff9fb8');
    p.poly([12, 0, 26, -10, 26, 10], '#ff9fb8');
    p.ball(0, 0, 14, '#ff6f86');
    p.arc(0, 0, 7, 0, 4, '#fff', 3);
  } else if (kind === 2) {
    p.ball(0, 0, 26, '#ff6f61');
    p.oval(0, -2, 18, 14, '#fff', 0);
    p.face(0, -5, 0.9, 'flat');
    p.text('福', 0, 17, 13, '#ffd23f');
  } else {
    p.ball(-22, -24, 11, '#c99a6b');
    p.ball(22, -24, 11, '#c99a6b');
    p.ball(0, 0, 33, '#c99a6b');
    p.oval(0, 11, 14, 10, '#f3dcc2', 0);
    p.face(0, -4, 1.2, 'smile');
  }
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [bird, head] = await Promise.all([kit.sprite(chick(0, 0, 1.5), 26, 1), kit.sprite(plopHead(), 48, 1)]);
  let s = rules.create(Math.random);
  let aim = { x: 320, y: 220 };
  let over = 0;
  const hud = () => kit.hud(s.score, `軟木塞 ${s.shots} 發，打下 ${s.down} 個`);
  const shoot = () => {
    if (rules.shoot(s, aim.x, aim.y)) kit.sound('jump');
    hud();
  };
  const place = (at: { x: number; y: number; touch: boolean }) => void (aim = { x: clamp(at.x, 20, 620), y: clamp(at.y - (at.touch ? 50 : 0), 30, 340) });
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      const v = 330 * dt;
      if (kit.held.has('ArrowLeft')) aim.x = clamp(aim.x - v, 20, 620);
      if (kit.held.has('ArrowRight')) aim.x = clamp(aim.x + v, 20, 620);
      if (kit.held.has('ArrowUp')) aim.y = clamp(aim.y - v, 30, 340);
      if (kit.held.has('ArrowDown')) aim.y = clamp(aim.y + v, 30, 340);
      for (const e of rules.step(s, dt)) {
        kit.sound(e.type === 'down' ? 'good' : e.type === 'hit' ? 'tap' : 'bad');
        if (e.points) fx.say(e.x, e.y - 24, `+${e.points}`);
        fx.pop(e.x, e.y, e.type === 'miss' ? '#e0a468' : '#ffd23f', 6);
      }
      hud();
      if (rules.isOver(s) && (over += dt) > 1) kit.end(s.score + s.shots * 10, s.shots ? '架子空了' : '軟木塞用完了', `打下 ${s.down} 個獎品。${s.down > 7 ? '老闆的笑容有點僵硬。' : '老闆笑得很開心。'}`);
    },
    draw() {
      p.bg('#7a4f8f');
      p.box(20, 20, 600, 326, 14, '#f7c9a0', 4);
      for (const y of rules.shelves) p.box(20, y, 600, 16, 4, '#c98f60');
      kit.ctx.save();
      kit.ctx.beginPath();
      kit.ctx.rect(22, 0, 596, 480);
      kit.ctx.clip();
      for (const q of s.list) {
        if (q.fall > 1) continue;
        const { r } = rules.prizes[q.kind]!;
        p.at(q.x - 40, rules.shelves[q.row]! - r + q.fall * 120, () => (q.kind === 1 ? bird(0, 0) : toy(p, q.kind)), 1 - q.fall * 0.4, q.fall * 2 + q.tilt * 0.35);
      }
      kit.ctx.restore();
      for (let i = 0; i < 8; i++) p.poly([i * 80, 0, i * 80 + 80, 0, i * 80 + 70, 24, i * 80 + 10, 24], i % 2 ? '#fff' : '#ff6f61');
      p.box(-10, 366, 660, 130, 0, '#ff8a7a', 4);
      head(76, 410, 0.9);
      for (let i = 0; i < s.shots; i++) p.box(150 + (i % 8) * 16, 446 - Math.floor(i / 8) * 20, 11, 14, 4, '#e8c08a', 2);
      /* 長槍跟著準心轉 */
      const x = 320 + (aim.x - 320) * 0.35;
      const angle = Math.atan2(aim.y - 480, aim.x - x) + Math.PI / 2;
      p.at(x, 486, () => {
        p.box(-9, -110, 18, 84, 6, '#8a6f86');
        p.box(-15, -38, 30, 60, 8, '#c98f60');
      }, 1, angle);
      for (const c of s.corks) p.box(c.x + (c.tx - c.x) * c.t - 6, c.y + (c.ty - c.y) * c.t - 6 - Math.sin(c.t * Math.PI) * 18, 12, 14, 4, '#e8c08a');
      p.arc(aim.x, aim.y, 17, 0, Math.PI * 2, '#fff', 7);
      p.arc(aim.x, aim.y, 17, 0, Math.PI * 2, s.reload ? '#cfc3c8' : '#ff5d73', 3.5);
      p.ball(aim.x, aim.y, 3, O, 0);
      fx.draw();
    },
    down(at) {
      place(at);
      if (!at.touch) shoot();
    },
    move: place,
    up: (at) => void (at.touch && shoot()),
    key(code) {
      if (code === 'Space') shoot();
      return code === 'Space' || code.startsWith('Arrow');
    },
  };
};
export default create;
