import { effects, inside, menu, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [RIGHT, BOTTOM] = [452, 462];
const tools: Button[] = [{ id: '1', label: '塗滿', x: 484, y: 190, w: 132, h: 50 }, { id: '2', label: '打叉', x: 484, y: 250, w: 132, h: 50 }, { id: 'hint', label: '提示', x: 484, y: 330, w: 132, h: 44 }];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const choose = menu(p, '選一張圖', rules.sizes.map((x) => x.name));
  let s: rules.State | undefined;
  let before = '';
  let tool = 1;
  let brush = -1;
  let hover = -1;
  let done = 0;
  const size = () => (s!.n > 8 ? 32 : s!.n > 5 ? 40 : 58);
  const left = () => RIGHT - s!.n * size();
  const top = () => BOTTOM - s!.n * size();
  const hud = () => (s ? kit.hud(rules.score(s), `${Math.floor(s.time)} 秒　用了 ${s.hints} 次提示`) : kit.hud(0, '選一張圖'));
  const cellAt = (at: { x: number; y: number }) => {
    const [x, y] = [Math.floor((at.x - left()) / size()), Math.floor((at.y - top()) / size())];
    return x < 0 || y < 0 || x >= s!.n || y >= s!.n ? -1 : y * s!.n + x;
  };
  const check = () => {
    if (!s || done || !rules.isDone(s)) return;
    done = 2.4;
    kit.sound('great');
    fx.say(RIGHT - (s.n * size()) / 2, 60, `是${s.name}！`);
  };
  const paint = (i: number) => {
    if (!s || i < 0 || brush < 0 || s.cells[i] === brush) return;
    /* 拖曳時不會蓋掉另一種記號 */
    if (brush && s.cells[i]) return;
    s.cells[i] = brush;
    kit.sound('tap');
    check();
  };
  const begin = (i: number) => {
    if (i < 0) return;
    s = rules.create(i, Math.random, before);
    before = s.name;
    kit.sound('good');
    hud();
  };
  const press = (at: { x: number; y: number }, kind: number) => {
    if (!s || done) return;
    const i = cellAt(at);
    if (i < 0) return;
    brush = s.cells[i] ? 0 : kind;
    paint(i);
  };
  return {
    start() {
      s = undefined;
      done = 0;
      brush = hover = -1;
      tool = 1;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (!s) return;
      if (!done) s.time += dt;
      else if ((done -= dt) <= 0) return kit.end(rules.score(s), `塗出了${s.name}`, `花了 ${Math.floor(s.time)} 秒，用了 ${s.hints} 次提示。${s.hints ? '有問有答，也是一種解法。' : '每一格都是自己推出來的。'}`);
      hud();
    },
    phone: () => (!s ? choose.view : undefined),
    draw() {
      p.bg('#cfe8f5');
      if (!s) return choose.draw();
      const [c, x0, y0, n] = [size(), left(), top(), s.n];
      const text = Math.min(20, c * 0.5);
      for (let i = 0; i < n; i++) {
        const hot = hover >= 0 && !done;
        p.box(x0 - 200 + (c > 40 ? 60 : 0), y0 + i * c + 1, 196 - (c > 40 ? 60 : 0), c - 2, 7, hot && Math.floor(hover / n) === i ? '#ffe9a0' : '#ffffff80', 0);
        p.box(x0 + i * c + 1, 8, c - 2, y0 - 12, 7, hot && hover % n === i ? '#ffe9a0' : '#ffffff80', 0);
        const [okRow, okCol] = [rules.lineDone(s, i, false), rules.lineDone(s, i, true)];
        s.rows[i]!.toReversed().forEach((v, k) => p.text(v, x0 - 16 - k * text * 1.15, y0 + (i + 0.5) * c, text, okRow ? '#b3a3ad' : undefined));
        s.cols[i]!.toReversed().forEach((v, k) => p.text(v, x0 + (i + 0.5) * c, y0 - 16 - k * text * 1.1, text, okCol ? '#b3a3ad' : undefined));
      }
      p.box(x0 - 3, y0 - 3, n * c + 6, n * c + 6, 8, '#fff', 5);
      s.cells.forEach((v, i) => {
        const [x, y] = [x0 + (i % n) * c, y0 + Math.floor(i / n) * c];
        p.box(x + 1, y + 1, c - 2, c - 2, 4, v === 1 ? (done ? '#ff7f96' : '#5b4a78') : i === hover && !done ? '#fff1b8' : '#f3f0f5', 0);
        if (v === 2 && !done) { p.line([x + c * 0.3, y + c * 0.3, x + c * 0.7, y + c * 0.7], '#c9b3bf', 3); p.line([x + c * 0.7, y + c * 0.3, x + c * 0.3, y + c * 0.7], '#c9b3bf', 3); }
      });
      for (let i = 5; i < n; i += 5) { p.line([x0 + i * c, y0, x0 + i * c, y0 + n * c], '#8a7f9e', 2.5); p.line([x0, y0 + i * c, x0 + n * c, y0 + i * c], '#8a7f9e', 2.5); }
      tools.forEach((b) => p.button(b, b.id === String(tool)));
      p.text('數字是連續', 550, 60, 18);
      p.text('要塗滿的格數', 550, 86, 18);
      p.text('中間至少空一格', 550, 124, 16, '#8a6f7e');
      p.text('右鍵也能打叉', 550, 404, 16, '#8a6f7e');
      fx.draw();
    },
    down(at) {
      if (!s) return begin(choose.pick(at));
      const b = tools.find((x) => inside(x, at, 3));
      if (!b || done) return press(at, tool);
      if (b.id !== 'hint') tool = Number(b.id);
      else if (rules.hint(s, Math.random) >= 0) check();
      kit.sound('tap');
    },
    alt: (at) => press(at, 2),
    move(at) {
      if (!s) return;
      hover = cellAt(at);
      paint(hover);
    },
    up: () => void (brush = -1),
    key(code) {
      if (!s) return begin(choose.key(code)), true;
      if (code === 'KeyX' || code === 'Space') return (tool = 3 - tool), true;
      return false;
    },
  };
};
export default create;
