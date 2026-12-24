import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { X, WALL, GROUND } = rules;
export default quick(rules, {
  art: { me: guests[1]!, pig: guests[4]!, bear: guests[2]!, frog: guests[3]! },
  status: (s) => `第 ${s.foe + 1}／3 位鄰居 ${rules.foes[s.foe]!.name}　${s.turn ? '換他丟' : '換你丟'}`,
  end: (s) => [s.hp[0] > 0 ? '整條巷子都安靜了' : '被西瓜淹沒', s.hp[0] > 0 ? '三位鄰居都過來道歉，還順便帶了鹽巴。' : `撐到第 ${s.foe + 1} 位鄰居。衣服先泡水，西瓜汁很難洗。`],
  draw(p, s, art, clock) {
    p.bg('#ffdfae');
    p.ball(536, 74, 34, '#ff9f5a', 0);
    for (const [x, y] of [[90, 92], [390, 60]] as const) p.oval(x + ((clock * s.wind * 4) % 80), y, 52, 16, '#fff6e6', 0);
    for (const [x, w, c] of [[-20, 180, '#f7c4a0'], [470, 200, '#b9d9c4']] as const) {
      p.box(x, 180, w, 230, 6, c, 4);
      p.poly([x - 16, 184, x + w / 2, 120, x + w + 16, 184], '#c96a5a', 4);
      p.box(x + w / 2 - 24, 216, 48, 44, 6, '#fff3dc', 4);
    }
    p.box(-10, GROUND, 660, 120, 0, '#a5cf82', 4);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 2; k++) p.box(WALL.x - 6 + k * 20 - (i % 2) * 4, WALL.y + i * 21, 20, 21, 2, i % 2 ? '#d98a6a' : '#e09a78', 3);
    p.box(WALL.x - 14, WALL.y - 10, WALL.w + 24, 14, 4, '#b5654a', 4);
    const foe = ([art.pig, art.bear, art.frog] as const)[s.foe]!;
    for (const who of [0, 1] as const) {
      const wob = s.hurt[who] > 0 ? Math.sin(clock * 60) * 6 : 0;
      const lean = s.turn === who && !s.melon ? Math.sin(clock * 5) * 0.05 : 0;
      (who ? foe : art.me)(X[who] + wob, GROUND - 36, 1.15, lean + (s.hurt[who] > 0 ? (who ? 0.3 : -0.3) : 0));
      const bx = who ? 400 : 20;
      p.box(bx, 16, 220, 26, 13, '#fff', 4);
      if (s.hp[who] > 3) p.box(bx + 4, 20, 212 * (s.hp[who] / 100), 18, 9, s.hp[who] > 35 ? '#7ddc9a' : '#ff7f7f', 0);
      p.text(who ? rules.foes[s.foe]!.name : '兔子', bx + 110, 30, 16);
    }
    /* 風向 */
    p.box(258, 14, 124, 52, 14, '#fff', 4);
    p.text(s.wind ? `風 ${Math.abs(s.wind)}` : '沒有風', 320, 28, 16);
    if (s.wind) {
      const [a, b] = [320 - Math.sign(s.wind) * (8 + Math.abs(s.wind) * 4), 320 + Math.sign(s.wind) * (8 + Math.abs(s.wind) * 4)];
      p.line([a, 50, b, 50], '#4a90d9', 6);
      p.line([b - Math.sign(s.wind) * 9, 42, b, 50, b - Math.sign(s.wind) * 9, 58], '#4a90d9', 5);
    }
    const melon = (x: number, y: number, r: number, a: number) => p.at(x, y, () => {
      p.oval(0, 0, r * 1.1, r, '#5fb865', 4);
      for (const d of [-0.5, 0, 0.5]) p.arc(d * r * 0.6, 0, r * 0.8, 1.9 - d, 4.3 + d, '#2f7a45', 3);
    }, 1, a);
    if (s.melon) melon(s.melon.x, s.melon.y, s.melon.big ? 30 : 19, s.melon.age * 6);
    else if (!s.turn && s.wait <= 0) melon(X[0] + 40, GROUND - 74, s.next === 0 ? 30 : 19, 0);
    if (!s.turn && s.held) {
      p.box(X[0] - 60, 214, 170, 22, 11, '#fff', 4);
      p.box(X[0] - 56, 218, 162 * s.power, 14, 7, s.power > 0.8 ? '#ff7f5a' : '#ffd23f', 0);
      for (const i of [1, 2, 3]) p.line([X[0] - 56 + i * 40.5, 216, X[0] - 56 + i * 40.5, 222], O, 2);
    } else if (!s.turn && !s.melon && s.wait <= 0) p.label('按住存力氣，放開丟', 320, 120, 22);
    rules.itemButtons.forEach((b, i) => p.button({ id: '', label: rules.items[i]!.name, ...b }, s.next === i || (i === 1 && s.again > 0), s.used[i]));
  },
});
