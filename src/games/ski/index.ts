import { mochi, mochiFlat } from '../../art/characters';
import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const ME = 150;
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [body, flat] = await Promise.all([kit.sprite(mochi(false), 48, 0.8), kit.sprite(mochiFlat(), 52, 0.8)]);
  let s = rules.create();
  let target = 320;
  let tracks: number[] = [];
  let over = 0;
  const hud = () => kit.hud(rules.score(s), `${'♥'.repeat(Math.max(0, s.hearts))}　滑了 ${Math.floor(s.y / 20)} 公尺`);
  return {
    start() {
      s = rules.create();
      target = 320;
      tracks = [];
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (s.hearts <= 0) {
        if ((over += dt) > 0.8) kit.end(rules.score(s), s.chase <= 0 ? '被雪球追上了' : '摔太多次了', `滑了 ${Math.floor(s.y / 20)} 公尺。${s.chase <= 0 ? '麻糬現在是雪球的一部分。' : '麻糬全身都是雪，反正也看不出來。'}`);
        return;
      }
      if (kit.held.has('ArrowLeft') || kit.held.has('KeyA')) target = s.x - 80;
      else if (kit.held.has('ArrowRight') || kit.held.has('KeyD')) target = s.x + 80;
      for (const e of rules.step(s, dt, target, Math.random)) {
        if (e === 'hit') {
          kit.sound('bad');
          fx.pop(s.x, ME, '#fff', 12);
        } else if (e === 'gate') {
          kit.sound('good');
          fx.say(s.x, ME - 40, `+${10 * Math.min(5, s.combo)}`);
        } else if (e === 'jump') {
          kit.sound('jump');
          fx.say(s.x, ME - 40, '+20');
        } else if (e === 'land') fx.pop(s.x, ME + 18, '#fff', 8);
      }
      if (s.air <= 0 && s.speed) tracks = [s.x, s.y, ...tracks].slice(0, 120);
      hud();
    },
    draw() {
      p.bg('#eef8ff');
      for (let i = 0; i < 14; i++) p.oval((i * 173) % 640, 480 - ((s.y + i * 97) % 540) + 30, 40, 6, '#dcecf8', 0);
      for (let i = 0; i < tracks.length; i += 2) {
        const y = ME + tracks[i + 1]! - s.y;
        p.ball(tracks[i]! - 7, y + 18, 2.5, '#c8dff0', 0);
        p.ball(tracks[i]! + 7, y + 18, 2.5, '#c8dff0', 0);
      }
      const hero = () => {
        const lift = s.air > 0 ? Math.sin((1 - s.air / 0.9) * Math.PI) * 46 : 0;
        p.oval(s.x, ME + 20, 20 - lift / 8, 5, '#c8dff0', 0);
        if (s.down > 0 || s.hearts <= 0) return flat(s.x, ME, 0.75);
        if (s.safe && Math.floor(s.safe * 10) % 2) return;
        const tilt = s.vx / 900;
        p.at(s.x, ME - lift, () => {
          for (const x of [-9, 9]) {
            p.line([x, 8, x, 34], O, 8);
            p.line([x, 8, x, 34], '#ff6f86', 4);
          }
          body(0, 0, 0.72);
        }, 1, -tilt);
      };
      let drawn = false;
      for (const t of s.things) {
        const y = ME + t.y - s.y;
        if (!drawn && t.y > s.y) {
          hero();
          drawn = true;
        }
        if (y > 540) continue;
        if (t.kind === 'tree') {
          p.box(t.x - 5, y - 4, 10, 14, 2, '#b57a42');
          p.poly([t.x - 24, y, t.x, y - 34, t.x + 24, y], '#6fbf83');
          p.poly([t.x - 18, y - 20, t.x, y - 52, t.x + 18, y - 20], '#8fd8a0');
        } else if (t.kind === 'rock') {
          p.oval(t.x, y - 6, 22, 15, '#b9b3cc');
          p.face(t.x, y - 10, 0.8, 'flat');
        } else if (t.kind === 'jump') p.poly([t.x - 28, y + 8, t.x - 22, y - 12, t.x + 22, y - 12, t.x + 28, y + 8], '#8fc7ff');
        else
          for (const side of [-1, 1]) {
            const x = t.x + side * rules.GATE;
            p.line([x, y, x, y - 40], O, 4);
            p.poly([x, y - 40, x + 20, y - 33, x, y - 25], t.done ? '#cfc3c8' : side < 0 ? '#ff6f86' : '#6fc9f5');
          }
      }
      if (!drawn) hero();
      const ball = ME - 60 - s.chase * 0.6;
      if (ball > -90) {
        p.ball(s.x, ball - 40, 74, '#fff', 4);
        p.face(s.x, ball - 26, 2.4, 'wow');
      } else if (s.chase < 560) p.label('後面有東西在滾…', 320, 34, 22);
      fx.draw();
    },
    down: (at) => void (target = at.x),
    move: (at) => void (target = at.x),
    key: (code) => ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code),
  };
};
export default create;
