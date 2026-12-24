import { directionOf, effects, inside, pen, swiper, type Button, type Direction } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors = ['', '#fffdf8', '#ffd6e2', '#ffb3c8', '#ffe27a', '#ffc27a', '#b9efc4', '#7ddc9a', '#a5dcf7', '#6fc9f5', '#d5bdf8', '#b78cf0', '#ff8f7a', '#ffd23f'];
const [C, X, Y] = [104, 24, 34];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let t = 1;
  let grown = new Set<number>();
  let over = 0;
  let undos = 3;
  const undo: Button = { id: 'undo', label: '', x: 468, y: 400, w: 150, h: 50 };
  const mid = (i: number) => [X + (i % rules.N) * C + C / 2, Y + Math.floor(i / rules.N) * C + C / 2] as const;
  const hud = () => kit.hud(s.score, `最大的湯圓 ${2 ** s.best}`);
  const roll = (way: Direction) => {
    if (over) return;
    const best = s.best;
    const merged = rules.roll(s, way, Math.random);
    if (!merged) return;
    t = 0;
    grown = new Set(merged.map((b) => b.id));
    kit.sound(s.best > best && s.best > 4 ? 'great' : merged.length ? 'good' : 'tap');
    if (s.best > best && s.best > 4) fx.say(240, 200, `做出 ${2 ** s.best} 了！`);
    hud();
  };
  const back = () => {
    const ok = undos > 0 && !over && rules.back(s);
    if (ok) undos--;
    t = 1;
    grown.clear();
    kit.sound(ok ? 'tap' : 'bad');
    hud();
  };
  const swipe = swiper(roll, undefined, 40);
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      undos = 3;
      t = 1;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      t = Math.min(1, t + dt * 8);
      if (rules.isOver(s) && (over += dt) > 1.1) kit.end(s.score, '碗裝滿了', `最大的湯圓是 ${2 ** s.best}。${s.best > 9 ? '一顆就能餵飽全家。' : '小小的也很好吃。'}`);
    },
    draw() {
      p.bg('#ffd9b8');
      p.box(X - 12, Y - 12, C * rules.N + 24, C * rules.N + 24, 36, '#ff7a68', 5);
      p.box(X - 2, Y - 2, C * rules.N + 4, C * rules.N + 4, 28, '#ffe9d0', 3);
      for (let i = 0; i < rules.N ** 2; i++) p.ball(...mid(i), 40, '#ffdcbc', 0);
      for (const b of s.balls) {
        const [[x1, y1], [x2, y2]] = [mid(b.from), mid(b.at)];
        const [x, y] = [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
        const bump = b.fresh ? t : grown.has(b.id) ? 1 + Math.sin(t * Math.PI) * 0.16 : 1;
        const r = (31 + Math.min(15, b.size * 1.4)) * bump;
        p.ball(x, y, r, colors[Math.min(13, b.size)]!, 3.5);
        p.ball(x - r * 0.4, y - r * 0.45, r * 0.16, '#ffffffc0', 0);
        if (bump > 0.6) {
          const n = 2 ** b.size;
          p.text(n, x, y - 5, n > 999 ? 23 : n > 99 ? 27 : 32);
          p.face(x, y + 15, 0.62, 'flat');
        }
      }
      p.text('湯圓越大', 543, 60, 20);
      for (let i = 1; i < 11; i++) {
        const [x, y] = [500 + ((i - 1) % 2) * 86, 104 + Math.floor((i - 1) / 2) * 56];
        p.ball(x, y, 24, i <= s.best ? colors[i]! : '#f7cda8');
        p.text(i <= s.best ? 2 ** i : '？', x, y + 1, i > 9 ? 15 : 18);
      }
      p.button({ ...undo, label: `退一步 ${undos}` }, false, !undos || !s.undo.length);
      fx.draw();
    },
    down(at) {
      inside(undo, at, 3) ? back() : swipe.down(at);
    },
    move: swipe.move,
    up: swipe.up,
    key(code) {
      const d = directionOf(code);
      if (d) roll(d);
      else if (code === 'KeyZ') back();
      else return false;
      return true;
    },
  };
};
export default create;
