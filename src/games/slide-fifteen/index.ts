import { cellAt } from '../../game-kit/grid';
import { directionOf, effects, menu, pen, steps } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors = ['#ffb3c8', '#ffe27a', '#b9efc4', '#a5dcf7', '#d5bdf8'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const choose = menu(p, '選大小', rules.levels.map((x) => x.name));
  let level = -1;
  let s: rules.State | undefined;
  let shown: { x: number; y: number }[] = [];
  let done = 0;
  const frame = () => ({ C: 436 / s!.n, X: 102, Y: 22 });
  const right = () => (s ? s.cells.filter((x, i) => x && x === i + 1).length : 0);
  const hud = () => kit.hud(right() * 5, s ? `走了 ${s.moves} 步，${Math.floor(s.time)} 秒` : '先選大小');
  const place = (i: number) => ({ x: i % s!.n, y: Math.floor(i / s!.n) });
  const begin = (i: number) => {
    if (i < 0) return;
    level = i;
    s = rules.create(Math.random, rules.levels[i]!.n);
    shown = [];
    s.cells.forEach((n, k) => (shown[n] = place(k)));
    kit.sound('tap');
    hud();
  };
  const slide = (i: number) => {
    if (!s || done) return;
    kit.sound(rules.slide(s, i) ? 'tap' : 'bad');
    hud();
  };
  return {
    start() {
      s = undefined;
      done = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (!s) return;
      s.cells.forEach((n, i) => {
        const to = place(i);
        const now = shown[n]!;
        now.x += (to.x - now.x) * Math.min(1, dt * 18);
        now.y += (to.y - now.y) * Math.min(1, dt * 18);
      });
      if (rules.isDone(s)) {
        if (!done) kit.sound('great');
        const { score, par } = rules.levels[level]!;
        if ((done += dt) > 1.3) kit.end(right() * 5 + score + Math.max(0, par * 2 - s.moves), '排好了', `用了 ${s.moves} 步、${Math.floor(s.time)} 秒。終於可以不用再推來推去。`);
        return;
      }
      s.time += dt;
      hud();
    },
    phone: () => (!s ? choose.view : undefined),
    draw() {
      p.bg('#b9e4d6');
      if (!s) return choose.draw();
      const { C, X, Y } = frame();
      p.box(X - 12, Y - 12, 460, 460, 22, '#e0a468', 5);
      p.box(X - 2, Y - 2, 440, 440, 14, '#a8703f', 0);
      s.cells.forEach((n, i) => {
        if (!n) return;
        const { x, y } = shown[n]!;
        const [px, py] = [X + x * C, Y + y * C];
        p.box(px + 3, py + 3, C - 6, C - 6, 14, colors[Math.floor((n - 1) / s!.n) % 5]!, 3.5);
        p.text(n, px + C / 2, py + C * 0.42, C * 0.4);
        p.face(px + C / 2, py + C * 0.72, C / 110, n === i + 1 ? 'smile' : 'flat');
      });
      fx.draw();
    },
    down(at) {
      if (!s) return begin(choose.pick(at));
      const { C, X, Y } = frame();
      const i = cellAt(at, X, Y, C, s.n, s.n);
      if (i >= 0) slide(i);
    },
    key(code) {
      if (!s) {
        begin(choose.key(code));
        return true;
      }
      const d = directionOf(code);
      if (!d) return false;
      /* 方向鍵是把磚塊往那個方向推 */
      const hole = s.cells.indexOf(0);
      const [x, y] = [(hole % s.n) - steps[d][0], Math.floor(hole / s.n) - steps[d][1]];
      if (x >= 0 && y >= 0 && x < s.n && y < s.n) slide(y * s.n + x);
      return true;
    },
  };
};
export default create;
