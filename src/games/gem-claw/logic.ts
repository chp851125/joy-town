import { between, type Random } from '../../game-kit/random';

/** 噗通掉在溫泉池底的東西。夾子左右擺，點一下伸出去，越重拉得越慢。 */
export const ORIGIN = { x: 320, y: 96 };
export const kinds = {
  coin: { r: 13, value: 60, pull: 210 },
  shell: { r: 20, value: 110, pull: 150 },
  pearl: { r: 11, value: 260, pull: 230 },
  chest: { r: 32, value: 380, pull: 62 },
  stone: { r: 27, value: 12, pull: 66 },
  duck: { r: 17, value: 160, pull: 190 },
  bag: { r: 20, value: 0, pull: 140 },
} as const;
export type Kind = keyof typeof kinds;
export interface Thing { x: number; y: number; kind: Kind; vx: number; value: number }
export interface State { level: number; money: number; goal: number; time: number; things: Thing[]; angle: number; way: number; length: number; mode: 'swing' | 'out' | 'back'; held?: Thing; phase: 'play' | 'clear' | 'over' }
export const REST = 30;
export const goalOf = (level: number) => 420 * level + 130 * level * (level - 1);
export const create = (random: Random, level = 1, money = 0): State => {
  const list: Kind[] = ['chest', 'pearl', 'duck', 'bag', 'coin', 'coin', 'coin', 'coin', 'shell', 'shell', 'shell', ...Array<Kind>(Math.min(6, 2 + level)).fill('stone')];
  if (level > 1) list.push('pearl', 'duck');
  if (level > 2) list.push('chest');
  const things: Thing[] = [];
  for (const kind of list)
    for (let n = 0; n < 60; n++) {
      const { r, value } = kinds[kind];
      /* 值錢的放深一點 */
      const y = between(kind === 'pearl' || kind === 'chest' ? 330 : 205, 445, random);
      const x = between(36, 604, random);
      if (things.some((t) => Math.hypot(t.x - x, t.y - y) < kinds[t.kind].r + r + 6)) continue;
      things.push({ x, y, kind, vx: kind === 'duck' ? (random() < 0.5 ? -46 : 46) : 0, value: kind === 'bag' ? Math.round(between(30, 420, random) / 10) * 10 : value });
      break;
    }
  return { level, money, goal: goalOf(level), time: 50, things, angle: 0, way: 1, length: REST, mode: 'swing', phase: 'play' };
};
export const tip = (s: State) => ({ x: ORIGIN.x + Math.sin(s.angle) * s.length, y: ORIGIN.y + Math.cos(s.angle) * s.length });
export const fire = (s: State) => {
  if (s.mode !== 'swing' || s.phase !== 'play') return false;
  s.mode = 'out';
  return true;
};
export type Event = { type: 'grab' | 'gain'; points: number; kind: Kind };
export const step = (s: State, dt: number): Event[] => {
  const events: Event[] = [];
  if (s.phase !== 'play') return events;
  s.time = Math.max(0, s.time - dt);
  for (const t of s.things) {
    t.x += t.vx * dt;
    if (t.x < 40 || t.x > 600) t.vx = Math.abs(t.vx) * (t.x < 40 ? 1 : -1);
  }
  if (s.mode === 'swing') {
    s.angle += s.way * dt * 1.35;
    if (Math.abs(s.angle) > 1.28) s.way = -Math.sign(s.angle);
  } else if (s.mode === 'out') {
    s.length += 330 * dt;
    const { x, y } = tip(s);
    const hit = s.things.find((t) => Math.hypot(t.x - x, t.y - y) < kinds[t.kind].r + 9);
    if (hit) {
      s.held = hit;
      s.things.splice(s.things.indexOf(hit), 1);
      events.push({ type: 'grab', points: 0, kind: hit.kind });
    }
    if (hit || x < 10 || x > 630 || y > 468) s.mode = 'back';
  } else {
    s.length -= (s.held ? kinds[s.held.kind].pull : 460) * dt;
    if (s.length <= REST) {
      s.length = REST;
      s.mode = 'swing';
      if (s.held) {
        s.money += s.held.value;
        events.push({ type: 'gain', points: s.held.value, kind: s.held.kind });
      }
      s.held = undefined;
    }
  }
  /* 時間到了還會把手上的東西拉完 */
  const empty = !s.things.length && !s.held;
  if ((!s.time && s.mode === 'swing') || empty) s.phase = s.money >= s.goal ? 'clear' : 'over';
  return events;
};
