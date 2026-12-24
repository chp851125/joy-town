import { O } from '../../art/draw';
import { effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const things: Record<rules.Kind, (p: Pen) => void> = {
  coin: (p) => { p.ball(0, 0, 13, '#ffd23f'); p.ball(0, 0, 7, '#fff1a8', 0); },
  shell: (p) => { p.poly([0, 16, -20, -2, -14, -15, 0, -19, 14, -15, 20, -2], '#ffb3c8'); p.line([0, 13, -9, -12], O, 2); p.line([0, 13, 9, -12], O, 2); p.line([0, 13, 0, -14], O, 2); },
  pearl: (p) => { p.ball(0, 0, 11, '#fff'); p.ball(-3, -3, 3, '#cfeaff', 0); },
  chest: (p) => { p.box(-32, -20, 64, 42, 8, '#c98f60'); p.line([-32, -3, 32, -3]); p.box(-7, -8, 14, 14, 4, '#ffd23f'); },
  stone: (p) => { p.oval(0, 0, 28, 24, '#a79bb0'); p.face(0, -3, 0.9, 'flat'); },
  duck: (p) => { p.oval(0, 4, 18, 12, '#ffdb58'); p.ball(7, -8, 9, '#ffdb58'); p.poly([15, -9, 24, -6, 15, -3], '#ff9a4a', 2); p.ball(9, -10, 1.8, O, 0); },
  bag: (p) => { p.ball(0, 3, 18, '#c9a0f5'); p.poly([-8, -13, 8, -13, 12, -22, -12, -22], '#c9a0f5'); p.text('？', 0, 5, 20, '#fff'); },
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let wait = 0;
  let clock = 0;
  const hud = () => kit.hud(s.money, `第 ${s.level} 關　目標 ${s.goal}　剩 ${Math.ceil(s.time)} 秒`);
  const fire = () => rules.fire(s) && kit.sound('jump');
  return {
    start() {
      s = rules.create(Math.random);
      wait = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      for (const e of rules.step(s, dt)) {
        if (e.type === 'grab') kit.sound(e.kind === 'stone' ? 'bad' : 'tap');
        else {
          kit.sound(e.points >= 200 ? 'great' : 'good');
          fx.say(320, 130, `+${e.points}`);
        }
      }
      hud();
      if (s.phase === 'play') return;
      if (!wait) kit.sound(s.phase === 'clear' ? 'great' : 'bad');
      if ((wait += dt) < 1.5) return;
      wait = 0;
      if (s.phase === 'over') kit.end(s.money, '沒撈到目標', `到第 ${s.level} 關，總共撈了 ${s.money} 元。剩下的留給明天的水位。`);
      else s = rules.create(Math.random, s.level + 1, s.money);
    },
    draw() {
      p.bg('#fff0dc');
      for (let x = 0; x < 640; x += 64) p.box(x, 0, 32, 110, 0, '#ffe5c4', 0);
      p.box(-10, 110, 660, 400, 0, '#7bd3ee', 4);
      p.box(-10, 300, 660, 200, 0, '#66c3e2', 0);
      for (let i = 0; i < 12; i++) {
        const y = 470 - ((clock * 26 + i * 57) % 350);
        p.ball((i * 83) % 640, y, 4 + (i % 3) * 2, '#ffffff60', 0);
      }
      p.poly([0, 480, 0, 462, 110, 452, 260, 464, 420, 454, 640, 466, 640, 480], '#f3d79a', 3);
      p.box(214, 88, 212, 18, 8, '#e0a468');
      p.box(282, 34, 76, 56, 14, '#ff8f7a', 4);
      p.box(294, 46, 52, 20, 7, '#dff3ff');
      for (const x of [292, 348]) p.ball(x, 88, 9, '#8a6f86');
      for (const t of s.things) p.at(t.x, t.y, () => {
        if (t.kind === 'duck' && t.vx < 0) kit.ctx.scale(-1, 1);
        things[t.kind](p);
      });
      const { x, y } = rules.tip(s);
      p.line([rules.ORIGIN.x, rules.ORIGIN.y, x, y], O, 4);
      p.at(x, y, () => {
        if (s.held) p.at(0, rules.kinds[s.held.kind].r + 4, () => things[s.held!.kind](p));
        const open = s.held ? 0.25 : 0.6;
        for (const side of [-1, 1]) p.line([0, 0, side * 14 * open * 1.6, 8, side * 10 * open, 20], '#ff6f61', 6);
        p.ball(0, 0, 6, '#ff6f61');
      }, 1, -s.angle);
      if (s.phase !== 'play') p.label(s.phase === 'clear' ? '達成目標！' : '時間到', 320, 240, 44);
      fx.draw();
    },
    down: () => void fire(),
    key(code) {
      if (code !== 'Space' && code !== 'ArrowDown') return false;
      fire();
      return true;
    },
  };
};
export default create;
