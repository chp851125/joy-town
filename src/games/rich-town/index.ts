import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import { wrap } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { die } from '../dice-five/dice';
import { ROUNDS, canBuy, cost, rent, rules, tiles, wealth, type State } from './logic';

export const tall = true;
const C = 66;
const spot = (i: number) => {
  const [side, k] = [Math.floor(i / 6), i % 6];
  const [x, y] = [[6 - k, 6], [0, 6 - k], [k, 0], [6, k]][side]!;
  return [9 + x! * C, 9 + y! * C] as const;
};
const groups = ['#ff9f9f', '#ffc46b', '#ffe066', '#a8dc7c', '#7fdcc4', '#8fc8f7', '#b9a8f7', '#f7a8d8'];
const owners = ['#fff', '#ffb35c', '#8fd07a'];
const special = { start: '#ffd7e0', chance: '#ffe9a8', tax: '#d8d0dc', rest: '#cdeebf', gift: '#ffb3b3', shop: '#fff' };
export default tray<State, 'me' | 'cat' | 'frog'>(rules, {
  bg: '#a9dcb4',
  panel: '#ffe7cf',
  art: { me: guests[1]!, cat: guests[0]!, frog: guests[3]! },
  info: (s) => [['第幾輪', `${s.round}／${ROUNDS}`], ['你的錢', s.who[0]!.cash]],
  tools(s) {
    const mine = !s.turn && s.mode === 'ask';
    const at = s.who[0]!.at;
    return [{ label: '擲骰子', on: !s.turn && s.mode === 'roll', off: s.turn > 0 || s.mode !== 'roll' }, { label: mine ? `付 ${cost(at, s.land[at]!.level)}` : '買地', on: mine, off: !mine || !canBuy(s, at, 0) }, { label: '不買', off: !mine }];
  },
  status: (s) => s.talk,
  end: (s) => [s.won ? '全鎮首富' : s.who[0]!.out ? '破產了' : '沒有變首富', s.who[0]!.out ? '口袋裡剩一張豆花券。' : `你有 ${wealth(s, 0)}，貓有 ${wealth(s, 1)}，蛙有 ${wealth(s, 2)}。`],
  draw(p, s, _hand, clock, art) {
    tiles.forEach((t, i) => {
      const [x, y] = spot(i);
      const l = s.land[i]!;
      p.box(x + 1.5, y + 1.5, C - 3, C - 3, 10, l.owner >= 0 ? ['#ffe1ec', '#ffe2bd', '#d3f0c4'][l.owner]! : special[t.kind], 3);
      if (t.kind === 'shop') {
        p.box(x + 5, y + 5, C - 10, 11, 5, groups[t.color]!, 0);
        p.text(t.name, x + C / 2, y + 27, 15);
        p.text(l.owner < 0 ? t.price : `收 ${rent(s.land, i)}`, x + C / 2, y + 43, 13, l.owner < 0 ? '#8a6f86' : '#d9506a');
        for (let k = 0; k < l.level; k++) p.poly([x + 14 + k * 16, y + 59, x + 14 + k * 16, y + 53, x + 20 + k * 16, y + 48, x + 26 + k * 16, y + 53, x + 26 + k * 16, y + 59], owners[l.owner]!, 2);
      } else {
        p.text(t.name, x + C / 2, y + 46, 16);
        if (t.kind === 'chance') p.text('？', x + C / 2, y + 23, 27, '#f08a24');
        else if (t.kind === 'start') p.poly([x + 45, y + 12, x + 22, y + 22, x + 45, y + 32], '#ff7f96', 2.5);
        else if (t.kind === 'gift') p.box(x + 23, y + 9, 20, 26, 4, '#ff5d73', 2.5);
        else if (t.kind === 'rest') p.ball(x + 33, y + 22, 12, '#7dcf6a', 2.5);
        else p.text('−8%', x + C / 2, y + 23, 18, '#8a6f86');
      }
    });
    const heads = [art.me, art.cat, art.frog];
    s.who.forEach((w, i) => {
      if (w.out) return;
      const [x, y] = spot(w.at);
      const hop = s.turn === i ? Math.abs(Math.sin(clock * 7)) * 6 : 0;
      heads[i]!(x + 16 + i * 17, y + 40 - hop, s.turn === i ? 0.52 : 0.4);
    });
    /* 中間：三個人的錢、骰子和訊息 */
    s.who.forEach((w, i) => {
      const x = 84 + i * 106;
      p.box(x, 88, 100, 66, 14, s.turn === i ? '#ffe27a' : '#fffdf8', 3);
      heads[i]!(x + 26, 124, 0.6);
      p.text(['你', '貓', '蛙'][i]!, x + 70, 106, 16);
      p.text(w.out ? '出局' : w.cash, x + 70, 132, 17, w.out ? '#8a6f86' : O);
    });
    p.box(92, 168, 296, 92, 20, '#fffdf8', 4);
    wrap(s.talk, 14).forEach((row, i, all) => p.text(row, 240, 215 + (i - (all.length - 1) / 2) * 28, 21));
    const rolling = s.mode === 'walk' && s.steps === s.dice;
    die(p, 240, 326 - (rolling ? Math.abs(Math.sin(clock * 12)) * 12 : 0), rolling ? 1 + (Math.floor(clock * 20) % 6) : s.dice, 34, rolling ? clock * 9 : 0);
  },
});
