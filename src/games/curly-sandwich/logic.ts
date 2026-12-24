import { hitAt, hurt, row, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 三明治。訂單只給看一下，記住順序，由下往上疊。忘了可以再看，但會花時間。 */
export const fillings = ['生菜', '番茄', '起司', '火腿', '煎蛋', '小黃瓜', '鮪魚', '草莓'];
export const buttons = [...row(4, 356, 54), ...row(4, 418, 54)];
export const CARD = { x: 26, y: 24, w: 170, h: 250 };
export const TIME = 90;
export interface State extends Basic { hearts: number; time: number; want: number[]; got: number[]; look: number; made: number; wait: number; peeks: number }
const order = (s: State, random: Random) => {
  const size = Math.min(6, 3 + Math.floor(s.made / 2));
  s.want = shuffle(fillings.map((_, i) => i), random).slice(0, Math.max(3, size - int(0, 1, random)));
  s.got = [];
  s.look = 1 + s.want.length * 0.45;
  return s;
};
export const create = (random: Random): State => order({ score: 0, over: false, hearts: 3, time: TIME, want: [], got: [], look: 0, made: 0, wait: 0, peeks: 0 }, random);
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if (s.wait > 0) {
    if ((s.wait -= dt) <= 0) order(s, random);
    return [];
  }
  s.look = Math.max(0, s.look - dt);
  return [];
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 8 || s.wait > 0) return [];
  s.look = 0;
  if (s.want[s.got.length] !== n - 1) {
    hurt(s);
    return [['bad', '不是這個', 400, 120]];
  }
  s.got.push(n - 1);
  if (s.got.length < s.want.length) return [['tap']];
  s.made++;
  const points = s.want.length * 5;
  s.score += points;
  s.wait = 0.8;
  return [['great', `完成 +${points}`, 400, 110]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = hitAt(buttons, at);
  if (i >= 0) return digit(s, i + 1);
  /* 空白鍵或點卡片：再看一次，扣兩秒 */
  if ((at && hitAt([CARD], at) < 0) || s.look > 0 || s.wait > 0) return [];
  s.look = 1.2;
  s.time = Math.max(0, s.time - 2);
  s.peeks++;
  return [['tap', '再看一次 -2 秒', 130, 300]];
};
