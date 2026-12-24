import { guests } from '../../art/guests';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const { COLS, BENCH, SEATS } = rules;
const colors = ['#ffb35c', '#fff', '#c99a6b', '#8fd07a', '#ffb3c8'];
const C = 48;
const X = 320 - (COLS * C) / 2;
const again: Button = { id: 'again', label: '這關重來', x: 516, y: 424, w: 112, h: 42 };
const back: Button = { id: 'back', label: '退一步', x: 516, y: 372, w: 112, h: 42 };
interface Walk { kind: number; x: number; y: number; tx: number; ty: number; age: number }
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const art = await Promise.all(guests.map((x) => kit.sprite(x, 56, 0.8)));
  let s = rules.create(0, Math.random);
  let first = rules.copy(s);
  let past: rules.State[] = [];
  let walks: Walk[] = [];
  let score = 0;
  let backs = 0;
  let wait = 0;
  let clock = 0;
  let bus = 0;
  let nope = { at: -1, age: 0 };
  const top = () => 222 + (5 - s.rows) * 20;
  const spot = (i: number) => [X + ((i % COLS) + 0.5) * C, top() + (Math.floor(i / COLS) + 0.5) * C] as const;
  const seat = (i: number) => [320 + (i - (BENCH - 1) / 2) * 62, 178] as const;
  const hud = () => kit.hud(score, `第 ${s.level + 1}／${rules.levels.length} 關　還有 ${s.buses.length} 班車`);
  const open = (level: number) => {
    s = rules.create(level, Math.random);
    first = rules.copy(s);
    past = [];
    walks = [];
    hud();
  };
  const act = (id: string) => {
    if (wait) return;
    if (id === 'again') {
      s = rules.copy(first);
      past = [];
    } else {
      const old = past.pop();
      if (!old) return kit.sound('bad');
      s = old;
      backs++;
    }
    kit.sound('tap');
    hud();
  };
  return {
    start() {
      score = backs = wait = bus = 0;
      fx.clear();
      open(0);
    },
    update(dt) {
      clock += dt;
      nope.age += dt;
      bus = Math.max(0, bus - dt * 2.6);
      fx.update(dt);
      for (const w of walks) w.age += dt;
      walks = walks.filter((w) => w.age < 0.32);
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.level + 1 >= rules.levels.length) return kit.end(score, '末班車開走了', `大家都上車了，中間反悔 ${backs} 次。站務員終於可以坐下來。`);
      open(s.level + 1);
    },
    draw() {
      p.bg('#cfe3ee');
      p.box(-10, 22, 660, 108, 0, '#8d88a3', 4);
      for (let i = 0; i < 9; i++) p.box(i * 80 - 10, 118, 40, 5, 2, '#ffffff90', 0);
      s.buses.slice(0, 4).forEach((kind, i) => {
        const x = 330 - i * 190 - bus * 190;
        p.at(x, 72, () => {
          p.box(-84, -40, 168, 74, 16, colors[kind]!, 5);
          for (let k = 0; k < SEATS; k++) p.box(-72 + k * 42, -28, 36, 32, 8, '#e9f6fd', 3);
          p.box(56, -28, 20, 48, 5, '#e9f6fd', 3);
          p.ball(-46, 36, 14, '#4a4358', 4);
          p.ball(48, 36, 14, '#4a4358', 4);
          if (!i) for (let k = 0; k < s.seated; k++) art[kind]!(-54 + k * 42, -10, 0.44);
          else art[kind]!(-12, -12, 0.44);
        });
      });
      /* 長椅 */
      p.box(188, 186, 264, 16, 6, '#b57a42', 4);
      for (let i = 0; i < BENCH; i++) {
        const [x, y] = seat(i);
        p.box(x - 27, y - 24, 54, 50, 10, '#ffffff70', 2);
        if (s.bench[i] !== undefined && !walks.some((w) => w.tx === x && w.ty === y)) art[s.bench[i]!]!(x, y, 0.62);
      }
      p.box(X - 10, top() - 8, COLS * C + 20, s.rows * C + 18, 16, '#f7e6c8', 4);
      const free = rules.free(s);
      s.grid.forEach((kind, i) => {
        const [x, y] = spot(i);
        if (kind === -2) { p.box(x - 15, y - 2, 30, 20, 5, '#c96a5a', 3.5); p.ball(x, y - 9, 13, '#6cc46a', 3.5); return; }
        if (kind < 0) return void p.ball(x, y, 4, '#e3cfa8', 0);
        const ok = free.includes(i);
        const shake = nope.at === i && nope.age < 0.3 ? Math.sin(nope.age * 60) * 4 : 0;
        if (ok) p.ball(x, y + 3, 22, colors[kind]! + '90', 0);
        p.ctx.globalAlpha = ok ? 1 : 0.55;
        art[kind]!(x + shake, y - (ok ? Math.abs(Math.sin(clock * 4 + i)) * 3 : 0), 0.62);
        p.ctx.globalAlpha = 1;
      });
      for (const w of walks) { const t = w.age / 0.32; art[w.kind]!(w.x + (w.tx - w.x) * t, w.y + (w.ty - w.y) * t - Math.sin(t * Math.PI) * 26, 0.62); }
      p.button(back, false, !past.length);
      p.button(again);
      if (!wait && rules.isLost(s)) p.label('長椅坐滿，塞住了！退一步或重來', 320, 212, 20, '#e0304a');
      else if (!s.level && past.length < 2) p.label('點走得出來的動物，跟車子同色就能上車', 320, 452, 19);
      fx.draw();
    },
    down(at) {
      if (wait) return;
      if (inside(again, at, 3)) return act('again');
      if (inside(back, at, 3)) return act('back');
      const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - top()) / C)];
      if (x < 0 || y < 0 || x >= COLS || y >= s.rows) return;
      const i = y * COLS + x;
      const kind = s.grid[i]!;
      if (kind < 0) return;
      const old = rules.copy(s);
      const hit = rules.tap(s, i);
      if (!hit) {
        nope = { at: i, age: 0 };
        return kit.sound('bad');
      }
      past.push(old);
      const [fromX, fromY] = spot(i);
      const [tx, ty] = hit.bench ? seat(old.bench.length) : [276 + old.seated * 42, 62];
      walks.push({ kind, x: fromX, y: fromY, tx, ty, age: 0 });
      kit.sound('pop');
      if (hit.gone) {
        bus = 1;
        score += hit.gone * 10;
        kit.sound('good');
      }
      if (rules.isWon(s)) {
        score += 50;
        wait = 1.5;
        kit.sound('great');
        fx.say(320, 220, '全部上車 +50');
      } else if (rules.isLost(s)) kit.sound('over');
      hud();
    },
    key(code) {
      if (code !== 'KeyZ' && code !== 'KeyR') return false;
      act(code === 'KeyR' ? 'again' : 'back');
      return true;
    },
  };
};
export default create;
