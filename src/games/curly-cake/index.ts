import { curly } from '../../art/characters';
import { O } from '../../art/draw';
import { effects, inside, pen, type Button, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const bases = ['#fff0c4', '#a8705a', '#b9d99a', '#ffc2d0'];
const creams = ['#fffdf8', '#ff9fb8', '#a9b8ff', '#ffe27a'];
/** 用圖形畫出目前做到哪裡的蛋糕 */
const cake = (p: Pen, c: rules.Cake) => {
  const [plate, base, cream, pattern, top] = c;
  if (plate === 0) p.oval(0, 62, 92, 15, '#fff', 4);
  if (plate === 1) p.box(-90, 52, 180, 18, 4, '#c9efff', 4);
  if (plate === 2) {
    for (let i = 0; i < 9; i++) p.ball(-88 + i * 22, 64, 13, '#ffd6e2');
    p.box(-92, 48, 184, 16, 8, '#ffd6e2');
  }
  if (base === undefined) return;
  p.box(-68, -8, 136, 64, 10, bases[base]!, 4);
  if (cream === undefined) return;
  for (let i = 0; i < 6; i++) p.ball(-57 + i * 23, -2, 13, creams[cream]!, 3);
  p.box(-68, -24, 136, 26, 12, creams[cream]!, 4);
  p.box(-64, -12, 128, 12, 0, creams[cream]!, 0);
  if (pattern === 1) for (let i = 0; i < 5; i++) p.arc(-48 + i * 24, 34, 12, 0, Math.PI, '#fff', 5);
  if (pattern === 2) for (let i = 0; i < 6; i++) p.ball(-52 + i * 21, i % 2 ? 40 : 28, 5.5, '#ff6f86', 2);
  if (pattern === 3) for (let i = 0; i < 6; i++) p.line([-50 + i * 20, 20, -50 + i * 20, 48], '#6fc9f5', 6);
  if (top === 0) {
    p.poly([-14, -42, 14, -42, 0, -18], '#ff5d6c');
    p.oval(0, -43, 12, 5, '#7ddc9a', 2.5);
  }
  if (top === 1) for (const x of [-26, 0, 26]) {
    p.box(x - 4, -48, 8, 26, 3, '#6fc9f5');
    p.oval(x, -57, 5, 8, '#ffb02e', 2.5);
  }
  if (top === 2) p.star(0, -42, 22);
  if (top === 3) for (const x of [-20, 20]) {
    p.line([x, -36, 0, -60], '#5fb865', 4);
    p.ball(x, -33, 11, '#e8304a');
  }
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const chef = await kit.sprite(curly(), 70, 1);
  let s = rules.create(Math.random);
  const back: Button = { id: 'back', label: '退一步', x: 20, y: 420, w: 104, h: 44 };
  const look: Button = { id: 'look', label: '', x: 20, y: 366, w: 104, h: 44 };
  const cards = () => rules.parts[s.part]?.options.map((_, i, all) => ({ x: 384 - (all.length * 124) / 2 + i * 124 + 4, y: 356, w: 116, h: 112 })) ?? [];
  const hud = () => kit.hud(s.score, `第 ${s.round}／${rules.ROUNDS} 張訂單，全對 ${s.perfect} 個`);
  const choose = (i: number) => {
    if (!rules.choose(s, i)) return;
    if (s.phase !== 'check') return kit.sound('tap');
    const all = s.results.every(Boolean);
    kit.sound(all ? 'great' : 'good');
    fx.say(320, 90, all ? '一模一樣！' : `對了 ${s.results.filter(Boolean).length}／${rules.parts.length}`);
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (rules.step(s, dt, Math.random)) kit.end(s.score, '訂單做完了', `${rules.ROUNDS} 個蛋糕裡有 ${s.perfect} 個完全正確。${s.perfect > 5 ? '捲捲在圍裙上別了一朵花。' : '客人說這叫創意料理。'}`);
      else hud();
    },
    draw() {
      p.bg('#ffd9e4');
      for (let i = 0; i < 8; i++) p.box(i * 80, 0, 40, 340, 0, '#ffe3ec', 0);
      p.box(-10, 330, 660, 170, 0, '#fff6e6', 4);
      chef(76, 262, 1);
      if (s.phase === 'look') {
        p.box(180, 26, 280, 280, 20, '#fff', 4);
        p.text('記住這個蛋糕', 320, 58, 24);
        p.at(320, 190, () => cake(p, s.order), 1.2);
        p.text(`${Math.ceil(s.t)}`, 432, 60, 26, '#ff5d73');
        p.text('等一下就看不到了', 320, 410, 24);
      } else {
        const check = s.phase === 'check';
        p.at(check ? 230 : 330, 200, () => cake(p, s.mine), 1.25);
        if (check) {
          p.box(420, 80, 200, 200, 16, '#fff');
          p.text('訂單', 520, 102, 18);
          p.at(520, 190, () => cake(p, s.order), 0.85);
          s.results.forEach((ok, i) => {
            const x = 66 + i * 126;
            p.box(x - 56, 366, 112, 82, 12, ok ? '#c9f0d3' : '#ffd0d8');
            p.text(rules.parts[i]!.name, x, 386, 17);
            p.text(ok ? '對了' : `要${rules.parts[i]!.options[s.order[i]!]}`, x, 420, 19);
          });
        } else {
          p.label(`選${rules.parts[s.part]!.name}`, 384, 38, 28);
          cards().forEach((r, i) => {
            p.box(r.x, r.y, r.w, r.h, 14, '#fff');
            const demo = [[i], [0, i], [0, 0, i], [0, 0, 0, i], [0, 0, 0, 0, i]][s.part]!;
            p.at(r.x + 58, r.y + (s.part === 4 ? 58 : 44), () => cake(p, demo), 0.52);
            p.text(rules.parts[s.part]!.options[i]!, r.x + 58, r.y + 98, 17, O);
          });
          p.button(back, false, !s.part);
          p.button({ ...look, label: `偷看 ${s.peeks}` }, false, !s.peeks);
        }
      }
      fx.draw();
    },
    down(at) {
      if (inside(back, at, 2)) return void rules.back(s);
      if (inside(look, at, 2)) return kit.sound(rules.peek(s) ? 'tap' : 'bad');
      choose(cards().findIndex((r) => inside(r, at)));
    },
    key(code) {
      const n = Number(/^(?:Digit|Numpad)([1-4])$/.exec(code)?.[1] ?? 0);
      if (n) choose(n - 1);
      else if (code === 'Backspace') rules.back(s);
      else return false;
      return true;
    },
  };
};
export default create;
