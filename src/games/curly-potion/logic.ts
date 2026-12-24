import type { Basic, Cue, Side, Spot } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 魔藥鍋。五種材料放三種進去煮，喝下去會變成別的樣子，收集全部十種。 */
export const things = [{ name: '彩虹糖', color: '#ff9fb8' }, { name: '月光草', color: '#a9d8f5' }, { name: '辣椒粉', color: '#ff6b5c' }, { name: '蜂蜜', color: '#ffd23f' }, { name: '青蛙汽水', color: '#8fd07a' }];
export interface Form { mix: [number, number, number]; name: string; text: string }
export const forms: Form[] = [
  { mix: [0, 1, 2], name: '獨角捲捲', text: '額頭有點重' }, { mix: [0, 1, 3], name: '雲朵捲捲', text: '踩不到地板了' },
  { mix: [0, 1, 4], name: '人魚捲捲', text: '毛濕了會很重' }, { mix: [0, 2, 3], name: '獅子捲捲', text: '吼。咩。' },
  { mix: [0, 2, 4], name: '蝴蝶捲捲', text: '飛三秒就累了' }, { mix: [0, 3, 4], name: '仙人掌捲捲', text: '不能抱了' },
  { mix: [1, 2, 3], name: '太陽捲捲', text: '自己照亮自己' }, { mix: [1, 2, 4], name: '小惡魔捲捲', text: '只會搶人家的布丁' },
  { mix: [1, 3, 4], name: '蜜蜂捲捲', text: '嗡嗡咩' }, { mix: [2, 3, 4], name: '恐龍捲捲', text: '尾巴一直掃到鍋子' },
];
export const [POT_X, POT_Y] = [180, 250];
export const shelf = things.map((_, i) => ({ x: 24 + i * 119, y: 372, w: 112, h: 92 }));
export const cook = { x: 252, y: 306, w: 110, h: 50 };
export interface State extends Basic { mix: number[]; found: number[]; form: number; t: number; phase: 'mix' | 'boil' | 'show'; brews: number }
export const create = (_: Random): State => ({ score: 0, over: false, mix: [], found: [], form: -1, t: 0, phase: 'mix', brews: 0 });
const brew = (s: State): Cue[] => {
  if (s.mix.length < 3) return [['bad', '要放三種', POT_X, 170]];
  s.phase = 'boil';
  s.t = 1.3;
  s.brews++;
  return [['splash']];
};
export const digit = (s: State, n: number): Cue[] => {
  if (s.phase === 'boil') return [];
  if (s.phase === 'show') Object.assign(s, { phase: 'mix', mix: [], form: -1 });
  if (n === 6) return brew(s);
  if (n > 5) return [];
  const i = s.mix.indexOf(n - 1);
  if (i >= 0) s.mix.splice(i, 1);
  else if (s.mix.length < 3) s.mix.push(n - 1);
  else return [['bad', '鍋子滿了', POT_X, 170]];
  return [['tap']];
};
export const press = (s: State, side: Side, _: Random, at?: Spot): Cue[] => {
  if (!at) return side ? [] : digit(s, 6);
  if (at.x > cook.x && at.x < cook.x + cook.w && at.y > cook.y && at.y < cook.y + cook.h) return digit(s, 6);
  const i = shelf.findIndex((b) => at.x > b.x && at.x < b.x + b.w && at.y > b.y);
  return i < 0 ? [] : digit(s, i + 1);
};
export const step = (s: State, dt: number): Cue[] => {
  if (s.phase === 'mix') return [];
  s.t -= dt;
  if (s.phase === 'show') {
    if (s.found.length === forms.length && s.t < 0) s.over = true;
    return [];
  }
  if (s.t > 0) return [];
  const key = [...s.mix].sort().join();
  s.form = forms.findIndex((f) => f.mix.join() === key);
  s.phase = 'show';
  s.t = 2.5;
  if (s.found.includes(s.form)) return [['pop', '這個變過了', 480, 90]];
  s.found.push(s.form);
  s.score += Math.max(20, 100 - (s.brews - s.found.length) * 10);
  return [['great', '新的樣子！', 480, 90]];
};
