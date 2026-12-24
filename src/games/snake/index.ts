import { apple } from '../../art/props';
import { O } from '../../art/draw';
import { directionOf, effects, pen, swiper } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [31, 10, 38];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const fruit = await kit.sprite(apple(0, 0), 18, 1.2);
  let s = rules.create(Math.random);
  let clock = 0;
  let over = 0;
  const spot = (i: number) => [X + (i % rules.W) * C + C / 2, Y + Math.floor(i / rules.W) * C + C / 2] as const;
  const hud = () => kit.hud(s.score, `吃了 ${s.eaten} 顆，身長 ${s.body.length}`);
  /* 滑動轉彎；點一下就往點的那邊轉 */
  const swipe = swiper((d) => rules.turn(s, d), (at) => {
    const [x, y] = spot(s.body[0]!);
    const flat = s.way === 'left' || s.way === 'right';
    rules.turn(s, flat ? (at.y > y ? 'down' : 'up') : at.x > x ? 'right' : 'left');
  }, 24);
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      const e = rules.step(s, dt, Math.random);
      if (e) {
        const [x, y] = spot(s.body[0]!);
        kit.sound(e === 'crash' ? 'bad' : e === 'bonus' ? 'great' : 'good');
        if (e !== 'crash') fx.say(x, y - 20, e === 'bonus' ? '+50' : '+10');
        hud();
      }
      if (s.over && (over += dt) > 0.9) kit.end(s.score, '撞到了', `吃了 ${s.eaten} 顆蘋果，身長 ${s.body.length}。${s.eaten > 30 ? '尾巴已經忘記頭長什麼樣子。' : '貪吃不是缺點，不看路才是。'}`);
    },
    draw() {
      p.bg('#b9dc6d');
      p.box(X - 6, Y - 6, rules.W * C + 12, rules.H * C + 12, 14, '#e4f5a6', 4);
      for (let i = 0; i < rules.W * rules.H; i++) if ((i + Math.floor(i / rules.W)) % 2) p.box(X + (i % rules.W) * C, Y + Math.floor(i / rules.W) * C, C, C, 0, '#dbef97', 0);
      const [ax, ay] = spot(s.apple);
      fruit(ax, ay + 3, 1.05 + Math.sin(clock * 4) * 0.05);
      if (s.bonus >= 0) {
        const [bx, by] = spot(s.bonus);
        if (s.bonusTime > 2 || Math.floor(clock * 8) % 2) p.star(bx, by, 15);
      }
      const points = s.body.flatMap((i) => [...spot(i)]);
      p.line(points, O, 26);
      p.line(points, s.over ? '#a9c48e' : '#6cc46a', 20);
      p.line(points, s.over ? '#c4d8ae' : '#a4e08f', 6);
      const [x, y] = spot(s.body[0]!);
      p.ball(x, y, 16, '#6cc46a');
      if (s.over) {
        for (const d of [-6, 6]) for (const q of [-1, 1]) p.line([x + d - 3, y - 4 - 3 * q, x + d + 3, y - 4 + 3 * q], O, 2.5);
      } else p.face(x, y - 3, 0.8, 'smile');
      fx.draw();
    },
    down: swipe.down,
    move: swipe.move,
    up: swipe.up,
    key(code) {
      const d = directionOf(code);
      if (d) rules.turn(s, d);
      return Boolean(d);
    },
  };
};
export default create;
