import { O } from '../../art/draw';
import { cellAt } from '../../game-kit/grid';
import { effects, inside, menu, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [50, 16, 14];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const choose = menu(p, '選難度', rules.levels.map((x) => x.name));
  let level = -1;
  let s: rules.State | undefined;
  let at = 40;
  let noting = false;
  let done = 0;
  const pad = Array.from({ length: 9 }, (_, i): Button => ({ id: String(i + 1), label: String(i + 1), x: 484 + (i % 3) * 49, y: 60 + Math.floor(i / 3) * 56, w: 44, h: 50 }));
  const tools: Button[] = [['clear', '擦掉'], ['note', '筆記'], ['hint', '提示']].map(([id, label], i) => ({ id: id!, label: label!, x: 484, y: 240 + i * 54, w: 142, h: 46 }));
  const filled = () => (s ? s.cells.filter((x, i) => x && x === s!.answer[i] && !s!.given[i]).length : 0);
  const hud = () => kit.hud(filled() * 5, s ? `失誤 ${s.mistakes}／${rules.MISTAKES}，${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}` : '先選難度');
  const put = (n: number) => {
    if (!s || done) return;
    if (noting && n) {
      rules.note(s, at, n);
      return kit.sound('tap');
    }
    const r = rules.put(s, at, n);
    if (r) kit.sound(r === 'right' ? 'good' : r === 'wrong' ? 'bad' : 'tap');
    hud();
  };
  const act = (id: string) => {
    if (!s || done) return;
    if (id === 'clear') put(0);
    if (id === 'note') noting = !noting;
    if (id === 'hint') {
      const i = rules.hint(s, at);
      kit.sound(i < 0 ? 'bad' : 'good');
      if (i >= 0) at = i;
    }
  };
  const begin = (i: number) => {
    if (i < 0) return;
    level = i;
    s = rules.create(Math.random, rules.levels[i]!.holes);
    kit.sound('tap');
    hud();
  };
  return {
    start() {
      s = undefined;
      at = 40;
      noting = false;
      done = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (!s) return;
      const won = rules.isDone(s);
      if (won || s.mistakes >= rules.MISTAKES) {
        if (!done) kit.sound(won ? 'great' : 'bad');
        done += dt;
        const bonus = won ? Math.max(100, rules.levels[level]!.score - Math.floor(s.time / 3) - s.mistakes * 20) : 0;
        if (done > 1.2) kit.end(filled() * 5 + bonus, won ? '填完了' : '錯太多次了', won ? `花了 ${Math.floor(s.time / 60)} 分 ${Math.floor(s.time % 60)} 秒，每個數字都坐在對的位子。` : '數字們決定今天先不排隊。');
        return;
      }
      s.time += dt;
      hud();
    },
    phone: () => (!s ? choose.view : undefined),
    draw() {
      p.bg('#c5d5ff');
      if (!s) return choose.draw();
      p.box(X - 5, Y - 5, C * 9 + 10, C * 9 + 10, 10, '#fffdf8', 5);
      const near = rules.units(at);
      const same = s.cells[at];
      s.cells.forEach((n, i) => {
        const [x, y] = [X + (i % 9) * C, Y + Math.floor(i / 9) * C];
        const fill = i === at ? '#ffe27a' : n && n === same ? '#ffeeb0' : near.has(i) ? '#eef3ff' : '';
        if (fill) p.box(x, y, C, C, 0, fill, 0);
        if (n) p.text(n, x + C / 2, y + C / 2 + 1, 29, s!.given[i] ? O : n === s!.answer[i] ? '#4a7de0' : '#ff4d68');
        else for (const q of s!.notes[i]!) p.text(q, x + 10 + ((q - 1) % 3) * 15, y + 11 + Math.floor((q - 1) / 3) * 14, 13, '#8a6f86');
      });
      for (let i = 1; i < 9; i++) {
        p.line([X + i * C, Y, X + i * C, Y + C * 9], i % 3 ? '#d9cfd3' : O, i % 3 ? 1.5 : 4);
        p.line([X, Y + i * C, X + C * 9, Y + i * C], i % 3 ? '#d9cfd3' : O, i % 3 ? 1.5 : 4);
      }
      p.text('填數字', 555, 36, 20);
      for (const b of pad) p.button(b, false, s.cells.filter((x, i) => x === Number(b.id) && x === s!.answer[i]).length === 9);
      for (const b of tools) p.button(b.id === 'hint' ? { ...b, label: `提示 ${s.hints}` } : b, b.id === 'note' && noting, b.id === 'hint' && !s.hints);
      p.text('也可以用鍵盤', 555, 420, 15);
      fx.draw();
    },
    down(q) {
      if (!s) return begin(choose.pick(q));
      const i = cellAt(q, X, Y, C, 9, 9);
      if (i >= 0) {
        at = i;
        return kit.sound('tap');
      }
      const b = pad.find((x) => inside(x, q, 2));
      if (b) return put(Number(b.id));
      const tool = tools.find((x) => inside(x, q, 2));
      if (tool) act(tool.id);
    },
    key(code) {
      if (!s) {
        begin(choose.key(code));
        return true;
      }
      const n = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[code];
      if (n) put(Number(n));
      else if (move) at = (at + move + 81) % 81;
      else if (code === 'Backspace' || code === 'Delete') put(0);
      else if (code === 'KeyN') act('note');
      else return false;
      return true;
    },
  };
};
export default create;
