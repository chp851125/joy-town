import { kongkong } from '../../art/characters';
import { apple } from '../../art/props';
import { doll, legs } from '../../game-kit/doll';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [body, fruit] = await Promise.all([doll(kit, kongkong()), kit.sprite(apple(0, 0), 18, 1.7)]);
  let s = rules.create();
  let target = 320;
  let clock = 0;
  let walk = 0;
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒，籃子 ${s.basket}／${rules.FULL}`);
  const draw = (kind: rules.Kind, x: number, y: number, size = 1.6) => {
    if (kind === 'gold') p.star(x, y, 24 * (size / 1.6), '#fff1a8', 0);
    fruit(x, y, size);
    if (kind === 'gold') p.ball(x, y + 3, 10 * (size / 1.6), '#ffd23fc0', 0);
    if (kind === 'worm') {
      p.line([x + 4, y + 2, x + 12, y - 6, x + 18, y - 2], '#5fb865', 7);
      p.ball(x + 19, y - 3, 5, '#7ddc9a', 2);
    }
  };
  return {
    start() {
      s = rules.create();
      target = 320;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (kit.held.has('ArrowLeft') || kit.held.has('KeyA')) target = s.x - 60;
      if (kit.held.has('ArrowRight') || kit.held.has('KeyD')) target = s.x + 60;
      const from = s.x;
      for (const e of rules.step(s, dt, target, Math.random)) {
        if (e.type === 'dump') {
          fx.say(e.x - 20, e.y - 60, `+${e.points}`);
          fx.pop(e.x, e.y, '#ff6262', 10);
          kit.sound('great');
        } else if (e.type === 'miss') fx.pop(e.x, e.y, '#ff9b9b', 5, 60);
        else {
          kit.sound(e.type === 'worm' ? 'bad' : e.type === 'full' ? 'bad' : 'good');
          if (e.type === 'worm') fx.say(e.x, e.y - 40, '有蟲');
          if (e.type === 'full') fx.say(e.x, e.y - 40, '裝不下了');
        }
      }
      walk += Math.abs(s.x - from) * 0.11;
      hud();
      if (!s.time) kit.end(s.score, '收工了', `拿到 ${s.score} 分，掉了 ${s.dropped} 顆。${s.dropped > 20 ? '地上的蘋果比籃子裡的多。' : '果園老闆請空空吃了一顆，從另一頭掉出來了。'}`);
    },
    draw() {
      p.bg('#c9efff');
      p.box(-10, 410, 660, 90, 0, '#a5df94', 0);
      for (const x of [90, 290, 480]) p.box(x - 16, 60, 32, 354, 8, '#d9a066');
      for (let i = 0; i < 9; i++) p.ball(i * 74 - 6, 26 + (i % 2) * 18, 56, i % 2 ? '#74c46e' : '#83d07c', 0);
      p.box(rules.CRATE - 54, 350, 108, 70, 8, '#e0a468', 4);
      p.line([rules.CRATE - 48, 374, rules.CRATE + 48, 374], '#b57a42', 3);
      p.line([rules.CRATE - 48, 396, rules.CRATE + 48, 396], '#b57a42', 3);
      p.label('倒這裡 ↓', rules.CRATE, 330, 19);
      const shake = s.stun ? Math.sin(clock * 50) * 4 : 0;
      /* 雙手把籃子頂在頭上 */
      body(s.x + shake, 462, 0.82, { ...(walk ? legs(walk, 1.1) : {}), a: [-44, -40], b: [44, -40], up: 0, dizzy: s.stun > 0 });
      for (let i = 0; i < s.basket; i++) fruit(s.x + shake - 26 + (i % 5) * 13, 348 - Math.floor(i / 5) * 11, 1);
      p.poly([s.x - 42 + shake, 346, s.x + 42 + shake, 346, s.x + 31 + shake, 376, s.x - 31 + shake, 376], '#e0a468', 3);
      p.line([s.x - 34 + shake, 359, s.x + 34 + shake, 359], '#b57a42', 2.5);
      for (const a of s.apples) draw(a.kind, a.x + (a.hang > 0 ? Math.sin(clock * 30) * 2 : 0), a.y);
      fx.draw();
    },
    down: (at) => void (target = at.x),
    move: (at) => void (target = at.x),
    key: (code) => ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code),
  };
};
export default create;
