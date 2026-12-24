import { hurt, type Basic, type Cue, type Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 敲釘子。按住舉鎚，力道條來回跑，放開就敲下去。一根釘子最多敲三下。 */
export const HITS = 3;
export const NAILS = 10;
export interface State extends Basic { hearts: number; nail: number; deep: number; hits: number; up: boolean; t: number; power: number; swing: number; wait: number; hard: number; best: number; zone: number }
const fresh = (s: State, random: Random) => {
  s.nail++;
  s.deep = 0;
  s.hits = 0;
  s.hard = Math.min(1, s.nail / NAILS);
  s.zone = 0.6 + random() * 0.3;
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, nail: 0, deep: 0, hits: 0, up: false, t: 0, power: 0, swing: 0, wait: 0, hard: 0, best: 0, zone: 0.8 };
  fresh(s, random);
  return s;
};
/** 極佳區的一半寬度 */
export const width = (s: State) => 0.085 - s.hard * 0.035;
export const press = (s: State, _side: Side): Cue[] => {
  if (s.up || s.wait > 0) return [];
  s.up = true;
  s.t = 0;
  return [['tap']];
};
export const release = (s: State): Cue[] => {
  if (!s.up) return [];
  s.up = false;
  s.swing = 0.25;
  s.hits++;
  const off = Math.abs(s.power - s.zone);
  const w = width(s);
  const perfect = off < w;
  /* 敲得準一下進去一半，兩下極佳就到底 */
  const push = perfect ? 0.5 : off < w * 2.4 ? 0.36 : Math.max(0.08, 0.3 - off * 0.4);
  s.deep = Math.min(1, s.deep + push);
  s.best = perfect ? s.best + 1 : 0;
  const cues: Cue[] = [[perfect ? 'great' : off < w * 2.4 ? 'good' : 'bad', perfect ? '極佳！' : off < w * 2.4 ? '不錯' : s.power > s.zone ? '太大力，歪了' : '太輕了', 300, 150]];
  if (s.deep > 0.985) {
    const points = s.hits < 3 ? (perfect && s.best > 1 ? 50 : 40) : 20;
    s.score += points;
    s.wait = 0.8;
    cues.push(['great', `${s.hits} 下敲到底 +${points}`, 320, 90]);
  } else if (s.hits >= HITS) {
    hurt(s);
    s.wait = 0.9;
    cues.push(['bad', '沒敲到底', 320, 90]);
  }
  return cues;
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.swing = Math.max(0, s.swing - dt);
  if (s.up) {
    s.t += dt * (1.15 + s.hard * 1.1);
    s.power = 1 - Math.abs((s.t % 2) - 1);
  }
  if (s.wait > 0 && (s.wait -= dt) <= 0) s.nail >= NAILS ? (s.over = true) : fresh(s, random);
  return [];
};
