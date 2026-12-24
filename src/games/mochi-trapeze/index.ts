import { friends, mochi } from '../../art/characters';
import { O } from '../../art/draw';
import type { Sprite } from '../../game-kit/types';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const swing = (p: Pen, w: rules.Swing, x: number, rider?: Sprite) => {
  const h = rules.hand(w, x);
  p.line([x, rules.TOP, h.x, h.y], O, 5);
  p.line([h.x - 24, h.y, h.x + 24, h.y], '#ffd23f', 9);
  rider?.(h.x, h.y + 46, 1, -rules.angle(w) * 0.5);
};
export default quick(rules, {
  art: { me: mochi(), a: friends[0]! },
  status: (s) => `${heartText(s.hearts)}　盪過 ${s.score} 個`,
  end: (s) => ['安全網接住了', `盪過 ${s.score} 個鞦韆。${s.score > 25 ? '馬戲團想簽下麻糬。' : '安全網非常有彈性。'}`],
  draw(p, s, art, clock) {
    p.bg('#d9455a');
    for (let i = 0; i < 9; i++) p.poly([320, -120, i * 100 - 130, 400, i * 100 - 80, 400], '#ffe3c4', 0);
    p.box(-10, 390, 660, 100, 0, '#e8b06e', 4);
    p.box(-10, 56, 660, 16, 6, '#8a5f6e', 4);
    for (let x = 0; x < 640; x += 28) p.line([x, 366, x + 28, 390, x + 28, 366, x, 390], '#ffffffc0', 3);
    const ox = 170 + s.move * rules.GAP;
    const hold = !s.fly;
    swing(p, s.me, ox, hold ? art.me : undefined);
    const ready = hold && !s.move && rules.distance(s) < rules.reach(s);
    swing(p, s.next, ox + rules.GAP);
    swing(p, s.after, ox + rules.GAP * 2);
    if (s.fly) {
      const q = 1 - s.fly / 0.32;
      const to = rules.hand(s.next, rules.GAP);
      const x = s.from + (to.x - s.from) * q * (s.missed ? 0.75 : 1);
      art.me(ox + x, 290 - Math.sin(q * Math.PI) * 46 + (s.missed ? q * q * 90 : 0), 1, q * 6.28);
    }
    if (s.score < 3) p.label(ready ? '就是現在！' : '兩個鞦韆靠近時跳過去', 320, 440 + Math.sin(clock * 3), 24, ready ? '#ff5d73' : O);
  },
});
