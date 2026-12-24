import { effects, pen } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import type { CreateGame } from '../../game-kit/types';
import { layer } from '../../game-kit/wipe';
import * as rules from './logic';

const looks = [['#ffe1d2', '#e8b06e', '#f7cda8'], ['#d7ecff', '#a98ad6', '#bcd9f3'], ['#dff3d5', '#c98b4c', '#bfe0ae']] as const;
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
      if (hold) hold.a *= 1 - Math.min(1, dt * 10);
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
      for (const q of s.items) if (!q.done) shadows[q.kind]!.draw(kit.ctx, q.home.x - 30, q.home.y - 30);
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
      off = { x: hold.x - at.x, y: hold.y - at.y };
      kit.sound('tap');
    },
    move(at) {
      if (hold) Object.assign(hold, { x: Math.max(20, Math.min(620, at.x + off.x)), y: Math.max(20, Math.min(460, at.y + off.y)) });
    },
    up() {
      if (!hold) return;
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
