import { O } from '../../art/draw';
import { effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { W, H, X, Y } = rules;
const views: ((p: Pen, t: number) => void)[] = [
  (p, t) => {
    p.box(0, 0, W, H, 0, '#ffe1c4', 0);
    p.ball(360, 170, 52, '#ffb35c', 0);
    p.box(0, 190, W, H - 190, 0, '#7bd3ee', 0);
    for (let i = 0; i < 9; i++) p.line([(i * 71 + t * 14) % (W + 60) - 40, 215 + (i % 5) * 28, (i * 71 + t * 14) % (W + 60) - 8, 215 + (i % 5) * 28], '#ffffffa0', 4);
    p.poly([120, 212, 230, 212, 208, 240, 142, 240], '#ff7a68');
    p.poly([176, 206, 176, 130, 226, 206], '#fffdf8');
  },
  (p, t) => {
    p.box(0, 0, W, H, 0, '#b9c9e8', 0);
    for (let i = 0; i < 5; i++) {
      p.box(i * 112 - 10, 110 - (i % 2) * 30, 104, 200, 8, ['#ffb3c8', '#ffe27a', '#b9efc4', '#d5bdf8', '#ffc27a'][i]!);
      p.box(i * 112 + 14, 150, 28, 34, 4, '#fff6d8');
      p.box(i * 112 + 54, 150, 28, 34, 4, '#8a80b0');
    }
    p.box(0, 288, W, 80, 0, '#7f86a8', 0);
    for (let i = 0; i < 26; i++) { const y = (i * 53 + t * 260) % 380; p.line([(i * 97) % W, y, (i * 97) % W - 4, y + 14], '#ffffffb0', 2.5); }
    p.ctx.beginPath(); p.ctx.arc(260, 262, 46, Math.PI, 0); p.ctx.closePath(); p.ctx.fillStyle = '#ff6f86'; p.ctx.fill(); p.ctx.strokeStyle = O; p.ctx.lineWidth = 4; p.ctx.stroke();
    p.oval(260, 296, 30, 34, '#fffdf8');
    p.face(260, 290, 1.1, 'smile');
  },
  (p, t) => {
    p.box(0, 0, W, H, 0, '#4b4a8f', 0);
    for (let i = 0; i < 34; i++) p.ball((i * 83) % W, (i * 47) % 200, 1.5 + Math.abs(Math.sin(t * 2 + i)) * 1.5, '#fff', 0);
    p.ball(410, 76, 36, '#ffe9a8', 0);
    p.poly([-20, 370, 130, 130, 290, 370], '#6a69b8');
    p.poly([190, 370, 350, 170, 540, 370], '#7f7ecb');
    p.poly([102, 175, 130, 130, 160, 175, 131, 164], '#fff', 3);
    for (const x of [70, 250, 400]) p.box(x, 316, 26, 24, 5, '#ffe27a', 3);
  },
  (p, t) => {
    p.box(0, 0, W, H, 0, '#ffe6c7', 0);
    for (let i = 0; i < 7; i++) p.box(i * 80, 0, 40, 250, 0, '#ffdcb4', 0);
    p.box(0, 250, W, 120, 0, '#c98f5a', 4);
    [['#ffb35c', 110], ['#fffdf8', 260], ['#8a80b0', 410]].forEach(([c, cx], i) => {
      const x = cx as number;
      const y = 214 + Math.sin(t * 2 + i) * 3;
      p.poly([x - 44, y - 16, x - 40, y - 62, x - 10, y - 40], c as string, 4);
      p.poly([x + 44, y - 16, x + 40, y - 62, x + 10, y - 40], c as string, 4);
      p.oval(x, y, 52, 42, c as string, 4);
      p.face(x, y, 2, i === 1 ? 'flat' : 'smile');
      p.box(x - 20, 262, 40, 30, 8, '#fff', 4);
      p.arc(x + 22, 276, 9, -1.4, 1.4, O, 4);
      p.line([x - 6, 252 - ((t * 14 + i * 5) % 14), x - 2, 242 - ((t * 14 + i * 5) % 14)], '#fff', 4);
    });
  },
  (p, t) => {
    p.box(0, 0, W, H, 0, '#cfe6f7', 0);
    p.oval(120, 370, 240, 100, '#fff', 0);
    p.oval(430, 380, 260, 120, '#f1f8ff', 0);
    for (const x of [70, 450]) { p.box(x - 7, 236, 14, 44, 3, '#a8653a', 3); for (let i = 0; i < 3; i++) p.poly([x, 90 + i * 42, x + 34 + i * 12, 156 + i * 42, x - 34 - i * 12, 156 + i * 42], '#6fbf9a', 4); }
    p.ball(260, 290, 58, '#fff', 4);
    p.ball(260, 206, 42, '#fff', 4);
    p.face(260, 204, 2);
    p.line([222, 240, 300, 240], '#ff6f86', 13);
    p.box(228, 146, 64, 26, 5, '#5b7fc7', 4);
    for (let i = 0; i < 40; i++) p.ball((i * 83 + Math.sin(t + i) * 12) % W, (i * 47 + t * 34) % 370, 3 + (i % 3), '#fff', 0);
  },
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let clock = 0;
  let last: Point | undefined;
  let tool = { x: 320, y: 430 };
  let wait = 0;
  let foam = 0;
  const dirt = layer(W, H, (q) => {
    q.box(0, 0, W, H, 0, '#a89f8ef0', 0);
    for (let i = 0; i < 120; i++) q.ball((i * 131.7) % W, (i * 71.3) % H, 5 + (i % 9), i % 2 ? '#93897890' : '#b9b09f90', 0);
  });
  const soap = layer(W, H, () => {});
  const bubble = (at: Point) => {
    for (let i = 0; i < 7; i++) {
      foam += 2.4;
      const [x, y, r] = [at.x + Math.cos(foam) * ((foam * 7) % 34), at.y + Math.sin(foam) * ((foam * 7) % 34), 9 + ((foam * 3) % 9)];
      soap.ctx.fillStyle = '#ffffffe8';
      soap.ctx.strokeStyle = '#a8dcf2';
      soap.ctx.lineWidth = 1.5;
      soap.ctx.beginPath();
      soap.ctx.arc(x, y, r, 0, 7);
      soap.ctx.fill();
      soap.ctx.stroke();
    }
  };
  const hud = () => kit.hud(s.score + Math.floor(rules.progress(s) * 100) * Number(s.step !== 'done'), `第 ${s.view + 1}／${rules.VIEWS.length} 扇　${s.step === 'peel' ? '先把貼紙撕掉' : s.step === 'soap' ? '先抹滿泡泡' : s.step === 'wipe' ? '再刮乾淨' : rules.VIEWS[s.view]}`);
  const open = (view: number, score: number) => {
    s = rules.create(view, score);
    dirt.redo();
    soap.clear();
    last = undefined;
    hud();
  };
  const go = (at: Point) => {
    tool = { x: at.x, y: at.y };
    if (!last || s.step === 'done' || s.step === 'peel') return;
    const to = { x: at.x - X, y: at.y - Y };
    const step = s.step;
    const n = Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / 16) || 1;
    if (step === 'soap') for (let i = 1; i <= n; i++) bubble({ x: last.x + ((to.x - last.x) * i) / n, y: last.y + ((to.y - last.y) * i) / n });
    else {
      soap.erase(last, to, rules.BLADE);
      dirt.erase(last, to, rules.BLADE);
    }
    const r = rules.stroke(s, last, to);
    last = to;
    if (r === 'soaped') {
      kit.sound('good');
      fx.say(320, 200, '換刮刀！');
      last = undefined;
    }
    if (r === 'clean') {
      kit.sound('great');
      soap.clear();
      dirt.clear();
      wait = 3;
      fx.say(320, 90, rules.VIEWS[s.view]!);
    }
    hud();
  };
  return {
    start() {
      wait = 0;
      fx.clear();
      open(0, 0);
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.view + 1 >= rules.VIEWS.length) return kit.end(s.score, '窗戶都透明了', '乾淨到有一隻鳥停下來整理瀏海。');
      open(s.view + 1, s.score);
    },
    draw() {
      p.bg('#ffd6c9');
      p.box(X - 26, Y - 26, W + 52, H + 52, 18, '#e0a468', 5);
      kit.ctx.save();
      kit.ctx.beginPath();
      kit.ctx.rect(X, Y, W, H);
      kit.ctx.clip();
      p.at(X, Y, () => views[s.view]!(p, clock));
      dirt.draw(kit.ctx, X, Y);
      soap.draw(kit.ctx, X, Y);
      for (const q of s.stickers) if (!q.off) p.at(X + q.x, Y + q.y, () => {
        p.ball(0, 0, 30, '#fff', 3);
        if (q.kind === 0) p.heart(0, 2, 1.7);
        if (q.kind === 1) p.star(0, 1, 21);
        if (q.kind === 2) p.face(0, 0, 1.6);
        if (q.kind === 3) p.text('謝', 0, 1, 28, '#e0304a');
        p.poly([14, -28, 30, -12, 14, -10], '#e4dce0', 2);
      }, 1, Math.sin(q.x) * 0.3);
      kit.ctx.restore();
      p.box(X, Y, W, H, 4, '', 5);
      p.box(X - 40, Y + H + 26, W + 80, 26, 8, '#c98b4c', 5);
      if (s.step !== 'done' && s.step !== 'peel') {
        const { x, y } = tool;
        if (s.step === 'soap') {
          p.box(x - 36, y - 24, 72, 48, 14, '#ffd23f', 4);
          for (const [a, b] of [[-18, -8], [6, 8], [18, -10], [-8, 12]]) p.ball(x + a!, y + b!, 4, '#e0ac20', 0);
        } else {
          p.box(x - 7, y, 14, 74, 6, '#ff8fab', 4);
          p.box(x - 42, y - 10, 84, 18, 6, '#5b4a66', 4);
        }
      }
      fx.draw();
    },
    down(at) {
      if (s.step === 'peel') {
        const q = rules.peel(s, { x: at.x - X, y: at.y - Y });
        if (!q) return;
        kit.sound('pop');
        fx.pop(X + q.x, Y + q.y, '#fff', 8);
        return hud();
      }
      last = { x: at.x - X, y: at.y - Y };
      go(at);
      kit.sound('tap');
    },
    move: go,
    up: () => void (last = undefined),
  };
};
export default create;
