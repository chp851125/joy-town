import { between, type Random } from '../../game-kit/random';

/** 滑雪。y 是滑過的距離，物件的 y 也是同一個座標。 */
export type Kind = 'tree' | 'rock' | 'gate' | 'jump';
export interface Thing { x: number; y: number; kind: Kind; done: boolean }
export const GATE = 46;
export interface State {
  x: number; y: number; vx: number; speed: number;
  air: number; down: number; safe: number;
  hearts: number; bonus: number; combo: number;
  things: Thing[]; next: number;
  /** 雪球離玩家多遠 */
  chase: number;
}
export type Event = 'hit' | 'gate' | 'miss' | 'jump' | 'land';
export const create = (): State => ({ x: 320, y: 0, vx: 0, speed: 150, air: 0, down: 0, safe: 0, hearts: 3, bonus: 0, combo: 0, things: [], next: 420, chase: 700 });
export const score = (s: State) => Math.floor(s.y / 20) + s.bonus;
/** target 是想滑到的 x */
export const step = (s: State, dt: number, target: number, random: Random): Event[] => {
  const events: Event[] = [];
  while (s.next < s.y + 700) {
    const roll = random();
    const kind: Kind = roll < 0.2 ? 'gate' : roll < 0.28 ? 'jump' : roll < 0.45 ? 'rock' : 'tree';
    s.things.push({ x: between(50, 590, random), y: s.next, kind, done: false });
    s.next += Math.max(38, 96 - s.y / 300) * between(0.7, 1.3, random);
  }
  s.things = s.things.filter((x) => x.y > s.y - 220);
  s.safe = Math.max(0, s.safe - dt);
  if (s.down > 0) {
    s.down -= dt;
    s.speed = 0;
  } else {
    s.speed = Math.min(170 + s.y / 90, s.speed + 160 * dt, 370);
    const want = Math.max(-1, Math.min(1, (target - s.x) / 60)) * (150 + s.speed * 0.5);
    s.vx += (want - s.vx) * Math.min(1, dt * 7);
    s.x = Math.max(20, Math.min(620, s.x + s.vx * dt));
  }
  if (s.air > 0 && (s.air -= dt) <= 0) events.push('land');
  s.y += s.speed * dt;
  /* 雪球永遠比你慢一點點，但跌倒時它不會等 */
  const ball = 150 + s.y / 120;
  s.chase = Math.min(700, s.chase + (s.speed - ball) * dt);
  for (const t of s.things) {
    const dy = t.y - s.y;
    if (t.done || Math.abs(dy) > 14) continue;
    const dx = Math.abs(t.x - s.x);
    if (t.kind === 'gate') {
      if (dy > 0) continue;
      t.done = true;
      const ok = dx < GATE;
      s.combo = ok ? s.combo + 1 : 0;
      if (ok) s.bonus += 10 * Math.min(5, s.combo);
      events.push(ok ? 'gate' : 'miss');
    } else if (t.kind === 'jump') {
      if (dx > 30 || s.air > 0) continue;
      t.done = true;
      s.air = 0.9;
      s.bonus += 20;
      events.push('jump');
    } else if (dx < (t.kind === 'tree' ? 19 : 22) && s.air <= 0 && !s.safe && s.down <= 0) {
      t.done = true;
      s.hearts--;
      s.combo = 0;
      s.down = 0.8;
      s.safe = 2;
      s.vx = 0;
      events.push('hit');
    }
  }
  if (s.chase <= 0) s.hearts = 0;
  return events;
};
