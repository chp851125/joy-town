import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText } from '../../game-kit/quick';
import { tray } from '../../game-kit/tray';
import { BIG, SMALL, edible, rules, stages, type State } from './logic';

export const tall = true;
const colors = [['#ffb35c', '#fff'], ['#7fd6c4', '#ffe27a'], ['#c9a0f5', '#ffd9f0'], ['#8fb8ff', '#e0f0ff'], ['#a0c96a', '#f2ffd0']];
/** 半徑 20、頭朝右的魚 */
const fish = (p: Pen, body: string, stripe: string, kind: number, open: number, clock: number, angry = false) => {
  const wag = Math.sin(clock * 9) * 4;
  if (kind === 2) p.poly([-14, 0, -34, -16 + wag, -28, wag, -34, 16 + wag], body, 3);
  else p.poly([-14, 0, -32, -13 + wag, -32, 13 + wag], body, 3);
  if (kind === 3) p.poly([-6, -14, 4, -30, 12, -12], body, 3);
  else p.oval(-2, -16, 10, 7, stripe, 3);
  p.oval(0, 0, kind === 1 ? 20 : 23, kind === 1 ? 18 : 15, body, 3);
  if (kind === 0 || kind === 4) for (const x of [-8, 1]) p.line([x, -9, x - 2, 9], stripe, 4.5);
  else p.oval(-1, 7, 13, 5, stripe, 0);
  p.poly([-4, 5, -12, 12 + wag * 0.5, 2, 10], stripe, 2.5);
  p.ball(11, -4, 4.6, '#fff', 2);
  p.ball(12.4, -4, 2.2, O, 0);
  if (angry) p.line([7, -11, 15, -8], O, 2.6);
  if (open > 0) p.poly([14, 3, 25, -2 - open * 5, 25, 7 + open * 5], '#8a3a50', 2);
  else p.line([15, 5, 20, 4], O, 2.4);
};
export default tray<State>(rules, {
  bg: '#7fd0ee',
  panel: '#bfe9f2',
  info: (s) => [['在哪裡', stages[s.stage]!], ['吃了', s.eaten], ['機會', heartText(s.hearts)]],
  bar: (s) => (s.r - SMALL) / (BIG - SMALL),
  status: (s) => (s.stun > 0 ? '被水母電到，動不太了' : '吃比自己小的，躲比自己大的'),
  end: (s) => (s.won ? ['海裡最大', `吃了 ${s.eaten} 條，整片海都認識你了。`] : ['變成別人的晚餐', `在${stages[s.stage]!}吃了 ${s.eaten} 條。大魚說謝謝招待。`]),
  extra(p, s) {
    /* 現在跟旁邊比起來多大 */
    p.box(-62, -34, 124, 68, 18, '#e8f9ff', 4);
    p.at(0, 0, () => fish(p, '#ff8f6b', '#fff', 0, 0, 0), 0.7 + ((s.r - SMALL) / (BIG - SMALL)) * 1);
    p.label('長滿就換地方', 0, 56, 17);
  },
  draw(p, s, _hand, clock) {
    const deep = ['#9be0f2', '#7fd0ee', '#69bfe6', '#5aa9dd', '#4a8fce'][s.stage]!;
    p.box(-5, -5, 490, 490, 0, deep, 0);
    for (let i = 0; i < 5; i++) p.poly([i * 110 - 20, -5, i * 110 + 34, -5, i * 110 - 50 + Math.sin(clock * 0.5 + i) * 18, 490, i * 110 - 150, 490], '#ffffff1c', 0);
    p.oval(120, 486, 220, 26, '#f2dca8', 0);
    p.oval(400, 488, 190, 34, '#f2dca8', 0);
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 56;
      const w = Math.sin(clock * 1.4 + i) * 8;
      p.line([x, 480, x + 3, 460 - (i % 3) * 12, x + w, 438 - (i % 3) * 18], ['#5fbf8a', '#ff9fb0', '#4aa87a'][i % 3]!, 8);
    }
    for (let i = 0; i < 12; i++) p.arc((i * 83) % 480, 480 - ((clock * (22 + i * 3) + i * 90) % 500), 3 + (i % 3) * 2, 0, 6.3, '#ffffff90', 2);
    for (const e of s.extras) p.at(e.x, e.y, () => {
      if (e.kind === 'jelly') {
        for (const x of [-10, -3, 4, 11]) p.line([x, 4, x + Math.sin(clock * 5 + x) * 4, 16, x, 27], '#e0a0ff', 3.5);
        p.poly([-18, 5, -16, -9, -7, -17, 7, -17, 16, -9, 18, 5], '#f0c9ff', 3);
        p.face(0, -5, 0.7, 'flat');
      } else {
        p.arc(0, 0, 11, 0.4, 4.6, O, 12);
        p.arc(0, 0, 11, 0.4, 4.6, '#ffd23f', 7);
        p.line([10, 6, 17, 2], '#ff9f4a', 4);
        p.ball(-2, -11, 2, O, 0);
      }
    });
    for (const f of [...s.fish].sort((a, b) => a.r - b.r)) {
      const [body, stripe] = colors[f.kind]!;
      const small = edible(s, f);
      p.at(f.x, f.y, () => { p.ctx.scale(Math.sign(f.vx), 1); fish(p, body!, stripe!, f.kind, small ? 0 : 0.6 + Math.sin(clock * 4 + f.wave) * 0.4, clock + f.wave, !small); }, f.r / 20);
    }
    if (s.safe <= 0 || Math.sin(clock * 22) > -0.3) {
      const near = s.fish.some((f) => edible(s, f) && Math.hypot(f.x - s.x, f.y - s.y) < s.r * 2.6);
      p.at(s.x, s.y, () => { p.ctx.scale(s.face, 1); fish(p, s.stun > 0 ? '#e8d0ff' : '#ff8f6b', '#fff', 0, s.chew > 0 ? 0 : near ? 1 : 0, clock * (s.stun > 0 ? 0.3 : 1.4)); }, (s.r / 20) * (1 + s.zoom));
    }
  },
});
