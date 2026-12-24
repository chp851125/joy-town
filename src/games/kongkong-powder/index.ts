import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { legs } from '../../game-kit/doll';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), foe: friends[3]! },
  status: (s) => `裝滿 ${s.bags} 袋，灑出來 ${Math.min(100, s.spill)}％`,
  end: (s) => ['工廠變白了', `接到 ${s.score} 公克，裝滿 ${s.bags} 袋。${s.bags > 6 ? '麵包店打電話來道謝。' : '地上的也算進庫存好了。'}`],
  draw(p, s, art, clock) {
    p.bg('#d9d4ea');
    for (let i = 0; i < 5; i++) p.box(i * 140 - 20, 130, 90, 260, 12, '#cbc4e0', 0);
    p.box(-10, 78, 660, 16, 6, '#8a93b0', 4);
    p.box(-10, 412, 660, 80, 0, '#b9b0d0', 4);
    const pile = Math.min(100, s.spill);
    if (pile > 2) p.oval(320, 424, 120 + pile * 2.4, 5 + pile * 0.3, '#fff', 3);
    p.box(s.pipe - 17, 66, 34, 46, 8, '#ffb02e', 4);
    /* 兩手抱著管子，手很抖 */
    art.foe(s.pipe, 82, 0.72, { ...legs(s.pipe * 0.1, 0.8), a: [-20, 50 + Math.sin(clock * 30) * 2, 10], b: [20, 50 - Math.sin(clock * 30) * 2, 10], front: true, r: Math.sin(clock * 24) * 0.04 });
    for (const f of s.flow) p.ball(f.x, f.y, 6, '#fff', 0);
    const half = rules.mouth(s) - 3;
    /* 把袋子頂在頭上接 */
    art.me(s.x, 474, 0.74, { ...legs(s.x * 0.11, 1.1), a: [-(half * 0.9) / 0.74, -52], b: [(half * 0.9) / 0.74, -52], up: 0 });
    p.poly([s.x - half, 338, s.x + half, 338, s.x + half * 0.8, 398, s.x - half * 0.8, 398], '#e8c08a', 4);
    const full = s.grams / 200;
    if (full > 0.06) p.box(s.x - half * 0.72, 394 - full * 48, half * 1.44, full * 48, 5, '#fff', 0);
    p.text('粉', s.x, 372, 22);
    p.box(20, 120, 26, 220, 13, '#fff', 4);
    p.box(24, 124 + 212 * (1 - pile / 100), 18, 212 * (pile / 100), 9, pile > 70 ? '#ff5d73' : '#ffb98a', 0);
    p.label('灑出', 34, 360, 17, O);
    if (s.time < 4) p.label('跟著管子左右移動', 320, 250 + Math.sin(clock * 3), 23);
  },
});
