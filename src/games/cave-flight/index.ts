import { chick } from '../../art/props';
import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const bird = await kit.sprite(chick(0, 0), 18, 1.4);
  let s = rules.create();
  let hold = false;
  let clock = 0;
  let over = 0;
  const hud = () => kit.hud(rules.score(s), `飛了 ${Math.floor(s.x / 40)} 公尺，種子 ${s.eaten} 顆`);
  return {
    start() {
      s = rules.create();
      hold = false;
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      for (const e of rules.step(s, dt, hold || kit.held.has('Space') || kit.held.has('ArrowUp'), Math.random)) {
        kit.sound(e === 'eat' ? 'good' : 'bad');
        e === 'eat' ? fx.say(rules.X, s.y - 34, '+10') : fx.pop(rules.X, s.y, '#ffdb58', 12, 180);
      }
      hud();
      if (s.over && (over += dt) > 0.8) kit.end(rules.score(s), '撞到了', `飛了 ${Math.floor(s.x / 40)} 公尺。山洞表示它一直都在這裡。`);
    },
    draw() {
      p.bg('#ffe3b8');
      for (let i = 0; i < 8; i++) p.oval(((i * 110 - s.x * 0.3) % 880 + 880) % 880 - 100, 200 + ((i * 67) % 120), 60, 90, '#ffd9a0', 0);
      for (const side of ['top', 'bottom'] as const) {
        const edge = side === 'top' ? -20 : 500;
        const points = s.caves.flatMap((c, i) => [(s.first + i) * rules.SEG - s.x + rules.X, c[side]]);
        p.poly([points[0]!, edge, ...points, points.at(-2)!, edge], '#a98a9e', 5);
        s.caves.forEach((c, i) => {
          const x = (s.first + i) * rules.SEG - s.x + rules.X;
          if ((s.first + i) % 3 === 0) p.ball(x, c[side] + (side === 'top' ? -34 : 34), 8, '#bb9db0', 0);
        });
      }
      for (const d of s.drops) {
        const x = d.x - s.x + rules.X;
        p.oval(x, d.y + Math.sin(clock * 5 + d.x) * 3, 8, 11, '#8fd07a');
      }
      if (!s.over || over < 0.1) {
        const flap = Math.sin(clock * 24) * 8;
        bird(rules.X, s.y, 1.25, s.vy / 700);
        p.poly([rules.X - 6, s.y, rules.X - 24, s.y - 5 - flap, rules.X - 14, s.y + 9], '#ffc93f', 2.5);
      }
      if (s.x < 500) p.label('按住往上飛，放開往下', 340, 240, 24, O);
      fx.draw();
    },
    down: () => void (hold = true),
    up: () => void (hold = false),
    key: (code) => code === 'Space' || code === 'ArrowUp',
  };
};
export default create;
