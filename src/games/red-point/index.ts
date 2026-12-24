import { guests } from '../../art/guests';
import { smallCard, suitMark } from '../../game-kit/card-art';
import { tray } from '../../game-kit/tray';
import { HALF, fits, handSpot, options, rules, sumOf, tableSpot, type State } from './logic';

export const tall = true;
export default tray<State, 'foe'>(rules, {
  bg: '#7cc7a0',
  panel: '#ffe3d6',
  art: { foe: guests[2]! },
  info: (s) => [['你', `${sumOf(s.won[0])} 分`], ['對方', `${sumOf(s.won[1])} 分`], ['牌堆', s.deck.length]],
  status: (s) => (s.turn ? '對方出牌' : s.mode === 'match' ? '點桌上要撿的那張' : s.mode === 'hand' ? '出一張牌，跟桌上湊成十就撿走' : '翻一張牌堆的牌'),
  end: (s) => [s.score > HALF ? '紅點撿得比較多' : s.score === HALF ? '剛好一人一半' : '紅的都被撿走了', `你 ${s.score} 分，對方 ${sumOf(s.won[1])} 分，超過 ${HALF} 就贏。`],
  extra(p) {
    p.box(-74, -62, 148, 124, 16, '#fffdf8', 3);
    p.text('湊成十', 0, -40, 18);
    [['A ＝ 20 分', 1], ['9 到 K ＝ 10 分', 3], ['2 到 8 照點數', 1]].forEach(([text, suit], i) => {
      suitMark(p, suit as number, -58, -14 + i * 24, 7);
      p.text(text!, -46, -14 + i * 24, 14, undefined, 'left');
    });
    p.text('黑色不算分', 0, 50, 13, '#8a6f86');
  },
  draw(p, s, _hand, clock, art) {
    p.box(4, 50, 472, 240, 18, '#5faf87', 4);
    art.foe(38, 26, 0.55);
    for (let i = 0; i < s.hands[1].length; i++) p.box(76 + i * 20, 8, 28, 36, 5, '#ff9fb8', 2.5);
    const can = s.held ?? undefined;
    s.table.forEach((c, i) => {
      const b = tableSpot(i);
      const on = can && fits(can, c);
      smallCard(p, c, b.x, b.y - (on ? 4 + Math.sin(clock * 6) * 2 : 0), b.w, b.h, on ? '#ffe27a' : '#fffdf8');
    });
    s.hands[0].forEach((c, i) => {
      const b = handSpot(i);
      const good = !s.turn && s.mode === 'hand' && options(s, c).length > 0;
      smallCard(p, c, b.x, b.y - (c === s.held ? 8 : 0), b.w, b.h, c === s.held ? '#ffe27a' : good ? '#fff6cf' : '#fffdf8');
    });
    if (s.shown) {
      const { card, took, who } = s.shown;
      const wide = took ? 156 : 84;
      p.box(240 - wide / 2, 158, wide, 122, 16, '#fffdf8', 4);
      p.text(`${who ? '對方' : '你'}${s.mode === 'show' ? '翻到' : '出'}`, 240, 174, 14, '#8a6f86');
      smallCard(p, card, took ? 174 : 210, 186, 60, 84);
      if (took) smallCard(p, took, 246, 186, 60, 84, '#ffe9a8');
    }
  },
});
