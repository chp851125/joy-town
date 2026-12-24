import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';

/** 青蛙合唱團：記住青蛙叫的順序照著點，每輪多一聲，唱到第七聲多來兩隻。 */
export const frogs = [[130, 150], [350, 150], [130, 350], [350, 350], [240, 60], [240, 440]] as const;
export interface State { score: number; over: boolean; song: number[]; at: number; mode: 'show' | 'copy' | 'wait'; t: number; lit: number; glow: number; hearts: number }
export const voices = ['tap', 'pop', 'jump', 'splash', 'good', 'great'] as const;
export const members = (s: State) => (s.song.length > 6 ? 6 : 4);
export const pace = (s: State) => Math.max(0.3, 0.68 - s.song.length * 0.025);
export const frogAt = (s: State, at: Spot) => frogs.findIndex(([x, y], i) => i < members(s) && Math.hypot(at.x - x, at.y - y) < 72);
const sing = (s: State, i: number): Cue[] => {
  Object.assign(s, { lit: i, glow: 0.26 });
  return [[voices[i]!]];
};
const croak = (s: State, i: number): Cue[] => {
  if (s.mode !== 'copy' || i < 0 || i >= members(s)) return [];
  if (i !== s.song[s.at]) {
    s.hearts--;
    Object.assign(s, { lit: s.song[s.at]!, glow: 0.8, at: 0, mode: 'wait', t: 1.3 });
    if (s.hearts <= 0) s.over = true;
    return [['bad', '呱？', frogs[i]![0], frogs[i]![1]]];
  }
  s.at++;
  s.score += 5;
  const out = sing(s, i);
  if (s.at < s.song.length) return out;
  s.score += s.song.length * 5;
  Object.assign(s, { at: -1, mode: 'wait', t: 0.9 });
  return [...out, ['good', `${s.song.length} 聲全對`, 240, 250]];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, song: [0, 0].map(() => Math.floor(random() * 4)), at: 0, mode: 'wait', t: 0.8, lit: -1, glow: 0, hearts: 3 }),
  down: (s, at) => croak(s, frogAt(s, at)),
  step(s, dt, random) {
    s.glow -= dt;
    if (s.glow <= 0) s.lit = -1;
    if (s.mode === 'copy' || (s.t -= dt) > 0) return [];
    if (s.mode === 'wait') {
      if (s.at < 0) s.song.push(Math.floor(random() * (s.song.length > 5 ? 6 : 4)));
      Object.assign(s, { mode: 'show', at: 0, t: 0.1 });
      return [];
    }
    if (s.at >= s.song.length) {
      Object.assign(s, { mode: 'copy', at: 0 });
      return [];
    }
    s.t = pace(s);
    return sing(s, s.song[s.at++]!);
  },
};
