import { O } from '../../art/draw';
import { candy, effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let wait = 0;
  let failed = false;
  const colors = Array.from({ length: rules.COLORS }, (_, i) => ({ x: 452 + (i % 3) * 66, y: 160 + Math.floor(i / 3) * 70 }));
  const go: Button = { id: 'go', label: '猜！', x: 424, y: 340, w: 186, h: 52 };
  const back: Button = { id: 'back', label: '退一格', x: 424, y: 290, w: 186, h: 38 };
  const hud = () => kit.hud(s.score, `破解 ${s.solved} 組，剩 ${rules.TRIES - s.rows.length} 次`);
  const add = (color: number) => {
    if (wait || s.guess.length >= rules.SIZE) return;
    s.guess.push(color);
    kit.sound('tap');
  };
  const submit = () => {
    if (wait) return;
    const r = rules.submit(s);
    if (r === 'solved') fx.say(220, 200, '猜中了！');
    if (r === 'solved' || r === 'failed') wait = 1.8;
    failed = r === 'failed';
    kit.sound(r === 'solved' ? 'great' : r === 'next' ? 'good' : 'bad');
    hud();
  };
  const orb = (color: number, x: number, y: number, r: number) => {
    p.ball(x, y, r, candy[color]!);
    /* 顏色之外再加記號，分不清顏色也能玩 */
    p.text('●▲■◆★✚'[color]!, x, y + 1, r * 0.9, '#5b3a4890');
  };
  return {
    start() {
      s = rules.create(Math.random);
      wait = 0;
      failed = false;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (!wait) return;
      if ((wait -= dt) > 0) return;
      wait = 0;
      if (failed) return kit.end(s.score, '密碼守住了', `破解了 ${s.solved} 組密碼。這組就當作它的隱私。`);
      rules.nextCode(s, Math.random);
      hud();
    },
    draw() {
      p.bg('#c5e8c9');
      p.box(24, 14, 376, 452, 18, '#fffdf8', 4);
      for (let i = 0; i < rules.TRIES; i++) {
        const y = 44 + i * 50;
        const row = s.rows[i];
        const guess = row?.guess ?? (i === s.rows.length ? s.guess : []);
        if (i === s.rows.length && !wait) p.box(34, y - 22, 356, 44, 12, '#ffeeb0', 0);
        p.text(i + 1, 54, y, 18, '#a08a94');
        for (let n = 0; n < rules.SIZE; n++) guess[n] === undefined ? p.ball(100 + n * 48, y, 9, '#e7dde0', 0) : orb(guess[n]!, 100 + n * 48, y, 18);
        if (row) for (let n = 0; n < rules.SIZE; n++) p.ball(300 + n * 22, y, 8, n < row.exact ? '#ff5d73' : n < row.exact + row.near ? '#fff' : '#e7dde0', n < row.exact + row.near ? 2.5 : 0);
      }
      if (failed) {
        p.text('答案', 56, 446, 16);
        s.code.forEach((c, n) => orb(c, 100 + n * 48, 446, 14));
      }
      p.text('紅點：顏色和位置都對', 517, 40, 17, O);
      p.text('白點：顏色對，位置不對', 517, 66, 17, O);
      p.text('顏色可以重複', 517, 92, 17, O);
      colors.forEach((c, i) => orb(i, c.x, c.y, 27));
      p.button(back, false, !s.guess.length);
      p.button(go, true, s.guess.length !== rules.SIZE);
      fx.draw();
    },
    down(at) {
      const i = colors.findIndex((c) => Math.hypot(c.x - at.x, c.y - at.y) < 32);
      if (i >= 0) add(i);
      else if (inside(go, at, 4)) submit();
      else if (inside(back, at, 4)) s.guess.pop();
    },
    key(code) {
      const n = Number(/^(?:Digit|Numpad)([1-6])$/.exec(code)?.[1] ?? 0);
      if (n) add(n - 1);
      else if (code === 'Enter' || code === 'Space') submit();
      else if (code === 'Backspace') s.guess.pop();
      else return false;
      return true;
    },
  };
};
export default create;
