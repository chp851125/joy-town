import { mochi, mochiFlat } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: mochi(), flat: mochiFlat() },
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，拔到 ${s.got} 根，拔斷 ${s.broke} 根`,
  end: (s) => ['太陽下山了', `拔到 ${s.got} 根蘿蔔，斷了 ${s.broke} 根。${s.got > 15 ? '田裡現在都是洞。' : '蘿蔔們鬆了一口氣。'}`],
  draw(p, s, art, clock, input) {
    p.bg('#c9efff');
    p.poly([0, 300, 170, 200, 360, 290, 520, 210, 640, 280, 640, 320, 0, 320], '#b7e0a8', 0);
    p.box(-10, 300, 660, 190, 0, '#b98a5e', 4);
    for (let i = 0; i < 12; i++) p.oval((i * 137) % 640, 350 + ((i * 61) % 120), 15, 5, '#a37649', 0);
    const pulling = !s.rest && (input.hold || input.way);
    const out = s.result === 'out';
    const shake = pulling ? Math.sin(clock * 45) * s.strain * 6 : 0;
    const lift = out ? 120 : s.pull * 34;
    p.ctx.save();
    p.ctx.beginPath();
    p.ctx.rect(0, 0, 640, out ? 480 : 340);
    p.ctx.clip();
    p.at(320 + shake, 322 - lift, () => {
      if (s.result !== 'snap') for (const d of [-16, 0, 16]) p.line([0, 4, d, -40], '#5fb865', 9);
      p.poly([-27, 0, 27, 0, 7, 88, -7, 88], s.gold ? '#ffd23f' : '#ff9a4a', 4);
      for (const y of [20, 42]) p.line([-14, y, 2, y + 3], '#e07830', 4);
    });
    p.ctx.restore();
    p.oval(320, 336, 58, 13, '#8f6438', out ? 4 : 0);
    if (s.result === 'snap') {
      art.flat(320, 230, 1.4);
      for (const d of [-16, 0, 16]) p.line([320, 214, 320 + d, 172], '#5fb865', 8);
    } else {
      art.me(320 + shake, 226 - lift * (out ? 0.5 : 1) - (pulling ? 6 : 0), 1.4, 0, 1 - s.strain * 0.08, 1 + s.strain * 0.14);
      if (!out) for (const d of [-1, 1]) p.line([320 + d * 40 + shake, 238 - lift, 320 + d * 13 + shake, 292 - lift], O, 8);
    }
    for (const [x, v, name, hot] of [[60, s.strain, '葉子', s.strain > 0.72], [546, Math.min(1, s.pull), '蘿蔔', false]] as const) {
      p.box(x, 80, 34, 190, 17, '#fff', 4);
      if (name === '葉子') p.box(x + 4, 84, 26, 50, 13, '#ffc2cc', 0);
      if (v > 0.06) p.box(x + 6, 266 - 180 * v, 22, 180 * v, 10, hot ? '#ff5d73' : name === '葉子' ? '#7ddc9a' : '#ffb35c', 0);
      p.label(name, x + 17, 60, 19);
    }
    p.label('按住用力拉，葉子紅了就放開', 320, 436, 24);
  },
});
