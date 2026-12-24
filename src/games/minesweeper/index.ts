import type { Layout } from '../../game-kit/arrange';
import { O } from '../../art/draw';
import { effects, inside, menu, pen, type Button } from '../../game-kit/pen';
import type { CreateGame, Point } from '../../game-kit/types';
import * as rules from './logic';

const colors = ['', '#4a7de0', '#3ba56a', '#e8506a', '#7a55c9', '#b0632f', '#2b9aa5', O, '#8a6f86'];
/** 手機直拿：9×9 把兩邊空白裁掉 */
const small: Layout = [[108, 0, 424, 428], [182, 428, 458, 52]];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const choose = menu(p, '選難度', rules.levels.map((x) => x.name));
  let level = -1;
  let s = rules.create(9, 9, 10);
  let time = 0;
  let ending = 0;
  let flagging = false;
  let press: { at: number; age: number; used: boolean } | undefined;
  let [C, X, Y] = [40, 0, 0];
  const mode: Button = { id: 'flag', label: '', x: 484, y: 436, w: 140, h: 36 };
  const hud = () => kit.hud(rules.opened(s), level < 0 ? '先選難度' : `地雷 ${s.mines - rules.flags(s)}，${Math.floor(time)} 秒`);
  const begin = (i: number) => {
    if (i < 0) return;
    level = i;
    const { w, h, mines } = rules.levels[i]!;
    s = rules.create(w, h, mines);
    C = Math.min(Math.floor(612 / w), Math.floor(412 / h));
    [X, Y] = [(640 - C * w) / 2, 12 + (412 - C * h) / 2];
    kit.sound('tap');
    hud();
  };
  const cellAt = (at: { x: number; y: number }) => {
    const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
    return x < 0 || y < 0 || x >= s.w || y >= s.h ? -1 : y * s.w + x;
  };
  const putFlag = (i: number) => {
    kit.sound(rules.flag(s, i) ? 'jump' : 'bad');
    hud();
  };
  const dig = (i: number) => {
    const count = s.cells[i]!.open ? rules.chord(s, i, Math.random) : rules.open(s, i, Math.random);
    if (s.lost) kit.sound('bad');
    else if (count) kit.sound(count > 5 ? 'good' : 'tap');
    if (rules.isWon(s)) kit.sound('great');
    hud();
  };
  return {
    phone: () => (level < 0 ? choose.view : s.w < 12 ? small : undefined),
    start() {
      level = -1;
      s = rules.create(9, 9, 10);
      time = ending = 0;
      flagging = false;
      press = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (level < 0) return;
      const won = rules.isWon(s);
      if (won || s.lost) {
        ending += dt;
        if (won && Math.random() < 0.2) fx.pop(X + Math.random() * C * s.w, Y + Math.random() * C * s.h, '#ffd23f');
        if (ending > 1.6) kit.end(rules.opened(s) + (won ? rules.levels[level]!.bonus + Math.max(0, 300 - Math.floor(time)) : 0), won ? '全部找到了' : '踩到了', won ? `花了 ${Math.floor(time)} 秒，地雷們繼續睡。` : '它本來睡得很好。');
        return;
      }
      if (s.ready) time += dt;
      /* 長按插旗，手機也方便 */
      if (press && !press.used && (press.age += dt) > 0.4) {
        press.used = true;
        putFlag(press.at);
      }
      hud();
    },
    draw() {
      p.bg('#cdbff5');
      if (level < 0) return choose.draw();
      const over = s.lost || rules.isWon(s);
      s.cells.forEach((cell, i) => {
        const [x, y] = [X + (i % s.w) * C, Y + Math.floor(i / s.w) * C];
        p.box(x + 1.5, y + 1.5, C - 3, C - 3, C * 0.18, cell.open ? (cell.mine ? '#ff8fa3' : '#fff6e6') : press?.at === i && !press.used ? '#c5b3f7' : '#a994ea', 2);
        if (!cell.open) p.line([x + C * 0.25, y + C * 0.24, x + C * 0.6, y + C * 0.24], '#d9cdff', 2.5);
        if (cell.mine && over) {
          p.ball(x + C / 2, y + C / 2 + 1, C * 0.3, '#5b4a66', 2);
          p.ball(x + C * 0.42, y + C / 2, 2, '#fff', 0);
          p.ball(x + C * 0.58, y + C / 2, 2, '#fff', 0);
        } else if (cell.open && cell.near) p.text(cell.near, x + C / 2, y + C / 2 + 1, C * 0.6, colors[cell.near]);
        if (cell.flag && !cell.open) {
          p.line([x + C * 0.36, y + C * 0.2, x + C * 0.36, y + C * 0.8], O, 2.5);
          p.poly([x + C * 0.36, y + C * 0.2, x + C * 0.78, y + C * 0.36, x + C * 0.36, y + C * 0.52], over && !cell.mine ? '#cfc3c8' : '#ff5d73', 2);
        }
      });
      p.button({ ...mode, label: flagging ? '插旗模式' : '挖開模式' }, flagging);
      p.text('右鍵或長按可以插旗', 24, 455, 17, O, 'left');
      fx.draw();
    },
    down(at: Point) {
      if (level < 0) return begin(choose.pick(at));
      if (s.lost || rules.isWon(s)) return;
      if (inside(mode, at, 3)) {
        flagging = !flagging;
        return kit.sound('tap');
      }
      const i = cellAt(at);
      if (i >= 0) press = { at: i, age: 0, used: false };
    },
    move(at) {
      if (press && cellAt(at) !== press.at) press = undefined;
    },
    up() {
      if (press && !press.used) flagging && !s.cells[press.at]!.open ? putFlag(press.at) : dig(press.at);
      press = undefined;
    },
    alt(at) {
      const i = cellAt(at);
      if (level >= 0 && i >= 0) putFlag(i);
    },
    key(code) {
      if (level < 0) begin(choose.key(code));
      else if (code === 'KeyF' || code === 'Space') flagging = !flagging;
      else return false;
      return true;
    },
  };
};
export default create;
