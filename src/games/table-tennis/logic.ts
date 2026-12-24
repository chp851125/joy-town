import { between, type Random } from '../../game-kit/random';

/** 桌球。z 從 0（玩家）到 1（對手），x 從 -1 到 1，h 是球離桌面的高度。先拿 7 分贏。 */
export const WIN = 7;
export const REACH = 0.3;
export interface State {
  x: number; z: number; h: number; vx: number;
  /** 1 是飛向對手，-1 是飛向玩家 */
  way: 1 | -1;
  speed: number;
  me: number; foe: number;
  score: [number, number];
  wait: number; server: 1 | -1; rally: number; total: number;
  /** 擊球的時間，拿來畫揮拍 */
  swing: [number, number];
  aim: number;
}
export type Event = 'hit' | 'point' | 'lost' | 'smash';
export const create = (): State => ({ x: 0, z: 0, h: 0.3, vx: 0, way: 1, speed: 0.85, me: 0, foe: 0, score: [0, 0], wait: 1, server: 1, rally: 0, total: 0, swing: [0, 0], aim: 0 });
const serve = (s: State, random: Random) => {
  s.way = s.server;
  s.z = s.server === 1 ? 0 : 1;
  s.x = s.server === 1 ? s.me : s.foe;
  s.speed = 0.8;
  s.rally = 0;
  target(s, between(-0.6, 0.6, random));
};
/** 讓球剛好在到對面時落在 x */
const target = (s: State, x: number) => {
  s.aim = Math.max(-0.95, Math.min(0.95, x));
  s.vx = (s.aim - s.x) * s.speed;
};
export const isOver = (s: State) => Math.max(...s.score) >= WIN;
/** 電腦的移動速度會跟著比分變強一點 */
const foeSpeed = (s: State) => 0.62 + s.score[0] * 0.07;
export const step = (s: State, dt: number, random: Random): Event[] => {
  const events: Event[] = [];
  s.swing = [Math.max(0, s.swing[0] - dt * 4), Math.max(0, s.swing[1] - dt * 4)];
  if (isOver(s)) return events;
  if (s.wait > 0) {
    s.wait -= dt;
    s.x = s.server === 1 ? s.me : s.foe;
    s.z = s.server === 1 ? 0.02 : 0.98;
    s.h = 0.25;
    if (s.wait <= 0) {
      serve(s, random);
      s.swing[s.server === 1 ? 0 : 1] = 1;
      events.push('hit');
    }
    return events;
  }
  const goal = s.way === 1 ? s.aim : 0;
  s.foe += Math.max(-foeSpeed(s) * dt, Math.min(foeSpeed(s) * dt, goal - s.foe));
  s.z += s.way * s.speed * dt;
  s.x += s.vx * dt;
  /* 過網前後各彈一段，看起來像在桌上跳一下 */
  const t = s.way === 1 ? s.z : 1 - s.z;
  s.h = t < 0.7 ? 0.42 * Math.sin((t / 0.7) * Math.PI * 0.9 + 0.3) + 0.02 : 0.3 * Math.sin(((t - 0.7) / 0.45) * Math.PI);
  if (t < 1) return events;
  const [who, at] = s.way === 1 ? ([1, s.foe] as const) : ([0, s.me] as const);
  const off = s.x - at;
  if (Math.abs(off) <= REACH) {
    s.rally++;
    s.swing[who] = 1;
    s.way = -s.way as 1 | -1;
    s.speed = Math.min(1.75, 0.85 + s.rally * 0.05);
    /* 用板子邊緣打，球會斜著飛，比較難接也比較快 */
    const edge = off / REACH;
    if (who === 0) {
      s.total++;
      if (Math.abs(edge) > 0.55) {
        s.speed *= 1.22;
        events.push('smash');
      }
      target(s, s.x * 0.2 + edge * 1.05);
    } else target(s, between(-0.85, 0.85, random));
    events.push('hit');
    return events;
  }
  const mine = who === 1;
  s.score[mine ? 0 : 1]++;
  s.server = mine ? 1 : -1;
  s.wait = 1.1;
  events.push(mine ? 'point' : 'lost');
  return events;
};
export const finalScore = (s: State) => s.score[0] * 20 + s.total * 2 + (s.score[0] >= WIN ? 100 + (WIN - s.score[1]) * 10 : 0);
