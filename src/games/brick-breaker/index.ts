import { O } from '../../art/draw';
import { candy, effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const powers = { wide: ['長', '#7ddc9a', '變長了'], multi: ['多', '#ffd23f', '變多了'], slow: ['慢', '#a5dcf7', '變慢了'] } as const;
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let clear = 0;
  let over = 0;
  const hud = () => kit.hud(s.score, `第 ${s.level + 1} 關　${'♥'.repeat(Math.max(0, s.hearts))}`);
  const go = () => rules.launch(s) && kit.sound('jump');
  return {
    start() {
      s = rules.create();
      clear = over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (s.hearts <= 0) {
        if ((over += dt) > 0.8) kit.end(s.score, '球都掉光了', `打到第 ${s.level + 1} 關。剩下的餅乾鬆了一口氣。`);
        return;
      }
      if (clear) {
        if ((clear -= dt) > 0) return;
        clear = 0;
        s = rules.create(s.level + 1, Math.min(5, s.hearts + 1), s.score);
      }
      if (kit.held.has('ArrowLeft')) s.paddle -= 520 * dt;
      if (kit.held.has('ArrowRight')) s.paddle += 520 * dt;
      const kinds = s.drops.map((d) => ({ ...d }));
      for (const e of rules.step(s, dt, Math.random)) {
        if (e.type === 'brick') fx.pop(e.x, e.y, '#fff', 6);
        if (e.type === 'power') fx.say(e.x, e.y - 40, powers[kinds.find((d) => Math.abs(d.x - e.x) < 1)?.kind ?? 'wide'][2]);
        if (e.type === 'clear') {
          clear = 1.2;
          fx.say(320, 220, '清光了！');
        }
        kit.sound(({ brick: 'tap', paddle: 'tap', lost: 'bad', power: 'good', clear: 'great' } as const)[e.type]);
      }
      hud();
    },
    draw() {
      p.bg('#8fd0f2');
      for (let i = 0; i < 20; i++) p.ball((i * 137) % 640, (i * 89) % 480, 14 + (i % 3) * 8, '#9ed8f5', 0);
      for (const b of s.bricks) {
        const row = Math.round((b.y - rules.TOP) / rules.BH);
        p.box(b.x + 2, b.y + 2, rules.BW - 4, rules.BH - 4, 7, b.hits > 2 ? '#a98aa0' : b.hits > 1 ? '#e0a468' : candy[row % 6]!, 2.5);
        p.line([b.x + 9, b.y + 8, b.x + 20, b.y + 8], '#ffffffb0', 3);
        if (b.max > 1 && b.hits < b.max) p.line([b.x + 28, b.y + 4, b.x + 33, b.y + 11, b.x + 29, b.y + 18], O, 2);
      }
      for (const d of s.drops) {
        p.ball(d.x, d.y, 13, powers[d.kind][1]);
        p.text(powers[d.kind][0], d.x, d.y + 1, 15);
      }
      const w = rules.width(s);
      p.box(s.paddle - w / 2, rules.PADDLE_Y - 8, w, 18, 9, '#ff6f86', 4);
      p.box(s.paddle - w / 2 + 12, rules.PADDLE_Y - 4, w - 24, 4, 2, '#ffb3c1', 0);
      for (const b of s.balls) {
        p.ball(b.x, b.y, rules.R, '#fffdf8');
        p.ball(b.x - 2.5, b.y - 1, 1.2, O, 0);
        p.ball(b.x + 2.5, b.y - 1, 1.2, O, 0);
      }
      if (s.stuck && s.hearts > 0) p.label('點一下發球', 320, 330, 26);
      fx.draw();
    },
    down(at) {
      s.paddle = at.x;
      if (!at.touch) go();
    },
    move: (at) => void (s.paddle = at.x),
    up: (at) => void (at.touch && go()),
    key(code) {
      if (code === 'Space') go();
      return ['Space', 'ArrowLeft', 'ArrowRight'].includes(code);
    },
  };
};
export default create;
