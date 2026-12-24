import { O } from '../../art/draw';
import { effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { R } = rules;
const [CX, CY] = [270, 235];
const sauces = ['#ff6f86', '#e0a030', '#7d4f35', '#8fbf5f', '#ffd23f', '#6b4230', '#b5713f'];
const plates = ['#a5dcf7', '#ffb3c8', '#b9efc4', '#ffe27a', '#d5bdf8', '#ffc27a', '#9be3d0'];
/** 洗乾淨才看得到的盤底圖案 */
const pictures: ((p: Pen) => void)[] = [
  (p) => { for (let i = 0; i < 6; i++) p.ball(Math.cos(i * 1.047) * 34, Math.sin(i * 1.047) * 34, 22, '#ff9fb8', 3); p.ball(0, 0, 18, '#ffd23f', 3); },
  (p) => { p.poly([42, 0, 84, -34, 84, 34], '#6fc9f5', 4); p.oval(-6, 0, 58, 38, '#6fc9f5', 4); p.ball(-34, -8, 5, O, 0); p.arc(-4, 0, 18, -1, 1, '#fff', 4); },
  (p) => p.star(0, 4, 66, '#ffd23f', 4),
  (p) => { p.poly([-52, -20, -48, -70, -12, -46], '#ffb35c', 4); p.poly([52, -20, 48, -70, 12, -46], '#ffb35c', 4); p.oval(0, 4, 62, 52, '#ffb35c', 4); p.face(0, 4, 2.4); },
  (p) => { p.heart(0, 4, 5, '#ff7f96'); },
  (p) => { for (const [x, y] of [[-34, 18], [34, 18], [0, -30]] as const) { p.line([x, y, 0, -74], '#5fb865', 5); p.ball(x, y + 14, 24, '#ff5d5d', 4); } },
  (p) => { p.poly([0, -70, 24, -20, -24, -20], '#ffd23f', 4); p.box(-34, -20, 68, 66, 8, '#fff', 4); p.box(-12, 10, 24, 36, 4, '#6fc9f5', 3); },
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let last: Point | undefined;
  let tool = { x: 480, y: 360 };
  let wait = 0;
  let clock = 0;
  let quiet = 0;
  let seed = 0;
  const sauce = layer(R * 2, R * 2, (q) => {
    for (const x of s.spots) {
      q.ball(x.x, x.y, x.r, sauces[s.dish % 7]!, 0);
      for (let i = 0; i < 5; i++) q.ball(x.x + Math.cos(i * 1.3) * x.r * 0.8, x.y + Math.sin(i * 1.3) * x.r * 0.8, x.r * 0.35, sauces[s.dish % 7]!, 0);
      q.ball(x.x - x.r * 0.3, x.y - x.r * 0.3, x.r * 0.18, '#ffffff80', 0);
    }
  });
  const crust = layer(R * 2, R * 2, (q) => {
    for (const x of s.crusts) {
      q.ball(x.x, x.y, x.r, '#4a342e', 2);
      for (let i = 0; i < 5; i++) q.ball(x.x + Math.cos(i * 1.3) * x.r * 0.55, x.y + Math.sin(i * 1.3) * x.r * 0.55, 3, '#7d5a48', 0);
    }
  });
  const foam = layer(R * 2, R * 2, () => {});
  const bubbles = (at: Point, n: number) => {
    for (let i = 0; i < n; i++) {
      seed += 2.4;
      const d = (seed * 11) % 30;
      const [x, y] = [at.x + Math.cos(seed) * d, at.y + Math.sin(seed) * d];
      if (Math.hypot(x - R, y - R) > R - 14) continue;
      foam.ctx.fillStyle = '#ffffffe0';
      foam.ctx.strokeStyle = '#a8dcf2';
      foam.ctx.lineWidth = 1.5;
      foam.ctx.beginPath();
      foam.ctx.arc(x, y, 6 + ((seed * 3) % 8), 0, 7);
      foam.ctx.fill();
      foam.ctx.stroke();
    }
  };
  const hud = () => kit.hud(s.score, `第 ${s.dish + 1}／${rules.DISHES} 個盤子（${rules.names[s.dish % 7]}）　${s.step === 'scrub' ? '用海綿刷' : s.step === 'scour' ? '焦塊換鋼刷' : s.step === 'rinse' ? '沖水' : '乾淨！'}`);
  const open = (dish: number, score: number) => {
    s = rules.create(Math.random, dish, score);
    sauce.redo();
    crust.redo();
    foam.clear();
    last = undefined;
    hud();
  };
  const go = (at: Point) => {
    tool = { x: at.x, y: at.y };
    if (!last) return;
    const to = { x: at.x - CX + R, y: at.y - CY + R };
    if (s.step === 'scrub') {
      sauce.erase(last, to, 27);
      bubbles(to, 4);
    } else if (s.step === 'scour') {
      crust.erase(last, to, 13);
      bubbles(to, 1);
    } else if (s.step === 'rinse') foam.erase(last, to, 46);
    if (quiet <= 0) {
      quiet = 0.25;
      kit.sound(s.step === 'rinse' ? 'splash' : 'tap');
    }
    const r = rules.stroke(s, last, to);
    last = to;
    if (r === 'scrubbed' && (s.step as string) === 'scour') {
      sauce.clear();
      fx.say(CX, 90, '還有焦塊，換鋼刷');
      kit.sound('good');
      last = undefined;
    } else if (r === 'scrubbed' || r === 'scoured') {
      sauce.clear();
      crust.clear();
      for (let a = 0; a < 60; a++) bubbles({ x: R + Math.cos(a * 2.4) * Math.sqrt(a / 60) * R * 0.88, y: R + Math.sin(a * 2.4) * Math.sqrt(a / 60) * R * 0.88 }, 3);
      fx.say(CX, 90, '換水龍頭');
      kit.sound('good');
      last = undefined;
    }
    if (r === 'clean') {
      foam.clear();
      wait = 1.4;
      fx.say(CX, 90, '啾—亮晶晶');
      kit.sound('great');
    }
    if (r) hud();
  };
  return {
    start() {
      wait = 0;
      fx.clear();
      open(0, 0);
    },
    update(dt) {
      clock += dt;
      quiet -= dt;
      fx.update(dt);
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.dish + 1 >= rules.DISHES) return kit.end(s.score, '碗盤洗完了', '七個盤子閃到可以當鏡子。下一餐又要髒了。');
      open(s.dish + 1, s.score);
    },
    draw() {
      p.bg('#bfe6fb');
      for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) p.box(x * 82 + 2, y * 82 + 2, 78, 78, 6, '#cdeefd', 0);
      p.box(60, 30, 420, 420, 46, '#dfe6f0', 6);
      p.box(78, 48, 384, 384, 36, '#c4d2e3', 3);
      const out = wait && wait < 0.4 ? (0.4 - wait) * 1200 : 0;
      p.at(CX + out, CY, () => {
        p.ball(0, 0, R, '#fffdf8', 5);
        p.arc(0, 0, R - 13, 0, 7, plates[s.dish % 7], 12);
        p.arc(0, 0, R - 42, 0, 7, '#e8e2ea', 3);
        pictures[s.dish % 7]!(p);
        if (s.step === 'done') {
          p.star(-84, 66, 13 + Math.cos(clock * 9) * 5, '#fff1a8');
          p.star(78, -78, 16 + Math.sin(clock * 9) * 5, '#fff1a8');
        }
        crust.draw(kit.ctx, -R, -R);
        sauce.draw(kit.ctx, -R, -R);
        foam.draw(kit.ctx, -R, -R);
      });
      for (let i = 0; i < s.dish + Number(s.step === 'done' && wait < 0.2); i++) {
        p.oval(560, 420 - i * 22, 56, 15, '#fffdf8', 4);
        p.oval(560, 418 - i * 22, 40, 8, plates[i % 7]!, 0);
      }
      const { x, y } = tool;
      if (s.step === 'scrub') {
        p.box(x - 32, y - 21, 64, 42, 12, '#ffd23f', 4);
        p.box(x - 32, y + 7, 64, 14, 6, '#6fbf83', 3);
      } else if (s.step === 'scour') {
        p.ball(x, y, 24, '#a9b7cb', 4);
        for (let i = 0; i < 5; i++) p.arc(x + Math.cos(i * 1.3) * 9, y + Math.sin(i * 1.3) * 9, 8, i, i + 4, '#7f8bb0', 2.5);
      } else if (s.step === 'rinse') {
        kit.ctx.globalAlpha = 0.6;
        for (let i = 0; i < 7; i++) p.line([x + (i - 3) * 9, y - 52, x + (i - 3) * 13, y + 28 + Math.sin(clock * 20 + i) * 8], '#fff', 6);
        kit.ctx.globalAlpha = 1;
        p.box(x - 34, y - 72, 68, 24, 11, '#a9b7cb', 4);
        p.box(x - 9, y - 100, 18, 32, 5, '#a9b7cb', 4);
      }
      fx.draw();
    },
    down(at) {
      last = { x: at.x - CX + R, y: at.y - CY + R };
      go(at);
    },
    move: go,
    up: () => void (last = undefined),
  };
};
export default create;
