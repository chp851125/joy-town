import { cardPainter } from './card-art';
import { effects, inside, pen } from './pen';
import * as core from './pick-cards';
import type { CreateGame } from './types';

/** 三峰接龍和高爾夫接龍共用畫面 */
export const chainGame = (places: core.Place[], color: string, cardWidth: number, won: string): CreateGame => async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const art = await cardPainter(kit, p, cardWidth, Math.round(cardWidth * 1.36));
  const stock = { x: 210, y: 372, w: art.w, h: art.h };
  const waste = { x: 330, y: 372, w: art.w, h: art.h };
  let s = core.deal(places, Math.random, true);
  let wait = 0;
  const over = () => !core.left(s) || (!s.stock.length && !core.chainMoves(s).length);
  const hud = () => kit.hud(s.score, `剩 ${core.left(s)} 張${s.streak > 1 ? `，連續 ${s.streak}` : ''}`);
  const drawCard = () => {
    kit.sound(core.draw(s) ? 'tap' : 'bad');
    hud();
  };
  return {
    start() {
      s = core.deal(places, Math.random, true);
      wait = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (!over()) return;
      wait += dt;
      if (wait < 1) return;
      const n = core.left(s);
      kit.end(s.score + (n ? 0 : 300 + s.stock.length * 20), n ? '接不下去了' : '全部清空', n ? `桌上還剩 ${n} 張。差一點的感覺最難忘。` : won);
    },
    draw() {
      p.bg(color);
      s.cards.forEach((card, i) => {
        if (!card) return;
        const { x, y } = s.places[i]!;
        core.isOpen(s, i) ? art.card(card, x, y) : art.back(x, y);
      });
      art.slot(stock.x, stock.y);
      if (s.stock.length) art.back(stock.x, stock.y);
      p.label(`剩 ${s.stock.length}`, stock.x - 44, stock.y + art.h / 2, 20);
      art.card(s.waste.at(-1)!, waste.x, waste.y);
      fx.draw();
    },
    down(at) {
      if (inside(stock, at, 6)) return drawCard();
      for (let i = s.cards.length - 1; i >= 0; i--) {
        if (!s.cards[i] || !inside({ ...s.places[i]!, w: art.w, h: art.h }, at)) continue;
        const points = core.chain(s, i);
        kit.sound(points ? (s.streak > 3 ? 'great' : 'good') : 'bad');
        if (points) fx.say(at.x, at.y - 20, `+${points}`);
        return hud();
      }
    },
    key(code) {
      if (code !== 'Space') return false;
      drawCard();
      return true;
    },
  };
};
