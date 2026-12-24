import { effects, pen } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import type { CreateGame } from '../../game-kit/types';
import { layer } from '../../game-kit/wipe';
import * as rules from './logic';

const looks = [['#ffe1d2', '#e8b06e', '#f7cda8'], ['#d7ecff', '#a98ad6', '#bcd9f3'], ['#dff3d5', '#c98b4c', '#bfe0ae'], ['#ffe9c4', '#b57a42', '#f0d3a0'], ['#dcebf7', '#8fb6d9', '#c3d8ea'], ['#dcd3ee', '#7f6aa8', '#c2b4de']] as const;
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  /* 影子：把點心畫一次再整個塗成同一色 */
  const shadows = snacks.map((paint) => layer(60, 60, (q) => {
    q.at(30, 30, () => paint(q), 1.15);
    q.ctx.globalCompositeOperation = 'source-in';
    q.ctx.fillStyle = '#5b3a4855';
    q.ctx.fillRect(0, 0, 60, 60);
    q.ctx.globalCompositeOperation = 'source-over';
  }));
  let s = rules.create(Math.random);
  let hold: rules.Item | undefined;
  let off = { x: 0, y: 0 };
  let from = { x: 0, y: 0 };
  let last = { x: 0, y: 0 };
  let clear = 0;
  const hud = () => kit.hud(s.score, `${rules.rooms[s.room]!.name}　還有 ${s.items.filter((q) => !q.done).length} 樣`);
  return {
    start() {
      s = rules.create(Math.random);
      hold = undefined;
      clear = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (s.items.some((q) => !q.done)) s.look = Math.max(0, s.look - dt);
      if (hold && !rules.rooms[s.room]!.turn) hold.a *= 1 - Math.min(1, dt * 10);
      if (!clear || (clear -= dt) > 0) return;
      clear = 0;
      if (s.room + 1 >= rules.rooms.length) return kit.end(s.score, '都收好了', '乾淨得有點不習慣，等等再弄亂一點點。');
      s = rules.create(Math.random, s.room + 1, s.score);
      hud();
    },
    draw() {
      const [wall, wood, floor] = looks[s.room]!;
      p.bg(wall);
      p.box(-10, 316, 660, 200, 0, floor, 4);
      const ys = [...new Set(s.items.map((q) => q.home.y))];
      p.box(40, 18, 560, ys.at(-1)! + 28, 18, '#fffdf8', 5);
      for (const y of ys) p.box(48, y + 30, 544, 12, 5, wood, 3);
      kit.ctx.globalAlpha = rules.rooms[s.room]!.hide ? Math.min(1, s.look) : 1;
      for (const q of s.items) if (!q.done) rules.canSee(s) && shadows[q.kind]!.draw(kit.ctx, q.home.x - 30, q.home.y - 30);
      kit.ctx.globalAlpha = 1;
      if (!rules.canSee(s)) for (const q of s.items) if (!q.done) p.text('？', q.home.x, q.home.y, 26, '#d9ccd3');
      const { tip } = rules.rooms[s.room]!;
      if (tip && s.score < 420 + s.room * 200 && !s.moves) p.label(tip, 320, 300, 20);
      for (const q of [...s.items.filter((x) => x.done), ...s.items.filter((x) => !x.done && x !== hold), ...(hold ? [hold] : [])]) {
        if (!q.done) p.oval(q.x, q.y + 25, 20, 5, '#00000018', 0);
        p.at(q.x, q.y, () => snacks[q.kind]!(p), q === hold ? 1.4 : 1.15, q.a);
      }
      fx.draw();
    },
    down(at) {
      if (clear) return;
      hold = rules.itemAt(s, at.x, at.y);
      if (!hold) return;
      from = { x: at.x, y: at.y };
      last = from;
      off = { x: hold.x - at.x, y: hold.y - at.y };
      kit.sound('tap');
    },
    move(at) {
      last = { x: at.x, y: at.y };
      if (hold) Object.assign(hold, { x: Math.max(20, Math.min(620, at.x + off.x)), y: Math.max(20, Math.min(460, at.y + off.y)) });
    },
    up() {
      if (!hold) return;
      /* 沒拖動就是點一下：轉九十度 */
      if (rules.rooms[s.room]!.turn && Math.hypot(last.x - from.x, last.y - from.y) < 8) {
        rules.rotate(hold);
        kit.sound('tap');
        hold = undefined;
        return;
      }
      if (rules.drop(s, hold)) {
        kit.sound('good');
        fx.pop(hold.x, hold.y, '#ffd23f', 7);
      } else if (hold.y < 330) hold.y = 370;
      hold = undefined;
      if (rules.isClear(s)) {
        clear = 1.6;
        kit.sound('great');
        fx.say(320, 380, '好整齊！');
      }
      hud();
    },
  };
};
export default create;
