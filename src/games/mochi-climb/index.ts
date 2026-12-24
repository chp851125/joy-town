import { mochi } from '../../art/characters';
import { cloud } from '../../art/props';
import { effects, pen } from '../../game-kit/pen';
import { sides } from '../../game-kit/sides';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors: Record<rules.Kind, string> = { plain: '#7ddc9a', move: '#6fc9f5', weak: '#ffb98a', spring: '#ffd23f' };
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const control = sides(kit);
  const [body, sky] = await Promise.all([kit.sprite(mochi(), 52, 0.8), kit.sprite(cloud(0, 0, 1), 32, 2)]);
  let s = rules.create(Math.random);
  let over = 0;
  const hud = () => kit.hud(s.floor, `${s.floor} 樓`);
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      control.reset();
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (s.over) {
        if ((over += dt) > 0.6) kit.end(s.floor, '掉下去了', `爬到 ${s.floor} 樓。${s.floor < 25 ? '電梯其實就在旁邊。' : s.floor < 80 ? '麻糬有點喘，但不承認。' : '這裡的雲嚐起來像棉花糖。'}`);
        return;
      }
      for (const e of rules.step(s, dt, control.get(), Math.random)) {
        kit.sound(e === 'spring' ? 'good' : 'jump');
        fx.pop(s.x, 480 - (s.y - rules.FEET - s.camera), '#fff', 5, 70);
      }
      hud();
    },
    draw() {
      /* 越高天色越暗 */
      const night = Math.min(1, s.floor / 150);
      p.bg(`hsl(${200 + night * 45} ${80 - night * 35}% ${84 - night * 42}%)`);
      for (let i = 0; i < 6; i++) sky((i * 137) % 640, 520 - ((((i * 130 - s.camera * 0.4) % 620) + 620) % 620), 1 + (i % 3) * 0.4);
      const at = (y: number) => 480 - (y - s.camera);
      for (const q of s.steps) {
        if (q.gone) continue;
        const y = at(q.y);
        p.box(q.x, y, q.w, 15, 7, colors[q.kind]);
        if (q.kind === 'weak') p.line([q.x + q.w * 0.4, y + 3, q.x + q.w * 0.5, y + 8, q.x + q.w * 0.46, y + 13], '#b0632f', 2);
        if (q.kind === 'spring') p.box(q.x + q.w / 2 - 14, y - 7, 28, 8, 4, '#ff7f96');
        if (q.floor && q.floor % 10 === 0) p.label(`${q.floor} 樓`, q.x + q.w / 2, y + 30, 17);
      }
      const stretch = 1 + Math.max(-0.1, Math.min(0.14, s.vy / 4500));
      for (const x of s.x > 590 ? [s.x, s.x - 640] : s.x < 50 ? [s.x, s.x + 640] : [s.x]) body(x, at(s.y), 0.7, s.vx / 2600, 1 / stretch, stretch);
      if (!s.floor) p.label('左右移動，麻糬會自己跳', 320, 220, 24);
      fx.draw();
    },
    down: control.down,
    move: control.move,
    up: control.up,
    key: control.key,
  };
};
export default create;
