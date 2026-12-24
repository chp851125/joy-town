import type { Cue, Spot } from '../../game-kit/quick';
import { shuffle, type Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 翻牌配對：翻兩張，一樣就收走。四關越來越多張，翻錯太多次就結束。 */
export const LEVELS = [{ w: 3, h: 4, miss: 9 }, { w: 4, h: 4, miss: 13 }, { w: 4, h: 5, miss: 18 }, { w: 5, h: 6, miss: 30 }];
export interface State { score: number; over: boolean; level: number; cards: number[]; gone: boolean[]; open: number[]; miss: number; wait: number; peek: number; combo: number }
const deal = (level: number, random: Random) => {
  const { w, h, miss } = LEVELS[level]!;
  const kinds = shuffle(Array.from({ length: 16 }, (_, i) => i), random).slice(0, (w * h) / 2);
  return { level, cards: shuffle([...kinds, ...kinds], random), gone: Array<boolean>(w * h).fill(false), open: [] as number[], miss, wait: 0, peek: 1.6, combo: 0 };
};
export const spot = (level: number, i: number) => {
  const { w, h } = LEVELS[level]!;
  const [cw, ch] = [Math.min(100, 456 / w - 8), Math.min(112, 460 / h - 8)];
  return { x: 240 - (w * (cw + 8) - 8) / 2 + (i % w) * (cw + 8), y: 240 - (h * (ch + 8) - 8) / 2 + Math.floor(i / w) * (ch + 8), w: cw, h: ch };
};
export const cardAt = (s: State, at: Spot) => s.cards.findIndex((_, i) => { const b = spot(s.level, i); return at.x >= b.x - 3 && at.x <= b.x + b.w + 3 && at.y >= b.y - 3 && at.y <= b.y + b.h + 3; });
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, ...deal(0, random) }),
  down(s, at) {
    const i = cardAt(s, at);
    if (s.wait > 0 || s.peek > 0 || i < 0 || s.gone[i] || s.open.includes(i)) return [];
    s.open.push(i);
    if (s.open.length < 2) return [['tap']];
    const [a, b] = s.open as [number, number];
    if (s.cards[a] === s.cards[b]) {
      s.gone[a] = s.gone[b] = true;
      s.open = [];
      s.combo++;
      const won = 10 * s.combo;
      s.score += won;
      if (s.gone.every(Boolean)) {
        s.score += s.miss * 10;
        s.wait = 1.3;
      }
      return [[s.combo > 1 ? 'great' : 'good', `+${won}`, at.x, at.y]];
    }
    s.combo = 0;
    s.miss--;
    s.wait = 0.8;
    return [['pop']];
  },
  step(s, dt, random): Cue[] {
    s.peek = Math.max(0, s.peek - dt);
    if (s.wait <= 0 || (s.wait -= dt) > 0) return [];
    if (s.gone.every(Boolean)) {
      if (s.level + 1 >= LEVELS.length) s.over = true;
      else Object.assign(s, deal(s.level + 1, random));
      return [];
    }
    s.open = [];
    if (s.miss <= 0) s.over = true;
    return [];
  },
};
