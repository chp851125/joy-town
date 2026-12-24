import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';

/** 強化菜刀：越強化越值錢，也越容易碎。一天只能敲五十下，打烊時看賺多少。 */
export const names = ['生鏽的菜刀', '普通菜刀', '磨過的菜刀', '阿嬤的菜刀', '辦桌用菜刀', '會反光的菜刀', '很吵的菜刀', '切番茄不流汁', '切洋蔥不流淚', '骨頭也怕它', '發光的菜刀', '會自己擦乾', '冒著冷氣的刀', '火烤兩用刀', '打雷做的菜刀', '月亮磨的刀', '切得開尷尬', '切得開星期一', '龍都想要的刀', '切開時間的刀', '傳說中的菜刀'];
export const [TOP, SWINGS, START] = [20, 50, 600];
export const value = (level: number) => (level ? Math.round((45 * 1.58 ** level) / 10) * 10 : 0);
export const cost = (level: number) => Math.round((20 + value(level) * 0.09) / 10) * 10;
export const charm = (level: number) => Math.round((80 + value(level) * 0.3) / 10) * 10;
/** 成功機率，敲在金色那段再多 8% */
export const chance = (level: number) => Math.max(0.2, 0.96 - level * 0.04);
export const BONUS = 0.08;
/** 失敗時碎掉的機率；五級以前不會退、八級以前不會碎 */
export const crack = (level: number) => (level < 8 ? 0 : 0.35 + (level - 8) * 0.02);
export type Result = 'up' | 'stay' | 'down' | 'break' | 'saved' | 'sold';
export interface State {
  score: number; over: boolean; gold: number; level: number; left: number; best: number; safe: boolean; mode: 'idle' | 'swing' | 'show' | 'end'; t: number; time: number; sweet: boolean; last: Result; sold: number; broken: number;
}
/** 指針在力道條上的位置 0 到 1，中間是金色 */
export const needle = (s: State) => 0.5 + Math.sin(s.time * (3.4 + s.level * 0.16)) * 0.5;
export const inGold = (s: State) => Math.abs(needle(s) - 0.5) < 0.09;
const worth = (s: State) => s.gold + value(s.level);
const refresh = (s: State) => void (s.score = worth(s));
export const rules: TrayRules<State> = {
  create: () => ({ score: START, over: false, gold: START, level: 0, left: SWINGS, best: 0, safe: false, mode: 'idle', t: 0, time: 0, sweet: false, last: 'stay', sold: 0, broken: 0 }),
  choose(s, tool) {
    if (s.mode === 'swing' || s.mode === 'end') return [];
    if (tool === 0) {
      if (s.gold < cost(s.level)) return [['bad', '錢不夠了，先賣掉吧', 240, 150]];
      s.gold -= cost(s.level);
      s.left--;
      s.sweet = inGold(s);
      Object.assign(s, { mode: 'swing', t: 0.55 });
      refresh(s);
      return s.sweet ? [['good', '敲得好', 240, 380]] : [];
    }
    if (tool === 1) {
      if (!s.level) return [['bad', '沒人要買這把', 240, 150]];
      const won = value(s.level);
      s.gold += won;
      s.sold++;
      Object.assign(s, { level: 0, mode: 'show', t: 0.6, last: 'sold' });
      refresh(s);
      return [['good', `賣了 ${won} 元`, 240, 150]];
    }
    if (s.safe) {
      s.safe = false;
      s.gold += charm(s.level);
    } else if (s.gold >= charm(s.level) + cost(s.level)) {
      s.safe = true;
      s.gold -= charm(s.level);
    } else return [['bad', '買不起護身符', 240, 150]];
    refresh(s);
    return [];
  },
  space: (s, random) => rules.choose!(s, 0, random),
  step(s, dt, random) {
    s.time += dt;
    if (s.mode === 'idle' || (s.t -= dt) > 0) return [];
    if (s.mode === 'end') {
      s.over = true;
      return [];
    }
    if (s.mode === 'show') {
      s.mode = 'idle';
      const stuck = s.gold < cost(0) && !s.level;
      if (s.left > 0 && s.level < TOP && !stuck) return [];
      Object.assign(s, { mode: 'end', t: 0.8 });
      return [];
    }
    const cues: Cue[] = [];
    const at = s.level;
    if (random() < chance(at) + (s.sweet ? BONUS : 0)) {
      s.level++;
      s.best = Math.max(s.best, s.level);
      s.last = 'up';
      cues.push([s.level >= 10 ? 'great' : 'good', s.level >= TOP ? '傳說誕生了！' : `+${s.level} 成功！`, 240, 150]);
    } else if (at < 5) (s.last = 'stay'), cues.push(['bad', '沒有變化', 240, 150]);
    else if (s.safe) (s.last = 'saved'), cues.push(['pop', '護身符擋下來了', 240, 150]);
    else if (random() < crack(at)) {
      Object.assign(s, { last: 'break', level: 0, broken: s.broken + 1 });
      cues.push(['splash', '碎掉了……', 240, 150]);
    } else {
      s.level--;
      s.last = 'down';
      cues.push(['bad', `退回 +${s.level}`, 240, 150]);
    }
    s.safe = false;
    Object.assign(s, { mode: 'show', t: s.last === 'break' ? 1 : 0.45 });
    refresh(s);
    return cues;
  },
};
