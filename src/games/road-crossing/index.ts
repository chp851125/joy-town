import { curlyHead, mochiFlat } from '../../art/characters';
import { O } from '../../art/draw';
import { directionOf, effects, pen, swiper, type Direction } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const { C } = rules;
const paint = ['#ff7f96', '#ffd23f', '#6fc9f5', '#c9a0f5'];
const texts = { car: ['被撞到了', '司機下車道歉，捲捲說毛很厚沒事。'], water: ['掉進水裡了', '濕掉的羊毛，重量是原本的三倍。'], late: ['被掃街車掃走了', '掃街車說這是它掃過最蓬的東西。'], '': ['', ''] };
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [hero, flat] = await Promise.all([kit.sprite(curlyHead(), 48, 0.7), kit.sprite(mochiFlat(), 52, 0.6)]);
  let s = rules.create(Math.random);
  let jump = { x: 0, row: 0, t: 1 };
  let over = 0;
  const yOf = (row: number) => 440 - (row - s.camera) * C;
  const hud = () => kit.hud(rules.score(s), `走了 ${s.best} 步，草莓 ${s.picked} 顆`);
  const hop = (d: Direction) => {
    const from = { x: s.x, row: s.row, t: 0 };
    if (!rules.hop(s, d)) return;
    jump = from;
    kit.sound('tap');
    hud();
  };
  const swipe = swiper(hop, () => hop('up'));
  return {
    start() {
      s = rules.create(Math.random);
      jump.t = 1;
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      jump.t = Math.min(1, jump.t + dt * 9);
      if (s.over) {
        if ((over += dt) > 1) kit.end(rules.score(s), texts[s.over][0]!, `走了 ${s.best} 步。${texts[s.over][1]}`);
        return;
      }
      for (const e of rules.step(s, dt, Math.random)) {
        kit.sound(e === 'coin' ? 'good' : 'bad');
        if (e === 'coin') fx.say(s.x, yOf(s.row) - 30, '+10');
        else if (rules.laneOf(s, s.row)?.kind === 'river') fx.pop(s.x, yOf(s.row), '#fff', 14, 170);
      }
      hud();
    },
    draw() {
      p.bg('#a5df94');
      for (const lane of [...s.lanes].reverse()) {
        const y = yOf(lane.row);
        if (y < -60 || y > 540) continue;
        const top = y - C / 2;
        p.box(-5, top, 650, C + 1, 0, lane.kind === 'road' ? '#8a8098' : lane.kind === 'river' ? '#7bd3ee' : lane.row % 2 ? '#a5df94' : '#b3e6a3', 0);
        if (lane.kind === 'road') for (let x = 10; x < 640; x += 60) p.box(x, top + C - 3, 28, 4, 2, '#ffffff70', 0);
        for (const m of lane.list) {
          const x = rules.leftOf(m);
          if (lane.kind === 'river') {
            p.box(x, top + 6, m.w, C - 12, 12, '#e0a468');
            for (let q = 18; q < m.w - 8; q += 26) p.line([x + q, top + 13, x + q, top + C - 13], '#b57a42', 3);
            continue;
          }
          const front = lane.speed > 0;
          for (const q of [14, m.w - 14]) p.ball(x + q, top + C - 7, 7, '#5b4a66', 2.5);
          p.box(x, top + 12, m.w, 26, 9, paint[m.kind]!);
          p.box(m.w > 80 ? (front ? x + m.w - 36 : x + 6) : x + 14, top + 3, m.w > 80 ? 30 : m.w - 28, 18, 7, '#dff3ff');
          if (m.w > 80) p.box(front ? x + 3 : x + 40, top + 2, m.w - 43, 30, 5, '#fff6e6');
          p.ball(front ? x + m.w - 5 : x + 5, top + 27, 4, '#fff1a8', 2);
        }
        for (const t of lane.trees) {
          const x = rules.LEFT + t * C + C / 2;
          p.box(x - 4, y + 4, 8, 14, 2, '#b57a42', 2.5);
          p.ball(x, y - 6, 18, '#6fbf83');
          p.ball(x - 5, y - 11, 4, '#a4e0b0', 0);
        }
        for (const q of s.coins) if (q.row === lane.row) {
          const x = rules.LEFT + q.x * C + C / 2;
          p.poly([x - 9, y - 7, x + 9, y - 7, x, y + 11], '#ff5d6c', 2.5);
          p.oval(x, y - 8, 8, 4, '#7ddc9a', 2);
        }
        if (lane.row === s.row) {
          const t = jump.t;
          const x = jump.t < 1 ? jump.x + (s.x - jump.x) * t : s.x;
          const at = yOf(jump.t < 1 ? jump.row + (s.row - jump.row) * t : s.row);
          if (s.over === 'car') flat(x, at, 0.5);
          else if (s.over !== 'water') {
            p.oval(x, at + 18, 17, 5, '#00000020', 0);
            hero(x, at - 6 - Math.sin(t * Math.PI) * 16, 0.6);
          }
        }
      }
      const sweep = yOf(s.camera - 2.1);
      if (sweep < 500) for (let x = 0; x < 640; x += 32) p.ball(x + 16, sweep + 16, 20, '#ffe27a');
      if (!s.best) p.label('點一下往前走，滑動可以轉方向', 320, 90, 22, O);
      fx.draw();
    },
    down: swipe.down,
    move: swipe.move,
    up: swipe.up,
    key(code) {
      const d = code === 'Space' ? 'up' : directionOf(code);
      if (d) hop(d);
      return Boolean(d);
    },
  };
};
export default create;
