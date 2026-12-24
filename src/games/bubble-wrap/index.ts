import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const looks = [['#ffd0de', '#fff3f7', '#ffb3c8'], ['#bfe6fb', '#eefaff', '#8fd0f2'], ['#c9f0d3', '#f2fff5', '#93dcaa']] as const;
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let held: { x: number; y: number } | undefined;
  let slide = 0;
  const hud = () => kit.hud(s.score, `第 ${s.sheet}／${rules.SHEETS} 張，剩 ${s.bubbles.filter((b) => !b.popped).length} 顆`);
  const pop = (x: number, y: number) => {
    if (slide) return;
    const b = rules.pop(s, x, y);
    if (!b) return;
    kit.sound(b.gift ? 'good' : 'pop');
    if (b.gift) {
      fx.pop(b.x, b.y, '#ffd23f', 8);
      fx.say(b.x, b.y - 20, '嗨');
    }
    if (rules.isClear(s)) {
      slide = 1.4;
      kit.sound('great');
      fx.say(320, 230, s.sheet < rules.SHEETS ? '換一張' : '全部戳完');
    }
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      slide = 0;
      held = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (!slide || (slide -= dt) > 0) return;
      slide = 0;
      if (!rules.next(s, Math.random)) kit.end(s.score, '戳完了', `一共 ${s.popped} 顆，找到 ${s.gifts} 個躲在裡面的傢伙。手指辛苦了。`);
      hud();
    },
    draw() {
      const [bg, light, line] = looks[(s.sheet - 1) % 3]!;
      p.bg(bg);
      p.at(slide && slide < 0.5 ? (0.5 - slide) * 1500 : 0, 0, () => {
        p.box(10, 14, 620, 452, 18, light, 4);
        for (const b of s.bubbles) {
          if (b.popped) {
            p.ball(b.x, b.y, rules.R - 2, line, 0);
            p.ball(b.x, b.y, rules.R - 5, bg, 0);
            if (b.gift) p.face(b.x, b.y - 2, 0.8, 'smile');
            else {
              const a = b.tilt;
              p.line([b.x - Math.cos(a) * 11, b.y - Math.sin(a) * 11, b.x + 2, b.y + 3, b.x + Math.cos(a + 0.7) * 12, b.y + Math.sin(a + 0.7) * 12], line, 3);
            }
            continue;
          }
          p.ball(b.x, b.y + 2, rules.R - 1, line, 0);
          p.ball(b.x, b.y, rules.R - 2, '#ffffff', 2.5);
          p.ball(b.x + 1, b.y + 2, rules.R - 6, light, 0);
          p.arc(b.x, b.y, rules.R - 8, 3.5, 4.7, '#fff', 4);
          p.ball(b.x + 8, b.y + 8, 3, line, 0);
        }
      });
      fx.draw();
    },
    down(at) {
      held = at;
      pop(at.x, at.y);
    },
    move(at) {
      if (!held) return;
      const n = Math.ceil(Math.hypot(at.x - held.x, at.y - held.y) / 14) || 1;
      for (let i = 1; i <= n; i++) pop(held.x + ((at.x - held.x) * i) / n, held.y + ((at.y - held.y) * i) / n);
      held = at;
    },
    up: () => void (held = undefined),
  };
};
export default create;
