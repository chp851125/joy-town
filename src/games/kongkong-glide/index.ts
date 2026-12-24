import { kongkong } from '../../art/characters';
import { apple, cloud } from '../../art/props';
import { O } from '../../art/draw';
import { cheer, doll, type Act } from '../../game-kit/doll';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [hero, puff, food] = await Promise.all([doll(kit, kongkong()), kit.sprite(cloud(0, 0, 1), 32, 2), kit.sprite(apple(0, 0), 18, 1.7)]);
  let s = rules.create();
  let hold = false;
  let over = 0;
  let clock = 0;
  const hud = () => kit.hud(rules.score(s), s.mode === 'angle' ? '點一下決定角度' : s.mode === 'power' ? '再點一下決定力道' : `飛了 ${rules.meters(s)} 公尺，吃了 ${s.fish} 顆蘋果`);
  const press = () => {
    if (rules.press(s)) kit.sound(s.mode === 'fly' ? 'great' : 'tap');
    hud();
  };
  return {
    start() {
      s = rules.create();
      hold = false;
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      clock += dt;
      for (const e of rules.step(s, dt, hold || kit.held.has('Space'), Math.random)) {
        kit.sound(e === 'fish' ? 'good' : e === 'land' ? 'tap' : 'jump');
        if (e === 'kite') fx.say(220, 180, '順風！');
        if (e === 'spring') fx.say(220, 300, '彈起來！');
      }
      hud();
      if (s.mode === 'over' && (over += dt) > 1) kit.end(rules.score(s), '降落了', `飛了 ${rules.meters(s)} 公尺，吃了 ${s.fish} 顆蘋果。${rules.meters(s) > 250 ? '空空是空心的，本來就比較輕。' : '空空拍拍披風，說目的地就是這裡。'}`);
    },
    draw() {
      const up = Math.max(0, s.y - 230);
      const cx = s.x - (s.mode === 'fly' || s.mode === 'over' ? Math.min(200, 110 + s.x * 0.2) : 110);
      const gy = 410 + up;
      p.bg(`hsl(${200 + Math.min(30, up / 14)} 85% ${86 - Math.min(26, up / 20)}%)`);
      for (let i = 0; i < 7; i++) puff(((i * 171 - cx * 0.25) % 760 + 760) % 760 - 60, 60 + ((i * 83) % 220) + up * 0.3, 1 + (i % 3) * 0.35);
      for (let i = 0; i < 9; i++) p.poly([0, 0, 70, -70 - (i % 3) * 25, 140, 0].map((v, n) => (n % 2 ? gy + v : v + ((i * 120 - cx * 0.5) % 1080 + 1080) % 1080 - 200)), '#b7dcc0', 0);
      p.box(-10, gy, 660, 400, 0, '#a5df94', 4);
      for (let m = Math.floor(cx / 400); m < cx / 400 + 3; m++) if (m > 0) {
        p.line([m * 400 - cx, gy, m * 400 - cx, gy - 30], O, 4);
        p.label(`${m * 20} 公尺`, m * 400 - cx, gy - 44, 16);
      }
      p.poly([-300 - cx, gy - 170, 10 - cx, gy - 40, 40 - cx, gy - 52, 40 - cx, gy + 4, -300 - cx, gy + 4], '#8fc7ff', 4);
      for (const t of s.things) {
        const [x, y] = [t.x - cx, gy - 34 - t.y];
        if (t.used && t.kind !== 'spring') continue;
        if (t.kind === 'fish') food(x, y, 1.6);
        if (t.kind === 'cloud') {
          p.oval(x, y, 38, 20, '#fff');
          p.face(x, y - 3, 1, 'smile');
        }
        if (t.kind === 'spring') {
          p.oval(x, gy + 4, 48, 13, '#7bd3ee');
          for (const d of [-18, 6]) p.line([x + d, gy - 10, x + d + 6, gy - 22, x + d, gy - 34], '#ffffffc0', 4);
        }
        if (t.kind === 'kite') {
          p.poly([x, y - 26, x + 20, y, x, y + 26, x - 20, y], '#ff7f96');
          p.line([x, y + 26, x - 8, y + 40, x + 4, y + 52], O, 2.5);
        }
      }
      const [hx, hy] = [s.x - cx, gy - 34 - s.y];
      p.at(hx, hy - 6, () => {
        const flap = Math.sin(clock * 13);
        const fly: Act = { a: [-13, -52], b: [13, -52], c: [-9 + flap * 2, 62], d: [9 + flap * 2, 62] };
        hero(0, 0, 0.62, {
          mid: true,
          ...(s.mode === 'fly' ? (hold ? { ...fly, a: [-42, -18], b: [42, -18] } : fly) : s.mode === 'over' ? cheer(over * 8) : { a: [-26, 26, 12], b: [26, 26, 12] }),
          back: () => p.poly([-18, -12, 18, -12, 34 + flap * 3, 58, 12, 50, 0, 62 + flap * 4, -12, 50, -34 + flap * 3, 58], '#ff6f86'),
          hold: () => p.box(-22, 9, 44, 7, 3, '#ff6f86', 2.5),
        });
      }, 1, s.mode === 'fly' ? Math.PI / 2 - Math.atan2(s.vy, s.vx) * 0.5 - s.tilt * 0.4 : 0);
      if (s.mode === 'angle' || s.mode === 'power') {
        p.line([hx, hy, hx + Math.cos(s.angle) * 90, hy - Math.sin(s.angle) * 90], '#ff6f61', 7);
        p.box(230, 440, 300, 24, 12, '#fff');
        if (s.mode === 'power') p.box(234, 444, 292 * s.power, 16, 8, '#ff7f96', 0);
      } else {
        p.box(20, 20, 160, 22, 11, '#fff');
        if (s.air > 3) p.box(24, 24, 1.52 * s.air, 14, 7, '#6fc9f5', 0);
        p.label('滑翔體力（按住使用）', 270, 31, 15);
      }
      fx.draw();
    },
    down() {
      hold = true;
      press();
    },
    up: () => void (hold = false),
    key(code) {
      if (code !== 'Space') return false;
      press();
      return true;
    },
  };
};
export default create;
