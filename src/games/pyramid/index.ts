import { cardPainter } from '../../game-kit/card-art';
import { effects, inside, pen } from '../../game-kit/pen';
import { isOpen, left } from '../../game-kit/pick-cards';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const art = await cardPainter(kit, p, 56, 76);
  const stock = { x: 226, y: 384, w: 56, h: 76 };
  const waste = { x: 358, y: 384, w: 56, h: 76 };
  let s = rules.create(Math.random);
  let wait = 0;
  const hud = () => kit.hud(s.score, `剩 ${left(s)} 張，可重洗 ${s.redeals} 次`);
  const drawCard = () => {
    kit.sound(rules.draw(s) ? 'tap' : 'bad');
    hud();
  };
  const choose = (i: number, x: number, y: number) => {
    const before = s.score;
    const gone = rules.choose(s, i);
    kit.sound(gone ? 'good' : 'tap');
    if (gone) fx.say(x, y, `+${s.score - before}`);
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
      const n = left(s);
      const stuck = !s.stock.length && !s.redeals && !rules.pairs(s).length;
      if (n && !stuck) return;
      wait += dt;
      if (wait > 1) kit.end(s.score + (n ? 0 : 500), n ? '湊不出 13 了' : '金字塔拆光了', n ? `還剩 ${n} 張，金字塔保住了一部分。` : '考古學家表示遺憾。');
    },
    draw() {
      p.bg('#f3d79a');
      s.cards.forEach((card, i) => {
        if (!card) return;
        const { x, y } = s.places[i]!;
        art.card(card, x, y, s.picked === i ? '#ffe27a' : isOpen(s, i) ? '' : '#d9cbd0');
      });
      art.slot(stock.x, stock.y, s.redeals ? '↻' : '');
      if (s.stock.length) art.back(stock.x, stock.y);
      p.label(`剩 ${s.stock.length}`, stock.x - 40, stock.y + 38, 20);
      art.slot(waste.x, waste.y);
      const top = s.waste.at(-1);
      if (top) art.card(top, waste.x, waste.y, s.picked === rules.WASTE ? '#ffe27a' : '');
      fx.draw();
    },
    down(at) {
      if (inside(stock, at, 6)) return drawCard();
      if (inside(waste, at, 4)) return choose(rules.WASTE, at.x, at.y - 30);
      for (let i = s.cards.length - 1; i >= 0; i--)
        if (s.cards[i] && inside({ ...s.places[i]!, w: 56, h: 76 }, at)) return isOpen(s, i) ? choose(i, at.x, at.y - 30) : kit.sound('bad');
    },
    key(code) {
      if (code !== 'Space') return false;
      drawCard();
      return true;
    },
  };
};
export default create;
