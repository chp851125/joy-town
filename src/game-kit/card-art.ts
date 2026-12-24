import { curlyHead, mochi, plopHead } from '../art/characters';
import { O } from '../art/draw';
import { isRed, rankName, type Card } from './cards';
import type { Pen } from './pen';
import type { Kit } from './types';

const RED = '#e8506a';

/** 花色自己畫，不用文字符號，免得有些手機顯示成表情符號 */
export const suitMark = (p: Pen, suit: number, x: number, y: number, s: number) => {
  const { ctx } = p;
  ctx.fillStyle = suit % 2 ? RED : O;
  ctx.beginPath();
  if (suit === 3) {
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.75, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s * 0.75, y);
  } else if (suit === 2) {
    for (const [dx, dy] of [[0, -0.45], [-0.48, 0.2], [0.48, 0.2]] as const) {
      ctx.moveTo(x + dx * s + s * 0.44, y + dy * s);
      ctx.arc(x + dx * s, y + dy * s, s * 0.44, 0, Math.PI * 2);
    }
  } else {
    const f = suit === 1 ? 1 : -1;
    ctx.moveTo(x, y + f * s);
    ctx.bezierCurveTo(x - s * 1.7, y - f * s * 0.2, x - s * 0.7, y - f * s * 1.3, x, y - f * s * 0.45);
    ctx.bezierCurveTo(x + s * 0.7, y - f * s * 1.3, x + s * 1.7, y - f * s * 0.2, x, y + f * s);
  }
  ctx.fill();
  if (suit % 2 === 0) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s * 0.4, y + s);
    ctx.lineTo(x - s * 0.4, y + s);
    ctx.fill();
  }
};

/** J、Q、K 是麻糬、捲捲、噗通 */
export const cardPainter = async (kit: Kit, p: Pen, w = 62, h = 86) => {
  const heads = await Promise.all([kit.sprite(mochi(false), 48, 0.8), kit.sprite(curlyHead(), 48, 0.8), kit.sprite(plopHead(false), 48, 0.8)]);
  const back = (x: number, y: number) => {
    p.box(x, y, w, h, 8, '#fff');
    p.box(x + 5, y + 5, w - 10, h - 10, 5, '#ff9fb8', 0);
    p.ball(x + w / 2, y + h / 2, w * 0.2, '#fff', 0);
    p.face(x + w / 2, y + h / 2 - 2, w / 90, 'flat');
  };
  return {
    w,
    h,
    back,
    card(card: Card, x: number, y: number, mark = '') {
      if (!card.up) return back(x, y);
      const size = w * 0.32;
      p.box(x, y, w, h, 8, mark || '#fffdf8');
      p.text(rankName(card.rank), x + 5, y + size * 0.72, size, isRed(card) ? RED : O, 'left');
      suitMark(p, card.suit, x + w - size * 0.62, y + size * 0.7, size * 0.38);
      if (card.rank > 10) heads[card.rank - 11]!(x + w / 2, y + h * 0.64, w / 92);
      else suitMark(p, card.suit, x + w / 2, y + h * 0.62, w * 0.24);
    },
    slot(x: number, y: number, mark = '') {
      p.box(x, y, w, h, 8, '#ffffff38', 0);
      p.ctx.setLineDash([6, 6]);
      p.box(x, y, w, h, 8, '', 2);
      p.ctx.setLineDash([]);
      if (mark) p.text(mark, x + w / 2, y + h / 2, 22, '#ffffffc0');
    },
  };
};
export type CardPainter = Awaited<ReturnType<typeof cardPainter>>;
