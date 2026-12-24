import { O } from '../../art/draw';
import { effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { W, H, X, Y, steps } = rules;
const flower = (p: Pen, x: number, y: number, r: number, color: string) => {
  for (let i = 0; i < 6; i++) p.ball(x + Math.cos(i * 1.047) * r * 0.62, y + Math.sin(i * 1.047) * r * 0.62, r * 0.42, color, 2.5);
  p.ball(x, y, r * 0.36, '#ffd23f', 2.5);
};
const carpets: ((p: Pen) => void)[] = [
  (p) => {
    p.box(0, 0, W, H, 18, '#ff9fb8', 0);
    p.box(20, 20, W - 40, H - 40, 14, '#fff3dc', 4);
    p.oval(W / 2, H / 2, 150, 96, '#a9dcf5', 4);
    flower(p, W / 2, H / 2, 74, '#ff7f96');
    for (const [x, y] of [[66, 66], [W - 66, 66], [66, H - 66], [W - 66, H - 66]] as const) flower(p, x, y, 38, '#c9a0f5');
    for (let i = 0; i < 6; i++) p.oval(140 + i * 44, i % 2 ? 44 : H - 44, 14, 7, '#7ddc9a', 2, 0.5);
  },
  (p) => {
    p.box(0, 0, W, H, 18, '#8fd8c8', 0);
    for (let i = 0; i < 12; i++) p.ball(26 + (i % 6) * 90, i < 6 ? 24 : H - 24, 10, '#fff', 0);
    p.poly([150, 130, 140, 40, 214, 86], '#ffb35c', 5);
    p.poly([350, 130, 360, 40, 286, 86], '#ffb35c', 5);
    p.oval(W / 2, 178, 134, 108, '#ffb35c', 5);
    p.oval(W / 2, 216, 58, 38, '#fff', 0);
    for (const d of [-1, 1]) { p.ball(W / 2 + d * 50, 168, 13, O, 0); p.ball(W / 2 + d * 46, 163, 4, '#fff', 0); p.line([W / 2 + d * 70, 206, W / 2 + d * 120, 198], O, 4); p.line([W / 2 + d * 70, 220, W / 2 + d * 120, 226], O, 4); }
    p.oval(W / 2, 200, 12, 8, '#ff7f96', 3);
    p.arc(W / 2 - 12, 212, 12, 0.2, 2.8, O, 4);
    p.arc(W / 2 + 12, 212, 12, 0.2, 2.8, O, 4);
  },
  (p) => {
    p.box(0, 0, W, H, 18, '#5b7fc7', 0);
    const colors = ['#ff7f96', '#ffd23f', '#7ddc9a', '#fffdf8', '#c9a0f5'];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) {
      const [cx, cy] = [40 + x * 60, 45 + y * 60];
      p.poly([cx, cy - 27, cx + 27, cy, cx, cy + 27, cx - 27, cy], colors[(x + y * 2) % 5]!, 3);
      p.ball(cx, cy, 7, '#5b7fc7', 0);
    }
  },
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let last: Point | undefined;
  let tool = { x: 560, y: 430 };
  let wait = 0;
  let clock = 0;
  let quiet = 0;
  let n = 0;
  const art = layer(W, H, (q) => carpets[s.carpet]!(q));
  const mud = layer(W, H, (q) => {
    q.box(0, 0, W, H, 18, '#6f5a4af4', 0);
    for (let i = 0; i < 210; i++) q.ball((i * 131.7) % W, (i * 71.3) % H, 4 + (i % 12), i % 3 ? '#5a463890' : '#8a7460a0', 0);
  });
  const wet = layer(W, H, () => {});
  const foam = layer(W, H, () => {});
  const water = layer(W, H, () => {});
  const dab = (to: typeof foam, at: Point, r: number, color: string) => {
    to.ctx.fillStyle = color;
    to.ctx.beginPath();
    to.ctx.arc(at.x, at.y, r, 0, 7);
    to.ctx.fill();
  };
  const hud = () => kit.hud(s.score, `第 ${s.carpet + 1}／${rules.carpets.length} 張　${rules.isClean(s) ? '好乾淨！' : `${steps[s.step]!.name}　${rules.percent(s)}%`}`);
  const open = (carpet: number, score: number) => {
    s = rules.create(carpet, score);
    art.redo();
    mud.redo();
    for (const x of [wet, foam, water]) x.clear();
    last = undefined;
    hud();
  };
  const go = (at: Point) => {
    tool = { x: at.x, y: at.y };
    if (!last || wait) return;
    const to = { x: at.x - X, y: at.y - Y };
    const count = Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / 12) || 1;
    const now = steps[s.step]!;
    for (let i = 1; i <= count; i++) {
      const q = { x: last.x + ((to.x - last.x) * i) / count, y: last.y + ((to.y - last.y) * i) / count };
      n += 2.4;
      if (s.step === 0) dab(wet, q, now.r, '#3b2a2030');
      if (s.step === 1) for (let k = 0; k < 4; k++) dab(foam, { x: q.x + Math.cos(n + k * 1.7) * ((n * 7 + k * 13) % 36), y: q.y + Math.sin(n + k * 1.7) * ((n * 5 + k * 11) % 36) }, 5 + ((n * 3 + k) % 9), k % 3 ? '#f3e9dfe8' : '#d3bfaee0');
    }
    if (s.step === 2) {
      for (const x of [foam, mud, wet]) x.erase(last, to, now.r);
      dab(water, to, now.r, '#8fd6f020');
    }
    if (s.step === 3) water.erase(last, to, now.r);
    if (quiet <= 0) {
      quiet = 0.24;
      kit.sound(s.step === 0 || s.step === 2 ? 'splash' : 'tap');
    }
    const done = rules.stroke(s, last, to);
    last = to;
    if (done) {
      last = undefined;
      if (s.step === 3) {
        for (const x of [foam, mud, wet]) x.clear();
        for (let i = 0; i < 90; i++) dab(water, { x: (i * 97) % W, y: (i * 53) % H }, 20 + (i % 16), '#8fd6f048');
      }
      if (rules.isClean(s)) {
        water.clear();
        wait = 2.4;
        kit.sound('great');
        fx.say(320, 60, '跟新的一樣');
      } else {
        kit.sound('good');
        fx.say(320, 220, `換${steps[s.step]!.name}`);
      }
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
      quiet -= dt;
      fx.update(dt);
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.carpet + 1 >= rules.carpets.length) return kit.end(s.score, '三張都洗好了', '曬乾之後，第一個踩上去的一定是貓。');
      open(s.carpet + 1, s.score);
    },
    draw() {
      p.bg('#c9cdd6');
      for (let i = 0; i < 56; i++) p.box((i % 8) * 82 - 8, Math.floor(i / 8) * 72 - 6, 76, 66, 6, '#d5d9e1', 0);
      for (let i = 0; i < 21; i++) for (const x of [X - 14, X + W]) p.line([x, Y + 8 + i * 15.7, x + 14, Y + 8 + i * 15.7], '#fff6e6', 6);
      p.box(X - 3, Y - 3, W + 6, H + 6, 20, '#fff', 5);
      kit.ctx.save();
      kit.ctx.beginPath();
      kit.ctx.roundRect(X, Y, W, H, 18);
      kit.ctx.clip();
      for (const x of [art, mud, wet, foam, water]) x.draw(kit.ctx, X, Y);
      if (wait) for (let i = 0; i < 6; i++) p.star(X + 60 + i * 80, Y + 60 + ((i * 97) % 220), 10 + Math.sin(clock * 7 + i) * 5, '#fff', 0);
      kit.ctx.restore();
      /* 洗之前的樣子放旁邊比一比 */
      if (wait) {
        p.box(478, 300, 146, 108, 12, '#fff', 4);
        p.at(484, 306, () => mudded(), 0.27);
        p.text('洗之前', 551, 398, 13);
      }
      steps.forEach((x, i) => {
        p.box(70 + i * 128, 424, 116, 40, 14, i === s.step ? '#ffd23f' : i < s.step ? '#7ddc9a' : '#fff', i === s.step ? 5 : 3);
        p.text(x.name, 128 + i * 128, 445, 19);
      });
      p.label(rules.isClean(s) ? rules.carpets[s.carpet]! : steps[s.step]!.tip, 320, 32, 22);
      if (!wait) drawTool();
      fx.draw();
    },
    down(at) {
      if (wait) return;
      last = { x: at.x - X, y: at.y - Y };
      go(at);
    },
    move: go,
    up: () => void (last = undefined),
  };
  function mudded() {
    carpets[s.carpet]!(p);
    p.box(0, 0, W, H, 18, '#6f5a4ae8', 0);
    for (let i = 0; i < 40; i++) p.ball((i * 131.7) % W, (i * 71.3) % H, 14 + (i % 12), '#5a463890', 0);
  }
  function drawTool() {
    const { x, y } = tool;
    if (s.step === 0 || s.step === 2) {
      kit.ctx.globalAlpha = 0.65;
      for (let i = 0; i < 9; i++) p.line([x + 46, y + 46, x + Math.cos(i * 0.7) * 38, y + Math.sin(i * 0.7 + clock * 20) * 34], '#fff', 5);
      kit.ctx.globalAlpha = 1;
      p.line([x + 46, y + 46, x + 120, y + 120], O, 22);
      p.line([x + 46, y + 46, x + 120, y + 120], '#4aa8d8', 14);
    } else if (s.step === 1) {
      p.box(x - 40, y - 18, 80, 30, 10, '#ff8fab', 4);
      for (let i = 0; i < 9; i++) p.line([x - 32 + i * 8, y + 12, x - 32 + i * 8, y + 24], '#fff6e6', 5);
    } else {
      p.line([x, y, x + 40, y + 90], O, 16);
      p.line([x, y, x + 40, y + 90], '#ffd23f', 9);
      p.box(x - 48, y - 10, 96, 20, 6, '#5b4a66', 4);
    }
  }
};
export default create;
