import { curlyHead, mochi, plopHead } from '../art/characters';
import { chick } from '../art/props';
import { cardPainter } from './card-art';
import type { Card } from './cards';
import { inside, pen } from './pen';
import type { Play } from './tricks';
import type { Kit } from './types';

/** 四人牌桌的共用畫面：手牌、桌上的牌和三位電腦玩家 */
export const trickTable = async (kit: Kit) => {
  const p = pen(kit.ctx);
  const art = await cardPainter(kit, p, 62, 86);
  const faces = await Promise.all([mochi(false), curlyHead(), plopHead(false), chick(0, 0, 2)].map((x) => kit.sprite(x, 50, 1)));
  const seats = [[64, 298], [52, 170], [214, 50], [588, 170]] as const;
  const spots = [[289, 226], [214, 178], [289, 130], [364, 178]] as const;
  const handX = (count: number, i: number) => 320 - 31 + (i - (count - 1) / 2) * Math.min(44, 540 / Math.max(1, count));
  const HAND_Y = 382;
  return {
    p,
    seats,
    draw(o: { color: string; hand: Card[]; trick: Play[]; legal: Card[]; chosen: number[]; tags: string[]; counts: number[]; turn: number }) {
      p.bg(o.color);
      p.box(150, 112, 340, 212, 30, '#ffffff30', 0);
      seats.forEach(([x, y], i) => {
        if (o.turn === i) p.ball(x, y, 40, '#ffffff70', 0);
        faces[i]!(x, y, 0.8);
        p.label(o.tags[i]!, x, y + 44, 18);
        if (i) p.label(`${o.counts[i]} 張`, i === 2 ? x + 74 : x, i === 2 ? y : y + 66, 15);
      });
      for (const { who, card } of o.trick) art.card(card, spots[who]![0], spots[who]![1]);
      o.hand.forEach((card, i) => {
        const ok = o.legal.includes(card);
        art.card(card, handX(o.hand.length, i), HAND_Y - (o.chosen.includes(card.id) ? 22 : 0), ok ? '' : '#cfc3c8');
      });
    },
    hit(hand: Card[], at: { x: number; y: number }) {
      for (let i = hand.length - 1; i >= 0; i--) if (inside({ x: handX(hand.length, i), y: HAND_Y - 22, w: 62, h: 108 }, at)) return hand[i];
      return undefined;
    },
  };
};
