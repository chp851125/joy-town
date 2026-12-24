import { clamp } from '../../game-kit/pen';
import type { Basic, Cue, Input } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 削蘋果皮。水果自己轉，把刀子跟好綠色的帶子，皮就不會斷。 */
export const fruits = [{ name: '蘋果', skin: '#ff5d5d', meat: '#fff3d0' }, { name: '水梨', skin: '#d9c04a', meat: '#fffbe6' }, { name: '柿子', skin: '#ff8f3c', meat: '#ffc27a' }, { name: '火龍果', skin: '#ff5da2', meat: '#fff' }];
export const TOP = 96;
export const BOTTOM = 350;
export interface State extends Basic { fruit: number; done: number; knife: number; want: number; run: number; best: number; breaks: number; off: number; drift: number; wait: number; cuts: number[]; clock: number; held: boolean }
export const create = (random: Random): State => ({ score: 0, over: false, fruit: 0, done: 0, knife: 0, want: 0, run: 0, best: 0, breaks: 0, off: 0, drift: random() * 6, wait: 0, cuts: [], clock: 0, held: false });
/** 帶子的一半寬度，越後面的水果越窄 */
export const width = (s: State) => 26 - s.fruit * 3;
export const yOf = (done: number) => TOP + (BOTTOM - TOP) * done;
export const step = (s: State, dt: number, _random: Random, input: Input): Cue[] => {
  if (s.wait > 0) {
    if ((s.wait -= dt) > 0) return [];
    if (s.fruit + 1 >= fruits.length) {
      s.over = true;
      return [];
    }
    s.fruit++;
    Object.assign(s, { done: 0, run: 0, breaks: 0, off: 0, cuts: [] });
    return [];
  }
  s.clock += dt;
  s.held = input.hold;
  const base = yOf(s.done);
  /* 果皮會高高低低，刀子要跟著上下 */
  s.want = base + Math.sin(s.clock * (1.3 + s.fruit * 0.2) + s.drift) * (20 + s.fruit * 5) * Math.min(1, s.done * 8);
  s.knife += (clamp(input.y, TOP - 40, BOTTOM + 40) - s.knife) * Math.min(1, dt * 14);
  if (!s.held) return [];
  s.off = Math.abs(s.knife - s.want);
  if (s.off > width(s) * 1.35) {
    if (s.run <= 0.02) {
      s.run = 0;
      return [];
    }
    s.run = 0;
    s.breaks++;
    s.cuts.push(s.done);
    return [['bad', '皮斷了', 470, s.want]];
  }
  const speed = dt * (0.075 + s.fruit * 0.006) * (s.off < width(s) * 0.6 ? 1.15 : 0.8);
  s.done += speed;
  s.run += speed;
  s.best = Math.max(s.best, s.run);
  if (s.done < 1) return [];
  s.done = 1;
  const points = Math.max(20, 100 - s.breaks * 15);
  s.score += points;
  s.wait = 2;
  return [['great', s.breaks ? `削好了 +${points}` : `一條到底！+${points}`, 320, 60]];
};
