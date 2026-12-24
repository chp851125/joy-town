import { hurt, type Basic, type Cue, type Side } from '../../game-kit/quick';
import { int, pick, shuffle, type Random } from '../../game-kit/random';

/** 二選一搶答。對手慢慢伸手按鈴，要比他先按對。 */
export interface Question { text: string; options: [string, string]; right: 0 | 1 }
/** 題目、對的、錯的 */
export const facts: [string, string, string][] = [
  ['一天有幾個小時？', '24', '12'], ['蜘蛛有幾隻腳？', '8', '6'], ['昆蟲有幾隻腳？', '6', '8'], ['彩虹最外圈是？', '紅色', '紫色'],
  ['企鵝會飛嗎？', '不會', '會'], ['番茄放久會變？', '軟', '亮'], ['冰塊會浮在水上嗎？', '會', '不會'], ['太陽從哪邊出來？', '東邊', '西邊'],
  ['閏年有幾天？', '366', '365'], ['一打是幾個？', '12', '10'], ['章魚有幾隻腳？', '8', '10'], ['水在幾度結冰？', '0 度', '10 度'],
  ['豆腐是什麼做的？', '黃豆', '牛奶'], ['哪個比較重？', '一公斤', '一百公克'], ['蝙蝠是鳥嗎？', '不是', '是'], ['鯨魚是魚嗎？', '不是', '是'],
  ['吐司是什麼做的？', '麵粉', '米'], ['麻糬是什麼做的？', '糯米', '麵粉'], ['五邊形有幾個角？', '5', '4'], ['半小時是幾分鐘？', '30', '50'],
  ['台灣最高的山是？', '玉山', '陽明山'], ['蜂蜜是誰做的？', '蜜蜂', '蝴蝶'], ['蝌蚪長大變成？', '青蛙', '魚'], ['西洋棋盤有幾格？', '64', '81'],
  ['熊貓愛吃？', '竹子', '蘿蔔'], ['一公尺是幾公分？', '100', '10'], ['紅加黃是？', '橘色', '綠色'], ['藍加黃是？', '綠色', '紫色'],
  ['月亮會自己發光嗎？', '不會', '會'], ['十二生肖第一個是？', '鼠', '牛'], ['冬至要吃？', '湯圓', '粽子'], ['端午節要吃？', '粽子', '月餅'],
];
export const make = (level: number, random: Random): Question => {
  let text: string, good: string, wrong: string;
  const roll = random();
  if (roll < 0.45) [text, good, wrong] = pick(facts, random);
  else if (roll < 0.75) {
    const [a, b] = [int(2, 9 + level, random), int(2, 9 + level, random)];
    text = `${a} ＋ ${b} ＝？`;
    good = String(a + b);
    wrong = String(a + b + pick([-2, -1, 1, 2, 10], random));
  } else if (roll < 0.9) {
    const [a, b] = [int(2, 9, random), int(2, 9, random)];
    text = `${a} × ${b} ＝？`;
    good = String(a * b);
    wrong = String(a * b + pick([-a, a, 1, 2], random));
  } else {
    const a = int(10, 99, random);
    text = '哪個比較大？';
    wrong = String(a);
    good = String(a + int(1, 20, random));
  }
  const options = shuffle([good, wrong], random) as [string, string];
  return { text, options, right: options[0] === good ? 0 : 1 };
};
export interface State extends Basic { hearts: number; q: Question; t: number; limit: number; rest: number; last: '' | 'right' | 'wrong' }
const limitOf = (score: number) => Math.max(1.6, 5 - score * 0.11);
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, q: make(0, random), t: 0, limit: limitOf(0), rest: 0, last: '' });
const settle = (s: State, ok: boolean) => {
  s.rest = 0.7;
  s.last = ok ? 'right' : 'wrong';
  ok ? s.score++ : hurt(s);
};
export const press = (s: State, side: Side): Cue[] => {
  if (!side || s.rest) return [];
  const ok = s.q.right === (side < 0 ? 0 : 1);
  settle(s, ok);
  return [ok ? ['good', '答對', 320 + side * 150, 330] : ['bad', '答錯', 320 + side * 150, 330]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  if (s.rest) {
    if ((s.rest -= dt) <= 0) Object.assign(s, { rest: 0, t: 0, q: make(s.score, random), limit: limitOf(s.score), last: '' });
    return [];
  }
  if ((s.t += dt) < s.limit) return [];
  settle(s, false);
  return [['bad', '被搶先了', 320, 200]];
};
