import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import { effects, inside, pen, type Pen, type Rect } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const soups = ['#c98a4b', '#f0c26a', '#ff7a5c'];
const topping = (p: Pen, i: number) => {
  if (i === 0) { p.oval(0, 0, 13, 10, '#fff'); p.ball(0, 0, 5.5, '#ffb02e', 0); }
  if (i === 1) for (const [x, y] of [[-8, -3], [0, 4], [7, -4], [-3, -7], [9, 5]]) p.ball(x!, y!, 3.5, '#7ddc9a', 1.5);
  if (i === 2) { p.ball(0, 0, 11, '#fff'); p.arc(0, 0, 5, 0, 4.4, '#ff7f96', 3); }
  if (i === 3) p.box(-9, -13, 18, 25, 3, '#4f6b57');
  if (i === 4) for (const [x, y] of [[-7, 0], [0, -5], [7, 0], [0, 5]]) p.ball(x!, y!, 5, '#ffd23f', 2);
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [cook, ...faces] = await Promise.all([curlyHead(), ...guests].map((x) => kit.sprite(x, 56, 0.9)));
  let s = rules.create();
  let clock = 0;
  const seats = [0, 1, 2].map((i): Rect => ({ x: 14 + i * 206, y: 10, w: 200, h: 134 }));
  const pots = [0, 1, 2].map((i): Rect => ({ x: 14 + i * 112, y: 240, w: 104, h: 110 }));
  const bowl: Rect = { x: 370, y: 226, w: 178, h: 128 };
  const trash: Rect = { x: 562, y: 270, w: 66, h: 66 };
  const flavours = rules.soups.map((_, i): Rect => ({ x: 14 + i * 74, y: 388, w: 68, h: 76 }));
  const trays = rules.toppings.map((_, i): Rect => ({ x: 250 + i * 77, y: 388, w: 71, h: 76 }));
  const hud = () => kit.hud(s.score, `${'♥'.repeat(Math.max(0, s.hearts))}　剩 ${Math.ceil(s.time)} 秒，送出 ${s.served} 碗`);
  const act = (at: { x: number; y: number }) => {
    const seat = seats.findIndex((r) => inside(r, at));
    if (seat >= 0 && s.orders[seat] && s.bowl) {
      const points = rules.serve(s, seat);
      kit.sound(points < 0 ? 'bad' : 'great');
      return fx.say(at.x, 150, points < 0 ? '跟單子不一樣' : `+${points}`);
    }
    const pot = pots.findIndex((r) => inside(r, at));
    if (pot >= 0) {
      const r = rules.usePot(s, pot);
      kit.sound(r === 'start' || r === 'pour' ? 'good' : 'bad');
      if (r === 'raw') fx.say(at.x, 230, '還沒熟');
      if (r === 'burnt') fx.say(at.x, 230, '糊掉了，倒掉');
      if (r === 'busy') fx.say(at.x, 230, '碗還沒空');
      return;
    }
    const soup = flavours.findIndex((r) => inside(r, at));
    if (soup >= 0) {
      s.soup = soup;
      return kit.sound('tap');
    }
    const tray = trays.findIndex((r) => inside(r, at));
    if (tray >= 0) return kit.sound(rules.addTopping(s, tray) ? 'tap' : 'bad');
    if (inside(trash, at) && s.bowl) {
      s.bowl = undefined;
      kit.sound('tap');
    }
  };
  const small = (i: number, x: number, y: number, size: number) => p.at(x, y, () => topping(p, i), size);
  return {
    start() {
      s = rules.create();
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      for (const e of rules.step(s, dt, Math.random)) kit.sound(e === 'leave' ? 'bad' : e === 'ready' ? 'good' : 'tap');
      hud();
      if (rules.isOver(s)) kit.end(s.score, s.hearts > 0 ? '打烊了' : '客人都走光了', `送出 ${s.served} 碗泡麵。${s.served > 9 ? '捲捲的毛吸滿了湯的香味。' : '捲捲自己吃掉了剩下的。'}`);
    },
    draw() {
      p.bg('#ffe9b0');
      p.box(-10, 150, 660, 70, 0, '#ff8a7a', 4);
      for (let i = 0; i < 9; i++) p.box(i * 76 - 14, 150, 38, 70, 0, '#ff9f90', 0);
      cook(590, 196, 0.72);
      seats.forEach((r, i) => {
        const order = s.orders[i];
        if (!order) return;
        faces[order.guest]!(r.x + 46, r.y + 86, 0.88);
        p.box(r.x + 88, r.y + 6, 108, 108, 14, '#fff', 3);
        p.box(r.x + 98, r.y + 14, 88, 28, 10, soups[order.soup]!, 2.5);
        p.text(rules.soups[order.soup]!, r.x + 142, r.y + 29, 17, '#fff');
        order.toppings.forEach((t, n) => small(t, r.x + 142 + (n - (order.toppings.length - 1) / 2) * 32, r.y + 66, 0.95));
        const left = Math.max(0, order.patience / order.full);
        p.box(r.x + 98, r.y + 90, 88, 13, 6, '#eee', 2);
        if (left > 0.06) p.box(r.x + 100, r.y + 92, 84 * left, 9, 4, left > 0.35 ? '#7ddc9a' : '#ff6f86', 0);
      });
      pots.forEach((r, i) => {
        const pot = s.pots[i];
        const [x, y] = [r.x + 52, r.y + 58];
        p.box(r.x, r.y, r.w, r.h, 14, '#fff6e6');
        p.box(x - 42, y - 12, 84, 48, 14, '#ff6f61', 4);
        p.oval(x, y - 12, 42, 13, pot ? soups[pot.soup]! : '#7d5a4d', 4);
        if (!pot) return p.text('放麵', x, y + 14, 18, '#fff');
        const now = rules.stateOf(pot);
        for (let n = 0; n < 3; n++) p.arc(x - 20 + n * 20, y - 12, 7, Math.PI, 0, now === 'burnt' ? '#6b4a3a' : '#fff1b8', 4);
        for (let n = 0; n < 3; n++) p.ball(x - 18 + n * 18, y - 24 - ((clock * 26 + n * 9) % 26), 4, now === 'burnt' ? '#8a7a80' : '#ffffffd0', 0);
        p.text({ raw: '煮…', ready: '好了！', soft: '太軟', burnt: '糊了' }[now], x, y + 14, 19, '#fff');
        const t = Math.min(1, pot.t / rules.COOK.burnt);
        p.box(r.x + 10, r.y + 98, 84, 8, 4, '#eee', 1.5);
        p.box(r.x + 10 + (84 * rules.COOK.ready) / rules.COOK.burnt, r.y + 98, (84 * (rules.COOK.soft - rules.COOK.ready)) / rules.COOK.burnt, 8, 0, '#a9e8bb', 0);
        p.box(r.x + 8 + 84 * t, r.y + 95, 5, 14, 2, O, 0);
      });
      p.box(bowl.x, bowl.y, bowl.w, bowl.h, 16, '#fff6e6');
      const [bx, by] = [bowl.x + 89, bowl.y + 62];
      p.poly([bx - 64, by - 4, bx + 64, by - 4, bx + 38, by + 48, bx - 38, by + 48], '#fff', 4);
      p.oval(bx, by - 4, 64, 22, s.bowl ? soups[s.bowl.soup]! : '#f0e6e9', 4);
      if (s.bowl) {
        for (let n = 0; n < 5; n++) p.arc(bx - 34 + n * 17, by, 8, Math.PI, 0, '#fff1b8', 4);
        s.bowl.toppings.forEach((t, n) => small(t, bx - 32 + (n % 3) * 32, by - 8 + Math.floor(n / 3) * 12, 1));
        p.text('點客人送出去', bx, by + 28, 15);
      } else p.text('碗', bx, by + 26, 20, '#cbb9c0');
      p.box(trash.x, trash.y, trash.w, trash.h, 12, '#d9cfd3', 3, );
      p.text('倒掉', trash.x + 33, trash.y + 34, 18);
      p.text('湯頭', 120, 374, 17);
      p.text('加料', 440, 374, 17);
      flavours.forEach((r, i) => {
        p.box(r.x, r.y, r.w, r.h, 12, s.soup === i ? '#ffe27a' : '#fff', s.soup === i ? 4 : 3);
        p.ball(r.x + 34, r.y + 30, 18, soups[i]!);
        p.text(rules.soups[i]!, r.x + 34, r.y + 62, 16);
      });
      trays.forEach((r, i) => {
        p.box(r.x, r.y, r.w, r.h, 12, s.bowl?.toppings.includes(i) ? '#e7dde0' : '#fff');
        small(i, r.x + 35, r.y + 30, 1.2);
        p.text(rules.toppings[i]!, r.x + 35, r.y + 62, 15);
      });
      fx.draw();
    },
    down: act,
    key(code) {
      const n = Number(/^(?:Digit|Numpad)([1-8])$/.exec(code)?.[1] ?? 0);
      const target = [...pots, ...trays][n - 1];
      if (target) act({ x: target.x + 30, y: target.y + 30 });
      return Boolean(target);
    },
  };
};
export default create;
