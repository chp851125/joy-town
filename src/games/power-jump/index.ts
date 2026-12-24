import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { FULL, GROUND, blockX, rules, type Block, type State } from './logic';

export const tall = true;
/** 五種點心台座，上緣是 y = 0 */
const stand = (p: Pen, b: Block, squash: number) => {
  const { w } = b;
  p.ctx.scale(1, 1 - squash * 0.12);
  if (b.kind === 0) {
    p.box(-w / 2, 0, w, 40, 14, '#ffb3c4', 4);
    p.box(-w / 2 + 6, 40, w - 12, 160, 6, '#ffe3ea', 4);
    for (let x = -w / 2 + 20; x < w / 2 - 10; x += 22) p.line([x, 50, x, 190], '#ffc9d6', 4);
  } else if (b.kind === 1) {
    p.poly([-w / 2 + 6, 6, w / 2 - 6, 6, w / 2 + 6, 200, -w / 2 - 6, 200], '#ffe27a', 4);
    p.box(-w / 2, 0, w, 24, 11, '#b0713f', 4);
    for (const x of [-0.3, 0.1, 0.34]) p.oval(x * w, 24, 6, 13, '#b0713f', 0);
  } else if (b.kind === 2) {
    for (let i = 4; i >= 0; i--) p.box(-w / 2 + (i % 2) * 3, i * 42, w - (i % 2) * 6, 42, 14, i % 2 ? '#fff6e6' : '#c9a0f5', 4);
  } else if (b.kind === 3) {
    p.box(-w / 2 + 8, 14, w - 16, 190, 4, '#e8b67a', 4);
    for (let y = 40; y < 200; y += 30) p.line([-w / 2 + 14, y, w / 2 - 14, y - 12], '#c98f5a', 3.5);
    p.box(-w / 2, 0, w, 24, 12, '#7ddc9a', 4);
  } else {
    p.box(-w / 2, 0, w, 210, 12, '#8fdcec', 4);
    p.box(-w / 2, 0, w, 20, 10, '#fff', 4);
    p.star(0, 70, Math.min(20, w / 4), '#fff', 0);
  }
  p.oval(0, 9, 9, 4, '#ffffffc0', 0);
};
export default tray<State, 'frog'>(rules, {
  bg: '#c9ecff',
  panel: '#d9f2c9',
  art: { frog: guests[3]! },
  half: 60,
  info: (s) => [['跳了', s.jumps], ['連中', s.combo], ['機會', heartText(s.hearts)]],
  bar: (s) => (s.mode === 'hold' ? s.charge / FULL : 0),
  status: (s) => (s.mode === 'hold' ? '放開就跳' : '按住蓄力，按越久跳越遠'),
  end: (s) => [s.jumps >= 30 ? '跳跳大師' : '濕答答', `跳了 ${s.jumps} 個台座，最多連中 ${s.best} 次正中央。`],
  extra(p, s) {
    const k = s.mode === 'hold' ? s.charge / FULL : 0;
    p.arc(0, 8, 52, Math.PI * 0.8, Math.PI * 2.2, '#fff', 18);
    if (k > 0.01) p.arc(0, 8, 52, Math.PI * 0.8, Math.PI * (0.8 + k * 1.4), k > 0.8 ? '#ff6f86' : k > 0.45 ? '#ffd23f' : '#7ddc9a', 14);
    p.label('力道', 0, 8, 22);
  },
  draw(p, s, _hand, clock, art) {
    for (let i = 0; i < 5; i++) {
      const x = ((((i * 150 - s.camera * 0.3) % 750) + 750) % 750) - 120;
      p.oval(x, 70 + (i % 3) * 38, 46, 15, '#fff', 0);
      p.oval(x + 8, 58 + (i % 3) * 38, 24, 16, '#fff', 0);
    }
    for (let i = 0; i < 7; i++) {
      const x = ((((i * 120 - s.camera * 0.6) % 840) + 840) % 840) - 160;
      p.poly([x, 440, x + 80, 270 + (i % 3) * 30, x + 160, 440], '#b5e0c0', 0);
    }
    const water = () => {
      p.box(-10, 430, 500, 60, 0, '#6fc9f5', 0);
      for (let i = 0; i < 9; i++) {
        const x = ((((i * 64 - s.camera + clock * 14) % 576) + 576) % 576) - 48;
        p.arc(x, 432, 32, 0.15, Math.PI - 0.15, '#eafaff', 5);
      }
    };
    const top = (b: Block) => GROUND + b.up;
    s.blocks.forEach((b, i) => p.at(blockX(b, s.time) - s.camera, top(b), () => stand(p, b, i === 0 ? (s.mode === 'hold' ? s.charge / FULL : s.land) : 0)));
    const [a, b] = [s.blocks[0]!, s.blocks[1]!];
    let y = top(a);
    let [tilt, sx, sy] = [0, 1, 1];
    if (s.mode === 'fly') {
      y += (top(b) - top(a)) * s.t - Math.sin(Math.min(1, s.t) * Math.PI) * 120;
      tilt = s.t * Math.PI * 2;
    } else if (s.mode === 'drop') {
      y = Math.min(500, top(b) + s.t * s.t * 260);
      tilt = s.t * 2;
    } else if (s.mode === 'hold') [sx, sy] = [1 + (s.charge / FULL) * 0.22, 1 - (s.charge / FULL) * 0.36];
    else if (s.land > 0) [sx, sy] = [1 + s.land * 0.6, 1 - s.land];
    const size = 0.72;
    if (y < 470) art.frog(s.x - s.camera, y - 30 * size * sy - 2, size, tilt, sx, sy);
    if (s.mode === 'drop' && s.t > 0.75) for (let i = 0; i < 5; i++) p.ball(s.x - s.camera + (i - 2) * 16, 428 - Math.sin(Math.min(1, (s.t - 0.75) * 1.6) * Math.PI) * (34 - Math.abs(i - 2) * 8), 5, '#eafaff', 2.5);
    water();
  },
});
