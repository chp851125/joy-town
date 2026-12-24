import { between, type Random } from '../../game-kit/random';

/** 釣魚。甩竿、等浮標沉下去、拉起來；拉的時候按住收線，線太緊會斷。 */
export const fishes = [
  { name: '小魚乾（活的）', points: 10, pull: 0.28, size: 0.8, color: '#8fc7ff' },
  { name: '黃金魚', points: 25, pull: 0.42, size: 1.1, color: '#ffc02e' },
  { name: '紅鯛', points: 40, pull: 0.55, size: 1.4, color: '#ff7a4d' },
  { name: '池底老大', points: 80, pull: 0.72, size: 2, color: '#a98ad6' },
  { name: '一隻拖鞋', points: 1, pull: 0.08, size: 1, color: '#7ddc9a' },
] as const;
export const ROUND = 90;
export interface State { mode: 'idle' | 'cast' | 'wait' | 'bite' | 'reel'; charge: number; rising: boolean; far: number; t: number; fish: number; tension: number; line: number; burst: number; time: number; score: number; caught: number[] }
export const create = (): State => ({ mode: 'idle', charge: 0, rising: true, far: 0, t: 0, fish: 0, tension: 0, line: 0, burst: 0, time: ROUND, score: 0, caught: [] });
export const press = (s: State, random: Random): 'charge' | 'hook' | 'early' | '' => {
  if (s.mode === 'idle') {
    s.mode = 'cast';
    s.charge = 0;
    s.rising = true;
    return 'charge';
  }
  if (s.mode === 'wait') {
    s.mode = 'idle';
    return 'early';
  }
  if (s.mode === 'bite') {
    /* 甩得越遠，大魚越多 */
    const roll = random() + s.far * 0.35;
    s.fish = random() < 0.08 ? 4 : roll > 1.08 ? 3 : roll > 0.8 ? 2 : roll > 0.45 ? 1 : 0;
    s.mode = 'reel';
    s.line = 0.35 + s.far * 0.4;
    s.tension = 0.35;
    s.burst = 0;
    return 'hook';
  }
  return '';
};
export const release = (s: State, random: Random) => {
  if (s.mode !== 'cast') return false;
  s.mode = 'wait';
  s.far = s.charge;
  s.t = between(1.2, 4, random);
  return true;
};
export type Event = 'bite' | 'lost' | 'snap' | 'catch';
export const step = (s: State, dt: number, hold: boolean, random: Random): Event | undefined => {
  s.time = Math.max(0, s.time - dt);
  if (s.mode === 'cast') {
    s.charge += (s.rising ? 1 : -1) * dt * 1.1;
    if (s.charge >= 1) s.rising = false;
    if (s.charge <= 0) s.rising = true;
    s.charge = Math.max(0, Math.min(1, s.charge));
  } else if (s.mode === 'wait' && (s.t -= dt) <= 0) {
    s.mode = 'bite';
    s.t = 0.9;
    return 'bite';
  } else if (s.mode === 'bite' && (s.t -= dt) <= 0) {
    s.mode = 'idle';
    return 'lost';
  } else if (s.mode === 'reel') {
    const { pull } = fishes[s.fish]!;
    if ((s.burst -= dt) < -between(0.8, 2, random)) s.burst = between(0.4, 0.8, random);
    const wild = s.burst > 0 ? 1.7 : 0.8;
    s.tension += (hold ? 0.38 + pull * wild * 0.75 : -0.85 + pull * wild * 0.3) * dt;
    s.line += (hold ? -0.21 : pull * wild * 0.09) * dt;
    s.tension = Math.max(0, s.tension);
    if (s.tension >= 1) {
      s.mode = 'idle';
      return 'snap';
    }
    if (s.line > 1.15) {
      s.mode = 'idle';
      return 'lost';
    }
    if (s.line <= 0) {
      s.mode = 'idle';
      s.score += fishes[s.fish]!.points;
      s.caught.push(s.fish);
      return 'catch';
    }
  }
  return undefined;
};
