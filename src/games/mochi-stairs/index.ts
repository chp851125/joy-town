import { mochi, mochiFlat } from '../../art/characters';
import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import { sides } from '../../game-kit/sides';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors: Record<rules.Kind, string> = { plain: '#7ddc9a', spike: '#cfc3e8', spring: '#ffd23f', left: '#6fc9f5', right: '#6fc9f5', weak: '#ffb98a' };
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const control = sides(kit);
  const [body, flat] = await Promise.all([kit.sprite(mochi(), 52, 0.8), kit.sprite(mochiFlat(), 52, 0.8)]);
  let s = rules.create(Math.random);
  let clock = 0;
  let squash = 0;
  let over = 0;
  let hurt = 0;
  const hud = () => kit.hud(s.floor, `地下 ${s.floor} 樓`);
  return {
    start() {
      s = rules.create(Math.random);
      over = hurt = squash = 0;
      control.reset();
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      squash = Math.max(0, squash - dt * 5);
      hurt = Math.max(0, hurt - dt);
      fx.update(dt);
      if (s.over) {
        if ((over += dt) > 0.7) kit.end(s.floor, s.over === 'fell' ? '踩空了' : '麻糬扁了', `走到地下 ${s.floor} 樓。${s.floor < 20 ? '麻糬覺得一樓其實也不錯。' : s.floor < 60 ? '這裡已經沒有手機訊號了。' : '再往下可能會挖到恐龍。'}`);
        return;
      }
      for (const e of rules.step(s, dt, control.get(), Math.random)) {
        if (e === 'land') {
          squash = 1;
          kit.sound('tap');
        } else if (e === 'spring') kit.sound('jump');
        else {
          kit.sound('bad');
          hurt = 0.5;
          fx.say(s.x, s.y + 30, '痛');
        }
      }
      hud();
    },
    draw() {
      p.bg('#8f86d6');
      const drift = (clock * 30) % 80;
      for (let y = -1; y < 7; y++) for (let x = 0; x < 9; x++) p.box(x * 80 - (y % 2 ? 40 : 0), y * 80 - drift + 40, 76, 76, 8, '#9890de', 0);
      for (const q of s.steps) {
        const shake = q.kind === 'weak' && q.life < 0.45 ? Math.sin(clock * 70) * 2 : 0;
        if (q.kind === 'spike') for (let x = q.x + 4; x < q.x + q.w - 10; x += 15) p.poly([x, q.y + 2, x + 7.5, q.y - 11, x + 15, q.y + 2], '#fff', 2.5);
        p.box(q.x + shake, q.y, q.w, 15, 6, colors[q.kind]);
        if (q.kind === 'left' || q.kind === 'right') {
          const d = q.kind === 'left' ? -1 : 1;
          for (let i = 0; i < 4; i++) {
            const x = q.x + 14 + ((((i * (q.w - 24)) / 4 + d * clock * 40) % (q.w - 24)) + q.w - 24) % (q.w - 24);
            p.line([x - d * 3, q.y + 4, x + d * 3, q.y + 7.5, x - d * 3, q.y + 11], '#fff', 2.5);
          }
        }
        if (q.kind === 'spring') p.line([q.x + 12, q.y + 8, q.x + q.w - 12, q.y + 8], '#ff9a4a', 4);
      }
      for (let x = 0; x < 640; x += 24) p.poly([x, 0, x + 24, 0, x + 12, rules.TOP], '#e9e6ff', 2.5);
      if (s.over) flat(s.x, Math.min(440, s.y), 0.7);
      else if (!s.safe || Math.floor(clock * 16) % 2) body(s.x, s.y - 1 + squash * 3, 0.7, 0, 1 + squash * 0.12, 1 - squash * 0.14);
      p.box(16, 440, 188, 26, 13, '#fffdf8');
      p.box(20, 444, 18 * Math.max(0, s.life), 18, 9, hurt ? '#fff' : s.life > 4 ? '#7ddc9a' : '#ff6f86', 0);
      p.text('體力', 110, 454, 15, O);
      fx.draw();
    },
    down: control.down,
    move: control.move,
    up: control.up,
    key: control.key,
  };
};
export default create;
