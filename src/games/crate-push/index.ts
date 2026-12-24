import { mochi } from '../../art/characters';
import { O } from '../../art/draw';
import { directionOf, effects, inside, pen, swiper, type Button, type Direction } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await kit.sprite(mochi(), 52, 1.3);
  let level = 0;
  let s = rules.create(0);
  let done = new Set<number>();
  let score = 0;
  let clear = 0;
  const buttons: Button[] = [['undo', '退一步'], ['reset', '重來'], ['prev', '上一關'], ['next', '下一關']].map(([id, label], i) => ({ id: id!, label: label!, x: 512, y: 170 + i * 60, w: 114, h: 48 }));
  const size = () => Math.min(56, Math.floor(480 / s.w), Math.floor(450 / s.h));
  const origin = () => [(500 - size() * s.w) / 2, (480 - size() * s.h) / 2] as const;
  const hud = () => kit.hud(score, `第 ${level + 1}／${rules.levels.length} 關　推 ${s.pushes} 下，完成 ${done.size} 關`);
  const open = (i: number) => {
    level = (i + rules.levels.length) % rules.levels.length;
    s = rules.create(level);
    hud();
  };
  const go = (d: Direction) => {
    if (clear) return;
    const r = rules.walk(s, d);
    if (r === 'push') kit.sound('tap');
    hud();
    if (!rules.isDone(s)) return;
    clear = 1.3;
    kit.sound('great');
    if (!done.has(level)) score += 100 + level * 20;
    done.add(level);
    fx.say(250, 210, '全部歸位！');
    hud();
  };
  const act = (id: string) => {
    if (clear) return;
    kit.sound(id === 'undo' && !s.past.length ? 'bad' : 'tap');
    if (id === 'undo') rules.undo(s);
    if (id === 'reset') open(level);
    if (id === 'prev') open(level - 1);
    if (id === 'next') open(level + 1);
    hud();
  };
  /* 點主角旁邊的方向也能走 */
  const swipe = swiper(go, (at) => {
    const [ox, oy] = origin();
    const c = size();
    const dx = at.x - (ox + ((s.me % s.w) + 0.5) * c);
    const dy = at.y - (oy + (Math.floor(s.me / s.w) + 0.5) * c);
    if (Math.hypot(dx, dy) > c * 0.4) go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
  return {
    start() {
      done = new Set();
      score = clear = 0;
      fx.clear();
      open(0);
    },
    update(dt) {
      fx.update(dt);
      if (!clear || (clear -= dt) > 0) return;
      clear = 0;
      if (done.size === rules.levels.length) return kit.end(score, '倉庫整理好了', '每一箱點心都到位，麻糬決定偷吃一箱當工資。');
      let next = level + 1;
      while (done.has(next % rules.levels.length)) next++;
      open(next);
    },
    draw() {
      p.bg('#d9c6ec');
      const c = size();
      const [ox, oy] = origin();
      const spot = (i: number) => [ox + (i % s.w) * c, oy + Math.floor(i / s.w) * c] as const;
      s.walls.forEach((wall, i) => {
        const [x, y] = spot(i);
        if (!wall) return p.box(x, y, c, c, 0, (i + Math.floor(i / s.w)) % 2 ? '#fff6e6' : '#ffefd6', 0);
        p.box(x + 1, y + 1, c - 2, c - 2, 8, '#a98ad6', 3);
        p.line([x + 9, y + 9, x + c - 18, y + 9], '#c9b0ec', 4);
      });
      for (const i of s.goals) {
        const [x, y] = spot(i);
        p.box(x + 9, y + 9, c - 18, c - 18, 8, '#ffd6e2', 0);
        p.heart(x + c / 2, y + c / 2, c / 40, '#ff8fab');
      }
      for (const i of s.boxes) {
        const [x, y] = spot(i);
        const home = s.goals.includes(i);
        p.box(x + 4, y + 4, c - 8, c - 8, 7, home ? '#8fdca6' : '#e8b06e', 3.5);
        p.line([x + 9, y + c * 0.33, x + c - 9, y + c * 0.33], home ? '#5fb87c' : '#b57a42', 3);
        p.face(x + c / 2, y + c * 0.62, c / 66, home ? 'smile' : 'flat');
      }
      const [x, y] = spot(s.me);
      hero(x + c / 2, y + c / 2 + 2, c / 100);
      p.text('把箱子推到', 569, 60, 18);
      p.text('愛心上', 569, 86, 18);
      p.text(done.has(level) ? '這關完成過了' : '', 569, 128, 15, O);
      for (const b of buttons) p.button(b);
      fx.draw();
    },
    down(at) {
      const b = buttons.find((q) => inside(q, at, 3));
      b ? act(b.id) : swipe.down(at);
    },
    move: swipe.move,
    up: swipe.up,
    key(code) {
      const d = directionOf(code);
      if (d) go(d);
      else if (code === 'KeyZ' || code === 'Backspace') act('undo');
      else if (code === 'KeyR') act('reset');
      else return false;
      return true;
    },
  };
};
export default create;
