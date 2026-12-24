import { mochi } from '../../art/characters';
import { apple, chick, fish, tako } from '../../art/props';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const art = await Promise.all([tako(0, 0, 2, true), apple(0, 0, 2.6), chick(0, 0, 2.2), fish(0, 0, 1.7, '#ff7a4d'), mochi(false)].map((x) => kit.sprite(x, 50, 1)));
  let s = rules.create(Math.random);
  let wait = 0;
  const X = [150, 320, 490];
  const [TOP, CELL] = [96, 82];
  const stops = X.map((x, i): Button => ({ id: String(i), label: '停', x: x - 55, y: 356, w: 110, h: 40 }));
  const go: Button = { id: 'go', label: `轉一次（${rules.BET}）`, x: 210, y: 412, w: 220, h: 52 };
  const hud = () => kit.hud(s.chips, `第 ${s.spins}／${rules.SPINS} 次，虛擬籌碼`);
  const stop = (i: number) => rules.stop(s, i, Math.random) && kit.sound('tap');
  const press = () => {
    if (rules.spin(s)) kit.sound('jump');
    else stop(s.reels.findIndex((x) => x.state === 'spin'));
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      wait = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (rules.step(s, dt)) {
        kit.sound(s.gain > rules.BET ? 'great' : s.gain ? 'good' : 'bad');
        if (s.gain) fx.say(320, 220, `+${s.gain}`);
        if (s.gain > rules.BET) for (const x of X) fx.pop(x, 220, '#ffd23f', 12, 200);
        hud();
      }
      if (!rules.isOver(s)) return;
      wait += dt;
      if (wait > 1.6) kit.end(s.chips, s.chips < rules.BET ? '籌碼用完了' : '點心時間結束', `最後剩 ${s.chips} 個籌碼。${s.chips > rules.START ? '可惜不能換成真的點心。' : '點心們轉得有點暈。'}`);
    },
    draw() {
      p.bg('#ffc2d6');
      p.box(50, 60, 540, 346, 30, '#ff6f86', 4);
      p.box(170, 14, 300, 58, 20, '#ffd23f', 4);
      p.text('點心拉霸', 320, 44, 32);
      s.reels.forEach((reel, i) => {
        const x = X[i]!;
        kit.ctx.save();
        kit.ctx.beginPath();
        kit.ctx.roundRect(x - 72, TOP, 144, CELL * 3, 14);
        kit.ctx.clip();
        p.bg('#fffdf8');
        const shift = reel.at - Math.round(reel.at);
        for (let n = -2; n <= 2; n++) art[rules.symbolAt(reel, n)]!(x, TOP + CELL * (1.5 - n + shift), 0.86);
        kit.ctx.restore();
        p.box(x - 72, TOP, 144, CELL * 3, 14, '', 4);
        p.button(stops[i]!, reel.state === 'spin', reel.state !== 'spin');
      });
      p.box(66, TOP + CELL - 1, 508, CELL + 2, 12, '#ffd23f30', 4);
      p.button(go, true, s.phase !== 'idle' || rules.isOver(s));
      p.text('三個一樣：章魚燒 5 倍', 110, 440, 14);
      p.text('麻糬 30 倍', 540, 440, 14);
      fx.draw();
    },
    down(at) {
      if (inside(go, at, 4)) return void (s.phase === 'idle' && press());
      const i = X.findIndex((x) => inside({ x: x - 72, y: TOP, w: 144, h: 300 }, at));
      if (i >= 0) stop(i);
    },
    key(code) {
      const digit = Number(/^(?:Digit|Numpad)([1-3])$/.exec(code)?.[1] ?? 0);
      if (digit) stop(digit - 1);
      else if (code === 'Space' || code === 'Enter') press();
      else return false;
      return true;
    },
  };
};
export default create;
