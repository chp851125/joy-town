import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { GOAL, LEFT, PAD, PUCK, RIGHT, foes, rules, type State } from './logic';

export const tall = true;
const pad = (p: Pen, x: number, y: number, color: string, dark: string) => {
  p.ball(x, y + 4, PAD, '#5b3a4840', 0);
  p.ball(x, y, PAD - 1.5, color, 4);
  p.ball(x, y, PAD * 0.68, dark, 3);
  p.ball(x, y - 3, PAD * 0.42, color, 3);
  p.oval(x - 5, y - 8, 5, 3, '#ffffffb0', 0);
};
export default tray<State, 'a' | 'b' | 'c'>(rules, {
  bg: '#4f4a8a',
  panel: '#cfc3f2',
  art: { a: guests[4]!, b: guests[3]!, c: guests[0]! },
  half: 60,
  info: (s) => [['你', s.mine], [foes[s.stage]!.name, s.yours]],
  status: (s) => `先進五球，第 ${s.stage + 1} 位對手是${foes[s.stage]!.name}`,
  end: (s) => (s.won ? ['冰上霸主', '三位都打贏了。橘貓假裝在看別的地方。'] : ['比賽結束', `輸給${foes[s.stage]!.name}。冰球說它盡力了。`]),
  extra(p, s, art) {
    const mood = s.shake > 0 ? Math.sin(s.shake * 40) * 0.15 : 0;
    art[(['a', 'b', 'c'] as const)[s.stage]!](0, -16, 1.25, mood);
    p.label(`${s.mine}：${s.yours}`, 0, 52, 34);
  },
  draw(p, s) {
    p.box(LEFT - 16, -20, RIGHT - LEFT + 32, 520, 30, '#ff8fab', 5);
    p.box(LEFT, 6, RIGHT - LEFT, 468, 34, '#f2fbff', 4);
    p.line([LEFT, 240, RIGHT, 240], '#ff8fab', 6);
    p.arc(240, 240, 56, 0, 6.3, '#ff8fab', 5);
    p.arc(240, 6, GOAL + 8, 0, Math.PI, '#8fc7ff', 5);
    p.arc(240, 474, GOAL + 8, Math.PI, 0, '#8fc7ff', 5);
    for (let x = 0; x < 9; x++) for (let y = 0; y < 11; y++) p.ball(80 + x * 40, 40 + y * 40, 1.8, '#cfe3f2', 0);
    p.box(240 - GOAL, -10, GOAL * 2, 20, 6, O, 0);
    p.box(240 - GOAL, 470, GOAL * 2, 20, 6, O, 0);
    p.ball(s.puck.x, s.puck.y + 3, PUCK, '#5b3a4840', 0);
    p.ball(s.puck.x, s.puck.y, PUCK - 1.5, '#ffd23f', 4);
    p.ball(s.puck.x, s.puck.y, PUCK * 0.55, '#ffe88f', 2.5);
    pad(p, s.foe.x, s.foe.y, '#7ddc9a', '#4fae74');
    pad(p, s.me.x, s.me.y, '#ff7f96', '#d9506a');
  },
});
