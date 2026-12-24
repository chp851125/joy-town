import { O } from '../../art/draw';
import { fish } from '../../art/props';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { POOL, BOWL, NET } = rules;
export default quick(rules, {
  art: { f0: fish(0, 0, 1, '#ff7a4d'), f1: fish(0, 0, 1, '#fff'), f2: fish(0, 0, 1, '#ffc02e'), f3: fish(0, 0, 1, '#5a5068') },
  half: 28,
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，紙網 ${s.nets} 張，撈到 ${s.caught} 隻`,
  end: (s) => [s.nets > 0 ? '時間到' : '紙網都破了', `撈到 ${s.caught} 隻，${rules.prize(s.caught) ? `拿到${rules.prize(s.caught)}！` : '再幾隻就有銅賞了。'}魚很快就回盆子裡了。`],
  draw(p, s, art, clock) {
    const swim = (f: rules.Fish, x: number, y: number, a: number, size = rules.kinds[f.kind]!.size) => [art.f0, art.f1, art.f2, art.f3][f.kind]!(x, y, size * 1.2, a);
    p.bg('#ffd9a8');
    for (let i = 0; i < 8; i++) p.line([0, 30 + i * 62, 640, 30 + i * 62], '#f3c48b', 3);
    p.oval(POOL.x + 6, POOL.y + 12, 226, 224, '#c98f5a60', 0);
    p.ball(POOL.x, POOL.y, 224, '#ff8fa3', 5);
    p.ball(POOL.x, POOL.y, POOL.r, '#8adcf2', 4);
    p.ball(POOL.x, POOL.y, 176, '#a5e6f7', 0);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + clock * 0.25;
      p.arc(POOL.x, POOL.y, 90 + (i % 2) * 60, a, a + 0.35, '#ffffffa0', 5);
    }
    /* 網子：泡在水裡時畫在魚下面 */
    const net = () => {
      const { x, y } = s.net;
      p.at(x, y, () => {
        p.line([38, 38, 92, 92], O, 20);
        p.line([38, 38, 92, 92], '#ffe27a', 12);
        p.ball(0, 0, NET, s.down ? '#ffffff70' : '#ffffffc8', 0);
        const cracks = Math.floor((1 - s.paper) * 7);
        for (let i = 0; i < cracks; i++) {
          const a = i * 2.4;
          p.line([Math.cos(a) * 46, Math.sin(a) * 46, Math.cos(a + 0.3) * 30, Math.sin(a + 0.3) * 30, Math.cos(a - 0.1) * 16, Math.sin(a - 0.1) * 16], '#5b3a4888', 3);
        }
        if (s.hold) swim(s.hold, 0, Math.sin(clock * 22) * 3, 0.3 + Math.sin(clock * 18) * 0.25);
        p.arc(0, 0, NET, 0, 7, O, 13);
        p.arc(0, 0, NET, 0, 7, '#ffe27a', 7);
        if (s.fill > 0.02) {
          p.arc(0, 0, NET + 14, -Math.PI / 2, -Math.PI / 2 + Math.min(1, s.fill) * Math.PI * 2, '#fff', 12);
          p.arc(0, 0, NET + 14, -Math.PI / 2, -Math.PI / 2 + Math.min(1, s.fill) * Math.PI * 2, '#6cc46a', 7);
        }
      });
    };
    if (s.down && !s.hold) net();
    for (const f of s.fish) {
      const { x, y } = rules.spot(f, s.time);
      swim(f, x, y, f.a - Math.PI / 2 + Math.sin(clock * 9 + f.wave) * 0.1);
    }
    rules.prizes.forEach(([name, need], i) => {
      const on = s.caught >= need;
      p.box(486, 14 + i * 42, 138, 36, 12, on ? '#fff' : '#ffffff90', on ? 4 : 3);
      p.ball(506, 32 + i * 42, 10, ['#ffc02e', '#dfe4ee', '#e0a072'][i]!);
      p.text(name, 524, 33 + i * 42, 17, O, 'left');
      p.text(`${need} 隻`, 612, 33 + i * 42, 17, O, 'right');
    });
    p.box(486, 146, 138, 78, 14, '#fffdf8');
    p.text('紙網', 555, 165, 16);
    p.box(500, 178, 110, 13, 6, '#e4dce0', 0);
    if (s.paper > 0.05) p.box(500, 178, 110 * s.paper, 13, 6, s.paper < 0.35 ? '#ff5d73' : s.paper < 0.7 ? '#ffd23f' : '#6cc46a', 0);
    p.text(s.paper < 0.35 ? '快破了！' : s.paper < 0.7 ? '有點軟了' : '還很硬挺', 555, 208, 16, '#a07b8a');
    /* 碗 */
    p.poly([478, 322, 634, 322, 622, 390, 590, 440, 522, 440, 490, 390], s.hold ? '#fff6d0' : '#fff', 5);
    p.oval(556, 322, 78, 28, '#8adcf2', 4);
    for (let i = 0; i < Math.min(6, s.caught); i++) art.f0(516 + (i % 3) * 40, 314 + Math.floor(i / 3) * 16, 0.8, i % 2 ? 0.2 : 3);
    p.text(`${s.caught} 隻`, 556, 388, 28);
    if (s.hold) {
      const y = 260 + Math.sin(clock * 6) * 5;
      p.line([BOWL.x, y - 22, BOWL.x, y + 18], O, 5);
      p.line([BOWL.x - 12, y + 6, BOWL.x, y + 18, BOWL.x + 12, y + 6], O, 5);
    }
    p.text('撈到就倒進碗裡', 556, 460, 15);
    if (!s.down || s.hold) net();
  },
});
