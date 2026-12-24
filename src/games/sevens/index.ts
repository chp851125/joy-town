import { guests } from '../../art/guests';
import { smallCard, suitMark } from '../../game-kit/card-art';
import { tray } from '../../game-kit/tray';
import { DEALS, canPlay, handSpot, penalty, playable, rules, type State } from './logic';

export const tall = true;
const names = ['你', '貓', '兔', '熊'];
export default tray<State, 'a' | 'b' | 'c'>(rules, {
  bg: '#f7c98b',
  panel: '#d8ecd2',
  art: { a: guests[0]!, b: guests[1]!, c: guests[2]! },
  info: (s) => [['第幾局', `${s.deal + 1}／${DEALS}`], ['你蓋了', `${penalty(s.shut[0]!)} 點`]],
  status: (s) => (s.done ? '這局結束，看誰蓋的點數最少' : s.turn ? `${names[s.turn]}出牌` : playable(s).length ? '出亮起來的牌' : '沒牌可出，蓋一張點數小的'),
  end: (s) => {
    const rank = s.total.filter((n) => n < s.total[0]!).length + 1;
    return [rank === 1 ? '蓋得最少' : `四個人裡第 ${rank} 名`, `三局一共蓋了 ${s.total[0]} 點，其他人是 ${s.total.slice(1).join('、')} 點。`];
  },
  extra(p, s, art) {
    [art.a, art.b, art.c].forEach((head, i) => {
      const y = -52 + i * 46;
      p.box(-74, y - 20, 148, 42, 13, s.turn === i + 1 && !s.done ? '#ffe27a' : '#fffdf8', 3);
      head(-50, y + 2, 0.45);
      p.text(`剩 ${s.hands[i + 1]!.length}`, -26, y + 1, 15, undefined, 'left');
      p.text(s.done ? `${penalty(s.shut[i + 1]!)}點` : `蓋 ${s.shut[i + 1]!.length}`, 66, y + 1, 15, '#c9567a', 'right');
    });
  },
  draw(p, s, _hand, clock) {
    p.box(4, 8, 472, 262, 18, '#6fb58d', 4);
    for (let suit = 0; suit < 4; suit++) for (let rank = 1; rank <= 13; rank++) {
      const [x, y] = [11 + (rank - 1) * 35.4, 18 + suit * 62];
      const on = s.low[suit]! > 0 && rank >= s.low[suit]! && rank <= s.high[suit]!;
      if (on) smallCard(p, { id: 0, suit, rank, up: true }, x, y, 33, 54, s.last?.suit === suit && s.last.rank === rank ? '#ffe27a' : '#fffdf8');
      else {
        p.box(x, y, 33, 54, 6, '#5ca27c', 0);
        if (rank === 7) suitMark(p, suit, x + 16.5, y + 27, 9);
      }
    }
    const hand = s.hands[0]!;
    const free = playable(s, 0);
    p.label(s.done ? '這局結束' : s.turn ? '' : free.length ? '輪到你' : '沒牌可出，選一張蓋掉', 240, 287, 18, '#d9506a');
    hand.forEach((c, i) => {
      const b = handSpot(i, hand.length);
      const ok = canPlay(s, c);
      smallCard(p, c, b.x, b.y - (ok && !s.turn ? 3 + Math.sin(clock * 5) * 2 : 0), b.w, b.h, ok ? '#fff1a8' : free.length ? '#e9dfe0' : '#fffdf8');
    });
  },
});
