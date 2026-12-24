import { kongkong } from '../../art/characters';
import { doll } from '../../game-kit/doll';
import { effects, inside, pen, type Button, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const H = 22;
const colors: Record<rules.Layer, string> = { bottom: '#f0b060', top: '#f0b060', patty: '#8a4f3a', cheese: '#ffd23f', lettuce: '#8fd07a', tomato: '#ff7a68', egg: '#fff6df', onion: '#e3c9f2' };
const slice = (p: Pen, { x, w, kind }: rules.Piece, y: number) => {
  const left = x - w / 2;
  if (kind === 'lettuce') for (let i = 0; i < Math.max(1, Math.round(w / 22)); i++) p.ball(left + ((i + 0.5) * w) / Math.max(1, Math.round(w / 22)), y + H - 7, Math.min(12, w / 2), colors.lettuce, 2.5);
  p.box(left, y, w, H - 1, kind === 'cheese' ? 4 : 9, colors[kind]);
  if (kind === 'cheese' && w > 40) p.poly([x - 16, y + H - 2, x + 16, y + H - 2, x, y + H + 9], colors.cheese, 2);
  if (kind === 'egg') p.oval(x, y + 6, Math.min(22, w / 3), 6, '#ffb02e', 2);
  if (kind === 'patty') for (let i = 1; i < w / 34; i++) p.ball(left + i * 34, y + 10, 2, '#6d3a29', 0);
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await doll(kit, kongkong());
  let s = rules.create(Math.random);
  let camera = 0;
  /* 剛拉過繩子 */
  let tug = 0;
  let fall: { piece: rules.Piece; y: number; vy: number } | undefined;
  const done: Button = { id: 'done', label: '蓋上麵包', x: 494, y: 418, w: 134, h: 46 };
  const hud = () => kit.hud(s.score, `${s.stack.length - 1} 層，完成 ${s.finished} 個`);
  const top = (n: number) => 430 - n * H + camera;
  const drop = () => {
    if (s.over) return;
    tug = 1;
    const piece = { ...s.swing };
    const count = s.stack.length;
    const r = rules.drop(s, Math.random);
    kit.sound(r === 'perfect' ? 'good' : r === 'good' ? 'tap' : 'bad');
    if (r === 'perfect') fx.say(320, top(count) - 30, s.streak > 1 ? `完美 ×${s.streak}` : '完美');
    if (r === 'miss') fall = { piece, y: top(count) - 40, vy: 0 };
    else {
      const placed = s.stack.at(-1)!;
      const cut = piece.w - placed.w;
      if (cut > 1) fall = { piece: { ...piece, w: cut, x: piece.x > placed.x ? placed.x + placed.w / 2 + cut / 2 : placed.x - placed.w / 2 - cut / 2 }, y: top(count), vy: 0 };
    }
    hud();
  };
  const finish = () => {
    const bonus = rules.finish(s, Math.random);
    if (bonus) fx.say(320, 220, `上菜！+${bonus}`);
    kit.sound(bonus ? 'great' : 'bad');
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      camera = 0;
      fall = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      tug = Math.max(0, tug - dt * 4);
      const goal = Math.max(0, (s.stack.length - 9) * H);
      camera += (goal - camera) * Math.min(1, dt * 5);
      if (fall) {
        fall.vy += 900 * dt;
        fall.y += fall.vy * dt;
        if (fall.y > 560) {
          fall = undefined;
          if (s.over) return kit.end(s.score, '料掉到地上了', `完成 ${s.finished} 個漢堡。地上那片，空空說好。沒有人問牠。`);
        }
      }
      if (!s.over) rules.move(s, dt);
    },
    draw() {
      p.bg('#ffc7a8');
      for (let i = 0; i < 8; i++) p.box(i * 80, 0, 40, 480, 0, '#ffd2b8', 0);
      p.box(-10, 452 + camera, 660, 60, 0, '#e08a68', 4);
      /* 拉一下繩子，料就放下來 */
      const hand = 338 + camera + tug * 22;
      if (!s.over) p.line([112, 0, 112, hand + 12], '#8a5f6e', 4);
      hero(76, 456 + camera, 0.95, s.over ? { a: [-15, -26, 14], b: [15, -26, 14], front: true, dizzy: true } : {
        b: [38, (338 + tug * 22 - 456) / 0.95 + 62],
        a: s.streak > 1 ? [-32, -40] : [-26, 26, 12],
        hold: () => {
          p.box(-22, -52, 44, 14, 5, '#fff', 3);
          p.ball(-10, -58, 11, '#fff', 3);
          p.ball(10, -58, 11, '#fff', 3);
          p.ball(0, -62, 12, '#fff', 3);
          p.box(-17, -56, 34, 8, 2, '#fff', 0);
        },
      });
      p.oval(320, 454 + camera, 140, 10, '#fff');
      s.stack.forEach((piece, i) => slice(p, piece, top(i)));
      if (!s.over) {
        const y = top(s.stack.length) - 40;
        p.line([s.swing.x, 0, s.swing.x, y], '#5b3a4840', 3);
        slice(p, s.swing, y);
      }
      if (fall) slice(p, fall.piece, fall.y);
      p.button(done, true, !rules.canFinish(s));
      fx.draw();
    },
    down: (at) => (inside(done, at, 4) ? finish() : drop()),
    key(code) {
      if (code === 'Space' || code === 'ArrowDown') drop();
      else if (code === 'Enter') finish();
      else return false;
      return true;
    },
  };
};
export default create;
