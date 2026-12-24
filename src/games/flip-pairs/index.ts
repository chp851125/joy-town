import { snacks } from '../../game-kit/snacks';
import { tray } from '../../game-kit/tray';
import { LEVELS, rules, spot, type State } from './logic';

export const tall = true;
/** 每張牌翻到幾成，慢慢追上該有的樣子 */
const turned = new Map<number, number>();
export default tray<State>(rules, {
  bg: '#cbb8f2',
  panel: '#ffe3ee',
  info: (s) => [['第幾關', `${s.level + 1}／${LEVELS.length}`], ['還能翻錯', `${s.miss} 次`], ['連對', s.combo]],
  bar: (s) => s.gone.filter(Boolean).length / s.gone.length,
  status: (s) => (s.peek > 0 ? '先偷看一下' : '翻兩張一樣的，連續翻對分數越高'),
  end: (s) => [s.gone.every(Boolean) ? '記性好得有點可怕' : '翻錯太多次了', `玩到第 ${s.level + 1} 關。明明剛剛才看過那顆蘋果。`],
  draw(p, s) {
    s.cards.forEach((kind, i) => {
      const b = spot(s.level, i);
      const up = s.peek > 0.3 || s.open.includes(i) || s.gone[i] || s.over;
      const now = (turned.get(i) ?? 0) + ((up ? 1 : 0) - (turned.get(i) ?? 0)) * 0.22;
      turned.set(i, now);
      const thin = Math.max(0.06, Math.abs(now * 2 - 1));
      p.at(b.x + b.w / 2, b.y + b.h / 2, () => {
        p.ctx.scale(thin, 1);
        p.ctx.globalAlpha = s.gone[i] ? 0.45 : 1;
        p.box(-b.w / 2, -b.h / 2, b.w, b.h, 13, now > 0.5 ? '#fffdf8' : '#ff9fb8', 3.5);
        if (now > 0.5) p.at(0, 0, () => snacks[kind]!(p), Math.min(b.w, b.h) / 52);
        else {
          p.box(-b.w / 2 + 7, -b.h / 2 + 7, b.w - 14, b.h - 14, 8, '#ffc0d0', 0);
          p.star(0, 0, Math.min(b.w, b.h) * 0.2, '#ffd23f', 2.5);
        }
        p.ctx.globalAlpha = 1;
      });
    });
  },
});
