import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame, Point } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let holding = false;
  let flash = [0, 0, 0];
  let trail: number[] = [];
  let over = 0;
  const hud = () => kit.hud(s.score, s.mode === 'wait' ? '按住蓄力，放開發球' : `剩 ${s.balls} 顆，倍率 ×${s.times}`);
  const down = (side: 0 | 1) => {
    if (s.mode === 'wait') holding = true;
    else if (!s.press[side]) kit.sound('tap');
    s.press[side] = true;
  };
  const up = () => {
    if (holding) {
      rules.launch(s);
      kit.sound('jump');
    }
    holding = false;
    s.press = [false, false];
  };
  const keys = () => [['ArrowLeft', 'KeyZ', 'KeyA'], ['ArrowRight', 'Slash', 'KeyD']].map((list) => list.some((x) => kit.held.has(x)));
  let before = [false, false, false];
  let pointer = false;
  return {
    start() {
      s = rules.create();
      holding = pointer = false;
      over = 0;
      trail = [];
      fx.clear();
      hud();
    },
    update(dt) {
      const now = [...keys(), kit.held.has('Space') || kit.held.has('ArrowDown')];
      if (!pointer) {
        if (s.mode === 'wait') {
          if (now.some(Boolean)) holding = true;
          else if (holding) up();
        } else if (now.some((x, i) => x !== before[i])) {
          if ((now[0] && !before[0]) || (now[1] && !before[1])) kit.sound('tap');
          s.press = [now[0]!, now[1]!];
        }
      }
      before = now;
      if (holding && s.mode === 'wait') s.charge = Math.min(1, s.charge + dt * 1.1);
      for (const e of rules.step(s, dt)) {
        if (e.type === 'lost') kit.sound('bad');
        else if (e.type === 'saved') fx.say(305, 380, '再給你一次');
        else {
          kit.sound(e.type === 'bonus' ? 'great' : e.type === 'lamp' ? 'good' : 'tap');
          if (e.points >= 50) fx.say(e.x, e.y - 20, `+${e.points}`);
          fx.pop(e.x, e.y, '#ffd23f', 6);
          const i = rules.bumpers.findIndex((b) => b.x === e.x && b.y === e.y);
          if (e.type === 'bumper') flash[i] = 0.2;
        }
      }
      flash = flash.map((x) => Math.max(0, x - dt));
      trail = [s.x, s.y, ...trail].slice(0, 16);
      fx.update(dt);
      hud();
      if (s.mode === 'over' && (over += dt) > 0.8) kit.end(s.score, '球都掉光了', `拿到 ${s.score} 分。彈珠滾完全程，有點暈。`);
    },
    draw() {
      p.bg('#6f63b8');
      for (let i = 0; i < 18; i++) p.star((i * 97) % 640, (i * 151) % 480, 5, '#ffffff40', 0);
      kit.ctx.save();
      kit.ctx.beginPath();
      kit.ctx.moveTo(150, 480);
      kit.ctx.lineTo(150, 118);
      kit.ctx.ellipse(320, 118, 170, 104, 0, Math.PI, Math.PI * 2);
      kit.ctx.lineTo(490, 480);
      kit.ctx.fillStyle = '#ffe3ec';
      kit.ctx.fill();
      kit.ctx.restore();
      p.oval(305, 300, 74, 40, '#ffd0de', 0);
      p.text(`×${s.times}`, 305, 302, 40, '#ff9fb8');
      for (const side of [[150, 362, 240, 420, 150, 480], [460, 362, 370, 420, 460, 480]]) p.poly(side, '#c9a0f5');
      p.poly([186, 288, 186, 336, 222, 360], '#7ddc9a');
      p.poly([424, 288, 424, 336, 388, 360], '#7ddc9a');
      for (const w of rules.walls) p.line([w.x1, w.y1, w.x2, w.y2], w.kind === 'gate' ? '#ff9fb8' : O, w.kind === 'gate' ? 3 : 6);
      rules.lamps.forEach((lamp, i) => p.ball(lamp.x, lamp.y, 9, s.lit[i] ? '#ffd23f' : '#fff'));
      rules.bumpers.forEach((b, i) => {
        const r = b.r + (flash[i] ? 5 : 0);
        p.ball(b.x, b.y, r, flash[i] ? '#fff' : ['#ff7f96', '#6fc9f5', '#ffd23f'][i]!, 4);
        p.face(b.x, b.y - 2, 1, flash[i] ? 'wow' : 'smile');
      });
      for (const i of [0, 1]) {
        const [a, b] = [rules.pivots[i]!, rules.tip(s, i)];
        p.line([a.x, a.y, b.x, b.y], O, 18);
        p.line([a.x, a.y, b.x, b.y], '#ff6f86', 11);
      }
      /* 發射桿 */
      const pull = s.mode === 'wait' ? s.charge * 14 : 0;
      p.box(467, 462 + pull, 16, 20, 4, '#ffa95c');
      if (s.mode !== 'over') {
        for (let i = trail.length - 2; i > 1; i -= 2) p.ball(trail[i]!, trail[i + 1]!, rules.RADIUS - i / 4, '#ffffff70', 0);
        p.ball(s.x, s.y + pull, rules.RADIUS, '#fffdf8', 2.5);
        p.ball(s.x - 2.5, s.y + pull - 1, 1.2, O, 0);
        p.ball(s.x + 2.5, s.y + pull - 1, 1.2, O, 0);
      }
      p.text('左邊', 75, 390, 22, '#fff');
      p.text('← 或 Z', 75, 420, 17, '#e4dcff');
      p.text('右邊', 565, 390, 22, '#fff');
      p.text('→ 或 /', 565, 420, 17, '#e4dcff');
      fx.draw();
    },
    down(at: Point) {
      pointer = true;
      down(at.x < 320 ? 0 : 1);
    },
    up() {
      pointer = false;
      up();
    },
    key: (code) => ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyZ', 'Slash', 'KeyA', 'KeyD', 'Space'].includes(code),
  };
};
export default create;
