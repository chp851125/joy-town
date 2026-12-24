import { mochi, plopHead } from '../../art/characters';
import { O } from '../../art/draw';
import { clamp, effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

/** 桌面座標轉成畫面座標，越遠越小 */
const spot = (x: number, z: number) => {
  const near = 1 / (1 + z * 1.05);
  return { x: 320 + x * 250 * near, y: 150 + 270 * ((near - 0.488) / 0.512), s: near };
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [me, foe] = await Promise.all([kit.sprite(mochi(false), 48, 1.2), kit.sprite(plopHead(), 48, 1)]);
  let s = rules.create();
  let goal = 0;
  let over = 0;
  const hud = () => kit.hud(rules.finalScore(s), `你 ${s.score[0]}：${s.score[1]} 噗通，先拿 ${rules.WIN} 分`);
  const racket = (x: number, y: number, size: number, color: string, swing: number, side: number) =>
    p.at(x, y, () => {
      p.box(-6, 20, 12, 30, 5, '#e0a468');
      p.oval(0, 0, 27, 29, color, 4);
    }, size * (1 + swing * 0.25), side * (0.25 - swing * 0.7));
  return {
    start() {
      s = rules.create();
      goal = over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (rules.isOver(s)) {
        const won = s.score[0] >= rules.WIN;
        if ((over += dt) > 1) kit.end(rules.finalScore(s), won ? '你贏了' : '噗通贏了', `${s.score[0]} 比 ${s.score[1]}，總共打回去 ${s.total} 球。${won ? '麻糬的表情一如往常。' : '噗通說是毛巾幫了大忙。'}`);
        return;
      }
      if (kit.held.has('ArrowLeft')) goal = clamp(goal - dt * 2.4, -1, 1);
      if (kit.held.has('ArrowRight')) goal = clamp(goal + dt * 2.4, -1, 1);
      s.me += clamp(goal - s.me, -dt * 5, dt * 5);
      for (const e of rules.step(s, dt, Math.random)) {
        kit.sound(e === 'point' ? 'great' : e === 'lost' ? 'bad' : e === 'smash' ? 'jump' : 'tap');
        if (e === 'smash') fx.say(320, 260, '殺球！');
        if (e === 'point') fx.say(320, 120, '得分');
      }
      hud();
    },
    draw() {
      p.bg('#ffd9a0');
      p.box(-10, 60, 660, 96, 0, '#f7c27f', 0);
      const f = spot(s.foe, 1.06);
      foe(f.x + 34, f.y - 42, 0.95);
      racket(f.x, f.y - 20, 0.6, '#5aa9f0', s.swing[1], 1);
      const corner = [spot(-1.05, 1), spot(1.05, 1), spot(1.05, 0), spot(-1.05, 0)];
      p.poly(corner.flatMap((c) => [c.x, c.y]), '#4fb99f', 4);
      p.line([spot(0, 0).x, spot(0, 0).y, spot(0, 1).x, spot(0, 1).y], '#ffffffa0', 3);
      const [a, b] = [spot(-1.12, 0.5), spot(1.12, 0.5)];
      const ball = () => {
        const q = spot(s.x, clamp(s.z, 0, 1));
        p.oval(q.x, q.y, 9 * q.s + 2, 4 * q.s + 1, '#2f8a74', 0);
        p.ball(q.x, q.y - Math.max(0, s.h) * 190 * q.s - 6, 12 * q.s + 2, '#fff');
      };
      const net = () => {
        p.box(a.x, a.y - 34, b.x - a.x, 34, 3, '#ffffffb0', 3);
        p.line([a.x, a.y - 34, b.x, b.y - 34], '#fff', 5);
      };
      if (s.z > 0.5) {
        ball();
        net();
      } else {
        net();
        ball();
      }
      const m = spot(s.me, 0);
      me(m.x + 66, 446, 1.15);
      racket(m.x, 420, 1.1, '#ff6f61', s.swing[0], -1);
      if (s.wait > 0 && !rules.isOver(s)) p.label(s.server === 1 ? '你發球' : '噗通發球', 320, 40, 26);
      p.text('用球拍邊緣打，球會更斜更快', 320, 470, 15, O);
      fx.draw();
    },
    down: (at) => void (goal = clamp((at.x - 320) / 250, -1, 1)),
    move: (at) => void (goal = clamp((at.x - 320) / 250, -1, 1)),
    key: (code) => code === 'ArrowLeft' || code === 'ArrowRight',
  };
};
export default create;
