import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await kit.sprite(curlyHead(), 48, 1);
  let s = rules.create(Math.random);
  let drag: { x: number; y: number; dx: number; dy: number } | undefined;
  let over = 0;
  let clock = 0;
  const hud = () => kit.hud(s.score, `剩 ${s.left} 支箭，風 ${s.wind ? `${s.wind > 0 ? '→' : '←'} ${Math.abs(s.wind / 10)}` : '無'}`);
  const arrow = (x: number, y: number, angle: number) =>
    p.at(x, y, () => {
      p.line([-44, 0, 0, 0], O, 5);
      p.poly([0, 0, -10, -5, -10, 5], '#8a6f86', 2);
      p.poly([-46, 0, -54, -7, -42, -7, -36, 0, -42, 7, -54, 7], '#ff7f96', 2);
    }, 1, angle);
  return {
    start() {
      s = rules.create(Math.random);
      drag = undefined;
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      const { x, y } = s.target;
      const points = rules.step(s, dt, Math.random);
      if (points !== undefined) {
        kit.sound(points === 100 ? 'great' : points ? 'good' : 'bad');
        fx.say(x - 20, y - 80, points === 100 ? '正中紅心 +100' : points ? `+${points}` : '飛走了');
      }
      hud();
      if (!s.left && !s.arrow && (over += dt) > 1.2) kit.end(s.score, '箭射完了', `拿到 ${s.score} 分，紅心 ${s.bulls} 次。${s.bulls > 3 ? '捲捲的瀏海終於不擋視線了。' : '遠方的稻草人說它沒事。'}`);
    },
    draw() {
      p.bg('#c9efff');
      p.oval(140, 470, 340, 130, '#c2ebb0', 0);
      p.oval(520, 480, 320, 110, '#b2e29e', 0);
      p.box(-10, 420, 660, 80, 0, '#a5df94', 0);
      const { x, y } = s.target;
      p.line([x + 4, y, x + 26, 440], '#b57a42', 9);
      for (const [r, color] of [[62, '#fff'], [42, '#6fc9f5'], [24, '#ffd23f'], [10, '#ff5d73']] as const) p.oval(x, y, r * 0.34, r, color, 3);
      for (const a of s.stuck) arrow(x, y + a.dy, 0);
      hero(rules.BOW.x - 40, rules.BOW.y + 8, 0.95);
      p.box(rules.BOW.x - 66, rules.BOW.y + 48, 52, 52, 22, '#fffdf8');
      const { power, angle } = drag ? rules.pull(drag.dx, drag.dy) : { power: 0, angle: -0.1 };
      if (drag && power > 0.05) {
        const test = rules.launch(power, angle);
        for (let i = 0; i < 16; i++) {
          rules.fly(test, s.wind, 0.04);
          if (i % 2) p.ball(test.x, test.y, 4 - i * 0.12, '#ffffffd0', 0);
        }
      }
      p.at(rules.BOW.x, rules.BOW.y, () => {
        p.arc(-12, 0, 48, -1.15, 1.15, O, 10);
        p.arc(-12, 0, 48, -1.15, 1.15, '#e0a468', 5);
        p.line([8, -44, -8 - power * 34, 0, 8, 44], '#fff', 2.5);
      }, 1, angle);
      if (!s.arrow && s.left) arrow(rules.BOW.x + Math.cos(angle) * (38 - power * 34), rules.BOW.y + Math.sin(angle) * (38 - power * 34), angle);
      if (s.arrow) arrow(s.arrow.x, s.arrow.y, Math.atan2(s.arrow.vy, s.arrow.vx));
      p.line([320, 90, 320, 36], O, 4);
      const wave = Math.sin(clock * 7) * 5;
      const reach = s.wind;
      p.poly([320, 36, 320 + reach, 42 + wave * Math.sign(reach), 320 + reach, 54 + wave * Math.sign(reach), 320, 64], '#ff7f96');
      if (!drag && s.shot === 0) p.label('按住往左後方拉，放開射出', 320, 452, 22);
      fx.draw();
    },
    down(at) {
      if (!s.arrow) drag = { x: at.x, y: at.y, dx: 0, dy: 0 };
    },
    move(at) {
      if (drag) Object.assign(drag, { dx: Math.max(1, drag.x - at.x), dy: drag.y - at.y });
    },
    up() {
      if (drag && rules.shoot(s, drag.dx, drag.dy)) kit.sound('jump');
      drag = undefined;
    },
  };
};
export default create;
