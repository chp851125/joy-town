import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const { BODY } = rules;
interface Crumb { x: number; y: number; vx: number; vy: number; a: number; r: number; color: string; rest: boolean }
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const { ctx } = kit;
  const fx = effects(p);
  let s = rules.create();
  let crumbs: Crumb[] = [];
  let held = false;
  let last = { x: 0, y: 0 };
  let wob = 0;
  let speed = 0;
  let wait = 0;
  let clock = 0;
  const hud = () => kit.hud(s.score, `${rules.toys[s.toy]!.name}　${rules.left(s) ? `脆皮剩 ${rules.left(s)} 塊` : `揉一揉 ${Math.min(s.kneads, rules.KNEADS)}／${rules.KNEADS}`}`);
  const squeeze = (at: { x: number; y: number }) => {
    if (wait) return;
    const was = rules.left(s);
    const hit = rules.squeeze(s, at);
    if (!hit) return;
    for (const c of hit.fell) crumbs.push({ x: BODY.x + c.x, y: BODY.y + c.y, vx: c.x * 1.4 + Math.sin(c.y) * 40, vy: -60 - Math.abs(Math.cos(c.x)) * 110, a: c.x, r: 11 + (Math.abs(c.x) % 8), color: rules.toys[s.toy]!.shell, rest: false });
    kit.sound(hit.fell.length ? 'pop' : 'tap');
    if (was && !rules.left(s)) {
      kit.sound('good');
      fx.say(BODY.x, 70, '脆皮都碎了，好軟！');
    }
    if (rules.isDone(s)) {
      wait = 1.3;
      kit.sound('great');
      fx.say(BODY.x, 70, '好舒服');
    }
    hud();
  };
  /* 一整顆的外形：按下去的地方凹進去，旁邊鼓起來 */
  const outline = (grow = 0) => {
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const [cx, cy] = [Math.cos(a), Math.sin(a)];
      const { x, y, depth } = s.dent;
      const d = Math.hypot(x, y) || 1;
      const toward = (cx * x + cy * y) / d;
      const edge = Math.min(1, d / BODY.r);
      const r = BODY.r + grow - Math.max(0, toward) ** 6 * 40 * depth * edge + (1 - Math.abs(toward)) * 13 * depth + Math.sin(a * 2 + 1) * wob * 9;
      const [px, py] = [cx * r, cy * r * 0.86 + wob * 5 * cy];
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  return {
    start() {
      s = rules.create();
      crumbs = [];
      wait = wob = speed = 0;
      held = false;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (!held) s.dent.depth = Math.max(0, s.dent.depth - dt * 3.2);
      speed += (-wob * 260 - speed * 7) * dt;
      wob += speed * dt;
      for (const c of crumbs) if (!c.rest) {
        c.vy += 700 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.a += c.vx * dt * 0.03;
        if (c.y > 408 + ((c.r * 13) % 40)) c.rest = true;
      }
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.toy + 1 >= rules.toys.length) return kit.end(s.score, '五個都捏完了', '桌上全是碎屑，心情卻變得很圓。');
      s = rules.create(s.toy + 1, s.score);
      crumbs = [];
      hud();
    },
    draw() {
      const toy = rules.toys[s.toy]!;
      p.bg('#e9dcf7');
      p.box(-10, 382, 660, 120, 0, '#d3bfe8', 4);
      p.oval(BODY.x, 392, 150, 22, '#00000014', 0);
      p.at(BODY.x, BODY.y, () => {
        outline();
        ctx.fillStyle = toy.soft;
        ctx.fill();
        ctx.save();
        ctx.clip();
        p.oval(-40, -60, 70, 34, '#ffffff50', 0, -0.4);
        const { x, y, depth } = s.dent;
        if (depth) { p.oval(x, y, 44 * depth + 8, 38 * depth + 6, '#00000018', 0); p.oval(x, y + 5, 34 * depth + 4, 28 * depth + 4, '#00000014', 0); }
        /* 脆皮：每一格往附近長成不規則的一片 */
        for (const c of s.cells) {
          if (c.hp <= 0) continue;
          const pts: number[] = [];
          for (let i = 0; i < 8; i++) { const a = i * 0.785 + c.x; const r = 27 + Math.sin(i * 5 + c.y) * 4; pts.push(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); }
          p.poly(pts, toy.shell, 0);
        }
        for (const c of s.cells) if (c.hp === 1) {
          for (let i = 0; i < 4; i++) { const a = i * 1.57 + c.x; p.line([c.x, c.y, c.x + Math.cos(a) * 12, c.y + Math.sin(a) * 12, c.x + Math.cos(a + 0.4) * 24, c.y + Math.sin(a + 0.4) * 24], O + 'b0', 2.5); }
        }
        ctx.restore();
        outline();
        ctx.lineWidth = 5;
        ctx.strokeStyle = O;
        ctx.stroke();
        const mood = held && s.dent.depth ? 'wow' : rules.left(s) ? 'flat' : 'smile';
        if (rules.left(s) < rules.CELLS * 0.55) p.face(s.dent.depth * s.dent.x * 0.08, 10 + s.dent.depth * s.dent.y * 0.08, 3.2, mood);
      });
      for (const c of crumbs) p.at(c.x, c.y, () => p.poly([-c.r, -c.r * 0.3, 0, -c.r * 0.8, c.r, -c.r * 0.1, c.r * 0.4, c.r * 0.7, -c.r * 0.6, c.r * 0.6], c.color, 2), 1, c.a);
      rules.toys.forEach((t, i) => {
        p.ball(42 + i * 46, 40, 17, i < s.toy || (i === s.toy && !rules.left(s)) ? t.soft : t.shell, i === s.toy ? 5 : 3);
        if (i < s.toy) p.face(42 + i * 46, 40, 0.7);
      });
      if (!s.score) p.label('用力捏下去', 320, 440, 24);
      fx.draw();
    },
    down(at) {
      held = true;
      last = { x: at.x, y: at.y };
      wob = 0.4;
      squeeze(at);
    },
    move(at) {
      if (!held || Math.hypot(at.x - last.x, at.y - last.y) < 42) return;
      last = { x: at.x, y: at.y };
      wob = 0.25;
      squeeze(at);
    },
    up() {
      held = false;
      wob = -0.5;
    },
  };
};
export default create;
