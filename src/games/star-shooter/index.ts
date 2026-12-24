import { O } from '../../art/draw';
import { clamp, effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors: Record<rules.Kind, string> = { puff: '#c9a0f5', dart: '#ffa95c', spin: '#7ddc9a', boss: '#8a7ad6' };
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let target = { x: 320, y: 400 };
  let clock = 0;
  let over = 0;
  const hud = () => kit.hud(s.score, `第 ${s.wave} 波　${'♥'.repeat(Math.max(0, s.hearts))}　火力 ${s.power}`);
  const place = (at: { x: number; y: number; touch: boolean }) => void (target = { x: at.x, y: at.y - (at.touch ? 60 : 0) });
  return {
    start() {
      s = rules.create(Math.random);
      target = { x: 320, y: 400 };
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (s.hearts <= 0) {
        if ((over += dt) > 0.9) kit.end(s.score, '火箭睡著了', `撐到第 ${s.wave} 波，趕走 ${s.downed} 隻瞌睡蟲。今晚就到這裡。`);
        return;
      }
      const [dx, dy] = [Number(kit.held.has('ArrowRight')) - Number(kit.held.has('ArrowLeft')), Number(kit.held.has('ArrowDown')) - Number(kit.held.has('ArrowUp'))];
      if (dx || dy) target = { x: clamp(s.x + dx * 60, 24, 616), y: clamp(s.y + dy * 60, 60, 452) };
      for (const e of rules.step(s, dt, target, Math.random)) {
        if (e.type === 'down' || e.type === 'boss') fx.pop(e.x, e.y, '#ffd23f', e.type === 'boss' ? 20 : 7, e.type === 'boss' ? 260 : 120);
        if (e.type === 'wave') fx.say(320, 200, `第 ${s.wave} 波${s.wave % 5 ? '' : '：大瞌睡蟲！'}`, '#6b5bb8');
        if (e.type === 'star') fx.say(e.x, e.y - 40, '火力提升');
        kit.sound(({ down: 'tap', hurt: 'bad', star: 'good', wave: 'good', boss: 'great' } as const)[e.type]);
      }
      hud();
    },
    draw() {
      p.bg('#4b4a8f');
      for (let i = 0; i < 40; i++) p.ball((i * 97) % 640, ((i * 71 + clock * (20 + (i % 3) * 26)) % 500) - 10, 1.5 + (i % 3), '#ffffff90', 0);
      p.ball(560, 80, 38, '#ffe9a8', 0);
      p.ball(545, 72, 34, '#4b4a8f', 0);
      for (const q of s.stars) p.star(q.x, q.y, 15);
      for (const b of s.shots) p.box(b.x - 4, b.y - 9, 8, 18, 4, '#fff1a8', 2);
      for (const e of s.enemies) {
        const r = rules.sizes[e.kind];
        p.at(e.x, e.y, () => {
          for (const d of [-1, 1]) p.oval(d * r, -r * 0.3 + Math.sin(clock * 24) * 3, r * 0.5, r * 0.32, '#ffffffb0', 2.5, d * 0.4);
          p.ball(0, 0, r, e.hit ? '#fff' : colors[e.kind], 3.5);
          for (const d of [-1, 1]) p.arc(d * r * 0.36, -r * 0.08, r * 0.16, 0, Math.PI, O, Math.max(2.5, r * 0.09));
          p.ball(0, r * 0.38, r * 0.14, O, 0);
          p.text('z', r * 0.9, -r * 0.9, r * 0.8, '#fff');
        });
        if (e.kind === 'boss') {
          p.box(170, 16, 300, 16, 8, '#fff');
          p.box(173, 19, 294 * Math.max(0.02, e.hp / e.max), 10, 5, '#ff6f86', 0);
        }
      }
      for (const b of s.bullets) p.ball(b.x, b.y, 7, '#ff8fab', 2.5);
      if (!s.safe || Math.floor(clock * 12) % 2) {
        p.oval(s.x, s.y + 30 + Math.sin(clock * 30) * 3, 8, 11, '#ffb35c', 0);
        p.poly([s.x - 13, s.y + 6, s.x - 28, s.y + 24, s.x - 11, s.y + 20], '#ff7f96');
        p.poly([s.x + 13, s.y + 6, s.x + 28, s.y + 24, s.x + 11, s.y + 20], '#ff7f96');
        p.oval(s.x, s.y - 2, 15, 27, '#fffdf8');
        p.ball(s.x, s.y - 8, 7, '#6fc9f5');
      }
      fx.draw();
    },
    down: place,
    move: place,
    key: (code) => code.startsWith('Arrow'),
  };
};
export default create;
