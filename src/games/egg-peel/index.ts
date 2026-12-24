import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import type { Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { EGG } = rules;
interface Shell { q: rules.Piece; x: number; y: number; vx: number; vy: number; a: number; age: number }
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const { ctx } = kit;
  const fx = effects(p);
  let s = rules.create();
  let shells: Shell[] = [];
  let grip: { q: rules.Piece; x: number; y: number; dx: number; dy: number } | undefined;
  let held = false;
  let wait = 0;
  let clock = 0;
  let bump = 0;
  const hud = () => kit.hud(s.score, `第 ${s.egg + 1}／${rules.EGGS} 顆　${s.step === 'crack' ? '輕輕敲裂每個地方' : s.step === 'peel' ? `還有 ${rules.left(s)} 片殼` : '剝好了！'}`);
  /* 一片殼的外形，座標以蛋的中心為原點 */
  const trace = (q: rules.Piece) => {
    ctx.beginPath();
    if (!q.ring) ctx.ellipse(0, 0, q.r1 * EGG.rx, q.r1 * EGG.ry, 0, 0, 7);
    else {
      ctx.ellipse(0, 0, Math.min(1, q.r1) * EGG.rx, Math.min(1, q.r1) * EGG.ry, 0, q.from, q.to);
      ctx.ellipse(0, 0, q.r0 * EGG.rx, q.r0 * EGG.ry, 0, q.to, q.from, true);
      ctx.closePath();
    }
  };
  const paint = (q: rules.Piece, inner = false) => {
    trace(q);
    ctx.fillStyle = inner ? '#fff6e6' : ['#a8693f', '#b57647', '#9c5f38'][(q.ring + Math.round(q.from * 3)) % 3] ?? '#a8693f';
    ctx.fill();
    ctx.lineWidth = q.crack ? 3 : 1;
    ctx.strokeStyle = q.crack ? O : '#8a5530';
    ctx.stroke();
  };
  const tear = (q: rules.Piece, to?: Point) => {
    if (!rules.peel(s, q)) return;
    const c = rules.center(q);
    shells.push({ q, x: 0, y: 0, vx: ((to?.x ?? c.x) - EGG.x) * 1.6, vy: -120 - Math.abs(Math.sin(q.from)) * 100, a: 0, age: 0 });
    kit.sound('pop');
    if (s.step === 'done') {
      wait = 2.2;
      kit.sound('great');
      fx.say(EGG.x, 60, '花紋真漂亮');
    }
    hud();
  };
  return {
    start() {
      s = rules.create();
      shells = [];
      grip = undefined;
      wait = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      bump = Math.max(0, bump - dt);
      fx.update(dt);
      for (const x of shells) {
        x.age += dt;
        x.vy += 900 * dt;
        x.x += x.vx * dt;
        x.y += x.vy * dt;
        x.a += x.vx * dt * 0.01;
      }
      shells = shells.filter((x) => x.age < 1.4);
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.egg + 1 >= rules.EGGS) return kit.end(s.score, '三顆都剝好了', '茶香還留在手上。洗手之前先聞一下。');
      s = rules.create(s.egg + 1, s.score);
      hud();
    },
    draw() {
      p.bg('#f3dcc0');
      p.box(-10, 396, 660, 100, 0, '#d9a878', 4);
      p.oval(EGG.x, 402, 168, 30, '#fff', 5);
      p.oval(EGG.x, 398, 130, 19, '#f0e6dc', 0);
      /* 電鍋 */
      p.box(516, 214, 150, 176, 26, '#e0584a', 5);
      p.box(506, 194, 170, 30, 12, '#dfe6f0', 5);
      p.box(576, 172, 40, 22, 8, '#5b5470', 4);
      p.ball(590, 310, 17, '#fff', 4);
      for (let i = 0; i < 3; i++) p.line([550 + i * 28, 160 - ((clock * 18 + i * 9) % 26), 556 + i * 28, 146 - ((clock * 18 + i * 9) % 26)], '#ffffffc0', 5);
      const shake = bump > 0 ? Math.sin(clock * 80) * 3 : 0;
      p.at(EGG.x + shake, EGG.y, () => {
        p.oval(0, 0, EGG.rx, EGG.ry, '#f2d3a2', 5);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, EGG.rx - 2, EGG.ry - 2, 0, 0, 7);
        ctx.clip();
        /* 裡面的大理石花紋：跟著裂痕走 */
        for (const q of s.pieces) {
          trace(q);
          ctx.lineWidth = 8;
          ctx.strokeStyle = '#c98f5a90';
          ctx.stroke();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#9c5f38b0';
          ctx.stroke();
        }
        ctx.restore();
        p.oval(-44, -74, 26, 15, '#ffffff70', 0, -0.6);
        if (s.step === 'done') p.face(0, 10, 3.4);
        for (const q of s.pieces) if (!q.off && q !== grip?.q) paint(q);
        if (s.step === 'crack') p.oval(-44, -74, 26, 15, '#ffffff50', 0, -0.6);
        if (grip) p.at(grip.dx, grip.dy, () => paint(grip!.q));
      });
      for (const x of shells) p.at(EGG.x + x.x, EGG.y + x.y, () => paint(x.q, x.age > 0.25), 1, x.a);
      for (let i = 0; i < s.egg + Number(s.step === 'done'); i++) {
        p.oval(60, 360 - i * 74, 28, 34, '#f2d3a2', 4);
        p.face(60, 362 - i * 74, 0.9);
      }
      p.label(s.step === 'crack' ? '到處敲一敲' : s.step === 'peel' ? '按住往外拉，把殼剝掉' : '', EGG.x, 456, 22);
      fx.draw();
    },
    down(at) {
      held = true;
      if (s.step === 'crack') {
        if (rules.crack(s, at)) {
          bump = 0.12;
          kit.sound('tap');
          fx.pop(at.x, at.y, '#a8693f', 5);
          if (rules.left(s) && (s.step as string) === 'peel') kit.sound('good');
        }
        return hud();
      }
      const q = rules.pieceAt(s, at);
      if (q && !q.off) grip = { q, x: at.x, y: at.y, dx: 0, dy: 0 };
    },
    move(at) {
      if (!held || s.step !== 'peel') return;
      if (!grip) {
        /* 按著滑過去也能一路剝 */
        const q = rules.pieceAt(s, at);
        if (q && !q.off) grip = { q, x: at.x, y: at.y, dx: 0, dy: 0 };
        return;
      }
      grip.dx = (at.x - grip.x) * 0.7;
      grip.dy = (at.y - grip.y) * 0.7;
      if (Math.hypot(at.x - grip.x, at.y - grip.y) < 24) return;
      const { q } = grip;
      grip = undefined;
      tear(q, at);
    },
    up() {
      held = false;
      const q = grip?.q;
      grip = undefined;
      if (q) tear(q);
    },
  };
};
export default create;
