import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors = ['#ff7f96', '#ffd23f', '#6fc9f5'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let stroke: number[] | undefined;
  let clock = 0;
  const hud = () => kit.hud(s.score, `${'♥'.repeat(Math.max(0, s.hearts))}　進了 ${s.caught} 顆`);
  const finish = () => {
    if (stroke && rules.lengthOf(stroke) > 12) {
      s.strokes.push(stroke);
      if (s.strokes.length > 4) s.strokes.shift();
    }
    stroke = undefined;
  };
  return {
    start() {
      s = rules.create();
      stroke = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      for (const e of rules.step(s, dt, Math.random)) {
        if (e.type === 'good') fx.say(e.x, e.y - 20, `+${20 * Math.min(5, s.streak)}`);
        if (e.type === 'wrong') fx.say(e.x, e.y - 20, '顏色不對');
        kit.sound(e.type === 'good' ? 'good' : e.type === 'wrong' ? 'bad' : 'tap');
      }
      hud();
      if (s.hearts <= 0) kit.end(s.score, '太多球走錯家門', `送 ${s.caught} 顆球回家。其他的在別人家過夜。`);
    },
    draw() {
      p.bg('#fff3d6');
      for (let i = 1; i < 16; i++) p.line([i * 40, 14, i * 40, 466], '#f3e3bb', 1.5);
      for (let i = 1; i < 12; i++) p.line([14, i * 40, 626, i * 40], '#f3e3bb', 1.5);
      p.box(7, 7, 626, 466, 16, '', 14);
      for (const w of rules.walls) p.box(w.x, w.y, w.w, w.h, 6, '#c9a0f5');
      for (const h of rules.holes) {
        p.ball(h.x, h.y, rules.HOLE + 4, colors[h.color]!);
        p.ball(h.x, h.y, rules.HOLE - 5, '#6b5570', 0);
      }
      for (const line of [...s.strokes, ...(stroke ? [stroke] : [])]) p.line(line, '#5b3a48', 8);
      for (const b of s.balls) {
        const grow = Math.min(1, b.age * 2);
        p.ball(b.x, b.y, rules.R * grow, colors[b.color]!);
        p.face(b.x, b.y - 1, 0.5 * grow, 'flat');
        if (b.age < 1) p.arc(b.x, b.y, rules.R + 7, -Math.PI / 2, -Math.PI / 2 + b.age * Math.PI * 2, '#fff', 4);
      }
      if (!s.strokes.length && !stroke && s.caught === 0) p.label('畫一條線，把球彈進同色的洞', 320, 340 + Math.sin(clock * 3) * 4, 22);
      fx.draw();
    },
    down: (at) => void (stroke = [at.x, at.y]),
    move(at) {
      if (!stroke || Math.hypot(at.x - stroke.at(-2)!, at.y - stroke.at(-1)!) < 7) return;
      stroke.push(at.x, at.y);
      if (rules.lengthOf(stroke) > rules.INK) finish();
    },
    up: finish,
  };
};
export default create;
