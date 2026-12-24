import { plop } from '../../art/characters';
import { O } from '../../art/draw';
import { clamp, effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const spot = (x: number, z: number) => {
  const s = 1 / (1 + z * 1.1);
  return { x: 320 + x * 300 * s, y: 130 + 330 * ((s - 0.47) / 0.53), s };
};
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await kit.sprite(plop(), 90, 0.9);
  let s = rules.create();
  let aim = 0;
  let over = 0;
  let pointer = false;
  const hud = () => kit.hud(s.score, `剩 ${s.left} 個圈，連中 ${s.streak}`);
  const ring = (x: number, y: number, size: number, color = '#ff5d73') => {
    p.oval(x, y, 34 * size, 13 * size, '', 11 * size);
    kit.ctx.beginPath();
    kit.ctx.ellipse(x, y, 34 * size, 13 * size, 0, 0, Math.PI * 2);
    kit.ctx.lineWidth = 6 * size;
    kit.ctx.strokeStyle = color;
    kit.ctx.stroke();
  };
  return {
    start() {
      s = rules.create();
      aim = over = 0;
      pointer = false;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (kit.held.has('ArrowLeft')) aim = clamp(aim - dt, -0.9, 0.9);
      if (kit.held.has('ArrowRight')) aim = clamp(aim + dt, -0.9, 0.9);
      const wasRelease = s.holding && !pointer && !kit.held.has('Space');
      if (wasRelease) rules.release(s, aim);
      const r = rules.update(s, dt);
      if (r.peg) {
        const q = spot(r.peg.x, r.peg.z);
        fx.say(q.x, q.y - 80 * q.s, `+${r.points}`);
        fx.pop(q.x, q.y - 40 * q.s, '#ffd23f');
        kit.sound(r.peg.points > 20 ? 'great' : 'good');
      } else if (r.missed) kit.sound('bad');
      hud();
      if (rules.isOver(s) && (over += dt) > 0.9) kit.end(s.score, '圈圈丟完了', `拿到 ${s.score} 分。${s.score > 200 ? '噗通建議你去套獎品。' : '草地上多了幾個漂亮的圈圈。'}`);
    },
    draw() {
      p.bg('#ffd3e2');
      p.poly([0, 480, 0, 170, 160, 128, 480, 128, 640, 170, 640, 480], '#a5df94', 0);
      for (const z of [0.32, 0.62, 0.9]) p.oval(320, spot(0, z).y, 420 * spot(0, z).s, 34 * spot(0, z).s, '#b7e8a8', 0);
      for (const peg of [...s.pegs].sort((a, b) => b.z - a.z)) {
        const q = spot(peg.x, peg.z);
        const color = peg.points === 40 ? '#ffd23f' : peg.points === 20 ? '#8fc7ff' : '#ffb3c8';
        p.oval(q.x, q.y, 26 * q.s, 9 * q.s, '#7cbd6c', 0);
        p.box(q.x - 9 * q.s, q.y - 80 * q.s, 18 * q.s, 80 * q.s, 9 * q.s, color);
        p.ball(q.x, q.y - 84 * q.s, 17 * q.s, color);
        p.text(peg.points, q.x, q.y - 83 * q.s, 17 * q.s);
        for (let i = 0; i < Math.min(5, peg.count); i++) ring(q.x, q.y - (6 + i * 9) * q.s, q.s * 0.8);
      }
      hero(80, 394, 0.8);
      const from = { x: 320 + aim * 150, y: 420 };
      if (s.ring) {
        const q = spot(s.ring.x, s.ring.z);
        const t = s.ring.t;
        const size = 1.1 + (q.s * 0.8 - 1.1) * t;
        ring(from.x + (q.x - from.x) * t, from.y + (q.y - from.y) * t - Math.sin(t * Math.PI) * 170, size);
      } else if (s.left) {
        const q = spot(aim, s.holding ? rules.distance(s.charge) : 0.3);
        kit.ctx.setLineDash([5, 9]);
        p.line([from.x, from.y - 14, q.x, q.y], '#ffffffc0', 4);
        kit.ctx.setLineDash([]);
        ring(from.x, from.y, 1.1);
      }
      p.box(560, 180, 34, 230, 17, '#fffdf8', 4);
      const h = s.charge * 218;
      if (h > 4) p.box(566, 404 - h, 22, h, Math.min(11, h / 2), '#ff7f96', 0);
      for (const peg of s.pegs) {
        const y = 404 - ((peg.z - 0.18) / 0.85) * 218;
        p.line([552, y, 602, y], O, 3);
        p.text(peg.points, 620, y, 15);
      }
      p.text('按住蓄力，放開丟出', 320, 464, 17);
      fx.draw();
    },
    down(at) {
      pointer = true;
      aim = clamp((at.x - 320) / 230, -0.9, 0.9);
      if (rules.press(s)) kit.sound('tap');
    },
    move: (at) => void (aim = clamp((at.x - 320) / 230, -0.9, 0.9)),
    up() {
      pointer = false;
      if (rules.release(s, aim)) kit.sound('jump');
    },
    key(code) {
      if (code === 'Space') rules.press(s);
      return ['Space', 'ArrowLeft', 'ArrowRight'].includes(code);
    },
  };
};
export default create;
