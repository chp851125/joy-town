import { O } from '../../art/draw';
import { candy, effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [20, 20, 16];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let upright = true;
  let clear = 0;
  let at = { x: 320, y: 220 };
  const turn: Button = { id: 'turn', label: '', x: 240, y: 430, w: 160, h: 40 };
  const hud = () => kit.hud(s.score, `第 ${s.level} 關　圍了 ${Math.floor(rules.filled(s) * 100)}％／75％　${'♥'.repeat(Math.max(0, s.hearts))}`);
  const flip = () => {
    upright = !upright;
    kit.sound('tap');
  };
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
        if ((clear -= dt) > 0) return;
        clear = 0;
        s = rules.create(Math.random, s.level + 1, Math.min(6, s.hearts + 1), s.score);
      }
      for (const e of rules.step(s, dt)) {
        kit.sound(e === 'broken' ? 'bad' : e === 'clear' ? 'great' : 'good');
        if (e === 'clear') {
          clear = 1.4;
          fx.say(320, 200, '過關！愛心 +1');
        }
      }
      hud();
      if (s.hearts <= 0) kit.end(s.score, '圍牆全倒了', `走到第 ${s.level} 關。泡泡們宣布這裡是它們的地盤。`);
    },
    draw() {
      p.bg('#9db4e8');
      p.box(X - 6, Y - 6, rules.W * C + 12, rules.H * C + 12, 10, '#f4f8ff', 4);
      s.solid.forEach((x, i) => x && p.box(X + (i % rules.W) * C, Y + Math.floor(i / rules.W) * C, C, C, 0, (i + Math.floor(i / rules.W)) % 2 ? '#c9b6f5' : '#d5c5fa', 0));
      for (const g of s.growing) for (const i of g.cells) p.box(X + (i % rules.W) * C + 1, Y + Math.floor(i / rules.W) * C + 1, C - 2, C - 2, 5, g.dx + g.dy > 0 ? '#ff7f96' : '#6fc9f5', 2);
      const [cx, cy] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
      if (!s.growing.length && cx >= 0 && cx < rules.W && cy >= 0 && cy < rules.H) {
        const [mx, my] = [X + cx * C + C / 2, Y + cy * C + C / 2];
        p.line(upright ? [mx, my - 24, mx, my + 24] : [mx - 24, my, mx + 24, my], O, 4);
      }
      s.balls.forEach((b, i) => {
        p.ball(X + b.x * C, Y + b.y * C, 9.5, candy[i % 6]!, 2.5);
        p.face(X + b.x * C, Y + b.y * C - 1, 0.45, 'smile');
      });
      p.button({ ...turn, label: upright ? '直的 ↕' : '橫的 ↔' });
      p.text('右鍵或空白鍵換方向', 420, 451, 16, O, 'left');
      fx.draw();
    },
    down(q) {
      at = q;
      if (inside(turn, q, 3)) return flip();
      if (!clear && rules.build(s, Math.floor((q.x - X) / C), Math.floor((q.y - Y) / C), upright)) kit.sound('tap');
    },
    move: (q) => void (at = q),
    alt: flip,
    key(code) {
      if (code !== 'Space') return false;
      flip();
      return true;
    },
  };
};
export default create;
