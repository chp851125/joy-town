import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const tints = ['', '#ffb3c1', '#ffe27a', '#a9e8bb', '#a5dcf7', '#d9bff8', '#ffc794', '#c5d5ff', '#f3c9a5', '#c9ead9'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let score = 0;
  let drag: { from: number; x: number; y: number; sx: number; sy: number; moved: boolean } | undefined;
  let picked = -1;
  let clear = 0;
  const C = () => Math.min(92, 292 / s.n);
  const place = (slot: number) => {
    const size = s.n * s.n;
    const c = C();
    const i = slot % size;
    return { x: (slot < size ? 160 : 480) - (c * s.n) / 2 + (i % s.n) * c, y: 230 - (c * s.n) / 2 + Math.floor(i / s.n) * c };
  };
  const slotAt = (at: { x: number; y: number }) => s.slots.findIndex((_, i) => at.x >= place(i).x && at.x < place(i).x + C() && at.y >= place(i).y && at.y < place(i).y + C());
  const hud = () => kit.hud(score, `第 ${s.level + 1}／${rules.levels.length} 關　${Math.floor(s.time)} 秒`);
  const tile = (id: number, x: number, y: number, hot = false) => {
    const c = C();
    const corners = [x, y, x + c, y, x + c, y + c, x, y + c];
    s.tiles[id]!.forEach((n, side) => {
      const next = (side + 1) % 4;
      p.poly([corners[side * 2]!, corners[side * 2 + 1]!, corners[next * 2]!, corners[next * 2 + 1]!, x + c / 2, y + c / 2], tints[n]!, 1.5);
      const [dx, dy] = [[0, -0.3], [0.31, 0], [0, 0.31], [-0.31, 0]][side]!;
      p.text(n, x + c / 2 + dx! * c, y + c / 2 + dy! * c, c * 0.25);
    });
    p.box(x + 1, y + 1, c - 2, c - 2, 6, '', hot ? 5 : 3);
  };
  const tryMove = (from: number, to: number) => {
    if (to < 0 || from === to) return false;
    if (!rules.move(s, from, to)) {
      kit.sound('bad');
      return false;
    }
    kit.sound(to < s.n * s.n ? 'good' : 'tap');
    if (rules.isDone(s)) {
      const points = rules.reward(s);
      score += points;
      clear = 1.5;
      kit.sound('great');
      fx.say(320, 220, `拼好了 +${points}`);
    }
    return true;
  };
  return {
    start() {
      s = rules.create(Math.random);
      score = clear = 0;
      drag = undefined;
      picked = -1;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (clear) {
        if ((clear -= dt) > 0) return;
        clear = 0;
        if (s.level + 1 >= rules.levels.length) return kit.end(score, '全部拼好了', '每一邊都跟鄰居相處融洽。');
        s = rules.create(Math.random, s.level + 1);
      }
      s.time += dt;
      hud();
    },
    draw() {
      p.bg('#ffd6c2');
      const side = C() * s.n;
      for (const x of [160, 480]) p.box(x - side / 2 - 10, 230 - side / 2 - 10, side + 20, side + 20, 14, x < 320 ? '#fff6e6' : '#f7a98c', 4);
      p.label('拼在這裡', 160, 50, 22);
      p.label('拼片', 480, 50, 22);
      s.slots.forEach((id, i) => {
        const { x, y } = place(i);
        p.box(x + 3, y + 3, C() - 6, C() - 6, 6, '#00000010', 0);
        if (id >= 0 && !(drag?.moved && drag.from === i)) tile(id, x, y, picked === i);
      });
      p.text('相鄰的兩邊數字要一樣，拖過去或點兩下都可以', 320, 440, 18, O);
      if (drag?.moved) tile(s.slots[drag.from]!, drag.x - C() / 2, drag.y - C() / 2, true);
      fx.draw();
    },
    down(at) {
      if (clear) return;
      const i = slotAt(at);
      if (i >= 0 && s.slots[i]! >= 0) drag = { from: i, x: at.x, y: at.y, sx: at.x, sy: at.y, moved: false };
      else if (picked >= 0) {
        tryMove(picked, i);
        picked = -1;
      }
    },
    move(at) {
      if (!drag) return;
      if (Math.hypot(at.x - drag.sx, at.y - drag.sy) > 8) drag.moved = true;
      Object.assign(drag, { x: at.x, y: at.y });
    },
    up(at) {
      if (!drag) return;
      const { from, moved } = drag;
      drag = undefined;
      if (moved) {
        picked = -1;
        tryMove(from, slotAt(at));
      } else {
        picked = picked === from ? -1 : from;
        kit.sound('tap');
      }
    },
  };
};
export default create;
