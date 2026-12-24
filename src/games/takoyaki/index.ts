import { O, c, ci, el, k, ln } from '../../art/draw';
import { tako } from '../../art/props';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const holeAt = (i: number) => ({ x: 170 + (i % 3) * 150, y: 274 + Math.floor(i / 3) * 76 });
const seatAt = (i: number) => 120 + i * 200;
const COUNTER = 206;
interface Note { x: number; y: number; text: string; age: number }

const pale = '#fff0bd';
const golden = '#f3c67a';

const create: CreateGame = async (kit) => {
  const { ctx } = kit;
  const S = 2.05;
  const [batter, raw, cooking, turned, done, burnt, coin] = await Promise.all([
    kit.sprite(ci(0, 0, 15, pale), 20, S),
    kit.sprite(ci(0, 0, 15, pale) + c(0, 0, 5, '#ff8fa3', k), 20, S),
    kit.sprite(ci(0, 0, 15, golden) + el(0, 0, 11, 10, pale) + c(0, 0, 5, '#ff8fa3', k), 20, S),
    kit.sprite(ci(0, 0, 15, golden) + ln('M-6-8Q0-11 6-8', '#fff8', 3), 20, S),
    kit.sprite(tako(0, 0, 1, true), 20, S),
    kit.sprite(ci(0, 0, 15, '#4d3b42') + ln('M-8-1l5 5M-3-1l-5 5M3-1l5 5M8-1l-5 5M-3 9H3', '#cbb9bf', 2), 20, S),
    kit.sprite(tako(0, 0), 20, 0.8),
  ]);
  let s = rules.create();
  let clock = 0;
  let notes: Note[] = [];

  const say = (x: number, y: number, text: string) => notes.push({ x, y, text, age: 0 });
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒　${'♥'.repeat(Math.max(0, s.lives))}${'♡'.repeat(3 - Math.max(0, s.lives))}`);
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string, stroke = true) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (!stroke) return;
    ctx.lineWidth = 5;
    ctx.strokeStyle = O;
    ctx.stroke();
  };
  const text = (value: string, x: number, y: number, size: number, outline = false) => {
    ctx.font = `700 ${size}px Huninn, "Microsoft JhengHei", sans-serif`;
    ctx.textAlign = 'center';
    if (outline) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(value, x, y);
    }
    ctx.fillStyle = O;
    ctx.fillText(value, x, y);
  };
  const press = (i: number) => {
    const { x, y } = holeAt(i);
    const result = rules.tap(s, i);
    if (result === 'serve') kit.sound('good');
    else if (result === 'wait') say(x, y - 40, '還沒熟');
    else if (result) kit.sound('tap');
  };

  const drawHole = (hole: rules.Hole, i: number) => {
    const { x, y } = holeAt(i);
    ctx.beginPath();
    ctx.arc(x, y, 35, 0, Math.PI * 2);
    ctx.fillStyle = '#554450';
    ctx.fill();
    if (hole.stage === 'empty') return;
    const ready = rules.isReady(hole);
    const art = { batter, burnt, first: hole.t < 0.6 ? raw : cooking, second: ready ? done : turned }[hole.stage];
    const hop = ready ? Math.abs(Math.sin(clock * 6)) * 4 : 0;
    art(x, y - hop, S);
    if (hole.stage !== 'first' && hole.stage !== 'second') return;
    /* 外圈：熟之前是黃色進度，熟了之後變紅色倒數，跑滿就焦 */
    const amount = ready ? (hole.t - rules.SIDE) / rules.GRACE : hole.t / rules.SIDE;
    ctx.beginPath();
    ctx.arc(x, y, 37, -Math.PI / 2, -Math.PI / 2 + amount * Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = ready ? '#ff5d73' : '#ffd23f';
    ctx.stroke();
    if (ready && hole.stage === 'first') {
      /* 翻面箭頭 */
      ctx.beginPath();
      ctx.arc(x, y - hop, 17, Math.PI * 0.9, Math.PI * 2.1);
      for (const [width, color] of [[13, O], [6, '#fff']] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 4 - hop);
      ctx.lineTo(x + 32, y + 4 - hop);
      ctx.lineTo(x + 19, y + 20 - hop);
      ctx.closePath();
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = O;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
  };
  const drawCustomer = (x: number, customer: rules.Customer) => {
    const left = Math.max(0, customer.patience / customer.maxPatience);
    const shake = left < 0.3 ? Math.sin(clock * 40) * 2 : 0;
    /* 夾在橫桿上的點單 */
    box(x - 78 + shake, 52, 156, 128, 8, '#fffdf8');
    box(x - 14 + shake, 40, 28, 24, 6, '#ffd23f');
    for (let i = 0; i < customer.order; i++) {
      ctx.globalAlpha = i < customer.got ? 1 : 0.3;
      coin(x + shake + (i - (customer.order - 1) / 2) * 27, 98, 0.8);
    }
    ctx.globalAlpha = 1;
    text(`還要 ${customer.order - customer.got} 顆`, x + shake, 144, 22);
    box(x - 62 + shake, 158, 124, 9, 4.5, '#e4dce0', false);
    if (left > 0.05) box(x - 62 + shake, 158, 124 * left, 9, 4.5, left < 0.3 ? '#ff5d73' : '#6cc46a', false);
  };

  return {
    start() {
      s = rules.create();
      notes = [];
      hud();
    },
    update(dt) {
      clock += dt;
      const before = s.customers;
      for (const event of rules.step(s, dt, Math.random)) {
        if (event.type === 'burnt') {
          const { x, y } = holeAt(event.hole);
          say(x, y - 40, '焦了');
          kit.sound('bad');
          continue;
        }
        const x = seatAt(before.indexOf(event.customer));
        say(x, 150, event.type === 'paid' ? `+${event.amount}` : '不等了！');
        kit.sound(event.type === 'paid' ? 'great' : 'bad');
      }
      notes = notes.filter((n) => (n.age += dt) < 1);
      hud();
      if (rules.isOver(s))
        kit.end(s.score, s.lives > 0 ? '收攤囉' : '客人都走光了', `招待了 ${s.served} 位客人，賺到 ${s.score} 元。`);
    },
    draw() {
      ctx.fillStyle = '#4b4a8f';
      ctx.fillRect(0, 0, 640, 480);
      box(-10, 42, 660, 10, 5, '#e0a468');
      s.customers.forEach((customer, i) => drawCustomer(seatAt(i), customer));
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.roundRect(i * 64, -10, 64, 44, [0, 0, 30, 30]);
        ctx.fillStyle = i % 2 ? '#fff' : '#ff6f61';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = O;
        ctx.stroke();
      }
      ctx.fillStyle = '#ff8a7a';
      ctx.fillRect(0, COUNTER, 640, 280);
      box(-10, COUNTER - 8, 660, 22, 8, '#e0a468');
      for (let i = 0; i < Math.min(s.stock, 6); i++) coin(40 + i * 24, COUNTER - 8, 0.75);
      box(80, 230, 480, 240, 26, '#75606c');
      s.holes.forEach(drawHole);
      for (const n of notes) text(n.text, n.x, n.y - n.age * 26, 28, true);
    },
    down(p) {
      const i = s.holes.findIndex((_, n) => Math.hypot(p.x - holeAt(n).x, p.y - holeAt(n).y) < 44);
      if (i >= 0) press(i);
    },
    key(code) {
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
      if (!digit) return false;
      press(Number(digit[1]) - 1);
      return true;
    },
  };
};
export default create;
