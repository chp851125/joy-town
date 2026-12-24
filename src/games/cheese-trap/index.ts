import { O } from '../../art/draw';
import { directionOf, effects, pen, swiper, type Direction } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [36, 14, 24];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let clear = 0;
  let repeat = 0;
  const center = (i: number) => [X + (i % rules.W) * C + C / 2, Y + Math.floor(i / rules.W) * C + C / 2] as const;
  const hud = () => kit.hud(s.score, `第 ${s.level} 關　${'♥'.repeat(Math.max(0, s.hearts))}　醒著 ${s.cats.filter((c) => !c.asleep).length} 隻`);
  const walk = (d: Direction) => {
    if (clear || s.hearts <= 0) return;
    const r = rules.walk(s, d);
    if (r === 'snack') {
      kit.sound('good');
      fx.say(...center(s.me), '摸到了 +50');
    } else if (r === 'push') kit.sound('tap');
    hud();
  };
  /* 點一下就往那個方向走一步，滑動可以連續走 */
  const swipe = swiper(walk, (at) => {
    const [x, y] = center(s.me);
    walk(Math.abs(at.x - x) > Math.abs(at.y - y) ? (at.x > x ? 'right' : 'left') : at.y > y ? 'down' : 'up');
  });
  return {
    start() {
      s = rules.create(Math.random);
      clear = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (clear) {
        if ((clear -= dt) <= 0) {
          clear = 0;
          s = rules.create(Math.random, s.level + 1, s.hearts, s.score);
          hud();
        }
        return;
      }
      const held = [...kit.held].map(directionOf).find(Boolean);
      repeat = held ? repeat + dt : 0;
      if (held && repeat > 0.28) {
        repeat -= 0.11;
        walk(held);
      }
      for (const e of rules.step(s, dt, Math.random)) {
        if (e === 'caught') {
          kit.sound('bad');
          fx.say(320, 220, '被貓坐住了');
        } else if (e === 'asleep') kit.sound('good');
        else {
          kit.sound('great');
          fx.say(320, 220, '全部睡著了！');
          clear = 1.5;
        }
      }
      hud();
      if (s.hearts <= 0) kit.end(s.score, '被貓包圍了', `走到第 ${s.level} 關。老鼠變成貓的坐墊，很暖。`);
    },
    draw() {
      p.bg('#ffe9b8');
      p.box(X - 6, Y - 6, rules.W * C + 12, rules.H * C + 12, 12, '#fff6df', 4);
      s.cells.forEach((cell, i) => {
        const [x, y] = center(i);
        if (cell === 'box') {
          p.box(x - 16, y - 16, 32, 32, 6, '#f0b45f', 2.5);
          p.line([x - 9, y, x + 9, y], '#c98f45', 2.5);
        } else if (cell === 'wall') p.box(x - 16, y - 16, 32, 32, 10, '#a79bb0', 2.5);
      });
      for (const cat of s.cats) {
        const [x, y] = center(cat.at);
        const fill = cat.asleep ? '#cfc3e8' : '#ff9a5c';
        p.poly([x - 14, y - 4, x - 13, y - 18, x - 4, y - 11, x + 4, y - 11, x + 13, y - 18, x + 14, y - 4], fill, 2.5);
        p.oval(x, y, 15, 13, fill, 2.5);
        if (cat.asleep) {
          p.arc(x - 6, y - 2, 3, 0, Math.PI, O, 2);
          p.arc(x + 6, y - 2, 3, 0, Math.PI, O, 2);
          p.label('z', x + 16, y - 16, 15);
        } else p.face(x, y - 2, 0.7, 'flat');
      }
      const [x, y] = center(s.me);
      if (!s.safe || Math.floor(s.safe * 8) % 2 === 0) {
        p.line([x + 10, y + 8, x + 18, y + 4, x + 16, y - 4], '#a79bb0', 3);
        for (const d of [-1, 1]) p.ball(x + d * 9, y - 9, 6, '#c4c1d6', 2.5);
        p.oval(x, y + 2, 13, 11, '#c4c1d6', 2.5);
        p.face(x, y, 0.6, 'smile');
      }
      fx.draw();
    },
    down: swipe.down,
    move: swipe.move,
    up: swipe.up,
    key(code) {
      const d = directionOf(code);
      if (d) walk(d);
      return Boolean(d);
    },
  };
};
export default create;
