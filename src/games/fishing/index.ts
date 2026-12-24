import { plop } from '../../art/characters';
import { fish } from '../../art/props';
import { O } from '../../art/draw';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await kit.sprite(plop(), 90, 1);
  const art = await Promise.all(rules.fishes.map((f) => kit.sprite(fish(0, 0, 1, f.color), 30, f.size * 1.3)));
  let s = rules.create();
  let hold = false;
  let clock = 0;
  let show = { fish: -1, t: 0 };
  const hint = { idle: '按住甩竿', cast: '放開！越遠魚越大', wait: '等浮標沉下去…', bite: '快點！拉！', reel: '按住收線，紅了就放' };
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒，釣到 ${s.caught.length} 條`);
  const down = () => {
    const r = rules.press(s, Math.random);
    if (r === 'hook') {
      kit.sound('good');
      fx.say(400, 200, '上鉤了！');
    } else if (r === 'early') {
      kit.sound('bad');
      fx.say(400, 240, '太早了');
    }
  };
  const up = () => rules.release(s, Math.random) && kit.sound('jump');
  let wasKey = false;
  return {
    start() {
      s = rules.create();
      hold = wasKey = false;
      show = { fish: -1, t: 0 };
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      show.t = Math.max(0, show.t - dt);
      const key = kit.held.has('Space');
      if (wasKey && !key) up();
      wasKey = key;
      const e = rules.step(s, dt, hold || key, Math.random);
      if (e === 'bite') kit.sound('jump');
      if (e === 'lost') fx.say(400, 240, '跑掉了');
      if (e === 'snap') fx.say(400, 240, '線斷了');
      if (e === 'lost' || e === 'snap') kit.sound('bad');
      if (e === 'catch') {
        const f = rules.fishes[s.fish]!;
        kit.sound(f.points > 30 ? 'great' : 'good');
        fx.say(320, 130, `${f.name} +${f.points}`);
        show = { fish: s.fish, t: 1.4 };
      }
      hud();
      if (!s.time && s.mode !== 'reel') kit.end(s.score, '收竿了', s.caught.length ? `釣到 ${s.caught.length} 條，拿到 ${s.score} 分。噗通說晚餐有了。` : '一條都沒釣到。噗通說本來就是來發呆的。');
    },
    draw() {
      p.bg('#ffe0c4');
      p.ball(510, 130, 46, '#ffb98a', 0);
      p.poly([0, 220, 120, 140, 230, 200, 360, 130, 520, 210, 640, 160, 640, 260, 0, 260], '#d8b6d9', 0);
      p.box(-10, 230, 660, 260, 0, '#7bc8e8', 4);
      for (let i = 0; i < 12; i++) {
        const [x, y] = [((i * 97 + clock * 14) % 740) - 50, 260 + ((i * 53) % 190)];
        p.line([x, y, x + 20, y - 4, x + 40, y], '#ffffff80', 4);
      }
      p.box(-20, 330, 180, 26, 6, '#c98f60', 4);
      for (const x of [30, 120]) p.box(x, 352, 16, 140, 4, '#b57a42');
      hero(74, 256, 0.92);
      const swing = s.mode === 'cast' ? -s.charge * 0.8 : 0;
      const tip = { x: 116 + Math.cos(-0.9 + swing) * 110, y: 290 + Math.sin(-0.9 + swing) * 110 };
      p.line([112, 296, tip.x, tip.y], O, 8);
      p.line([112, 296, tip.x, tip.y], '#e0a468', 4);
      const active = s.mode === 'wait' || s.mode === 'bite' || s.mode === 'reel';
      if (active) {
        const far = s.mode === 'reel' ? Math.min(1, Math.max(0, s.line)) : 0.25 + s.far * 0.75;
        const x = 190 + far * 390;
        const y = 330 + (s.mode === 'bite' ? 12 + Math.sin(clock * 40) * 4 : Math.sin(clock * 3) * 4);
        p.line([tip.x, tip.y, x, y - 8], '#ffffffc0', 2);
        if (s.mode === 'reel') {
          p.oval(x, y + 10, 34 + Math.sin(clock * 20) * 6, 9, '#ffffff70', 0);
          kit.ctx.globalAlpha = 0.45;
          art[s.fish]!(x + 14, y + 24, rules.fishes[s.fish]!.size, Math.sin(clock * 12) * 0.2);
          kit.ctx.globalAlpha = 1;
        } else {
          p.ball(x, y, 9, '#fff');
          p.arc(x, y, 6, Math.PI, 0, '#ff5d73', 7);
        }
        if (s.mode === 'bite') p.label('！', x, y - 40, 44, '#ff5d73');
      }
      if (s.mode === 'cast' || s.mode === 'reel') {
        const v = s.mode === 'cast' ? s.charge : s.tension;
        p.box(190, 420, 380, 30, 15, '#fff', 4);
        if (s.mode === 'reel') p.box(190 + 380 * 0.78, 424, 380 * 0.22 - 4, 22, 10, '#ffc2cc', 0);
        if (v > 0.04) p.box(194, 424, 372 * Math.min(1, v), 22, 11, s.mode === 'reel' && v > 0.75 ? '#ff5d73' : '#7ddc9a', 0);
      }
      p.label(hint[s.mode], 380, 396, 22);
      if (show.t && show.fish >= 0) art[show.fish]!(320, 190 - (1.4 - show.t) * 20, rules.fishes[show.fish]!.size * 1.3);
      fx.draw();
    },
    down() {
      hold = true;
      down();
    },
    up() {
      hold = false;
      up();
    },
    key(code) {
      if (code !== 'Space') return false;
      down();
      return true;
    },
  };
};
export default create;
