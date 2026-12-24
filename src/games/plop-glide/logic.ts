import { between, type Random } from '../../game-kit/random';

/** 噗通從澡堂滑水道飛出去。y 往上是正的；按住抬頭滑翔，放開往下俯衝。 */
export type Kind = 'fish' | 'cloud' | 'spring' | 'kite';
export interface Thing { x: number; y: number; kind: Kind; used: boolean }
export interface State { mode: 'angle' | 'power' | 'fly' | 'over'; t: number; angle: number; power: number; x: number; y: number; vx: number; vy: number; tilt: number; air: number; things: Thing[]; next: number; fish: number; bounces: number }
export const create = (): State => ({ mode: 'angle', t: 0, angle: 0.6, power: 0, x: 0, y: 70, vx: 0, vy: 0, tilt: 0, air: 100, things: [], next: 500, fish: 0, bounces: 0 });
export const press = (s: State) => {
  if (s.mode === 'angle') {
    s.mode = 'power';
    s.t = 0;
    return true;
  }
  if (s.mode !== 'power') return false;
  const v = 330 + s.power * 330;
  s.vx = Math.cos(s.angle) * v;
  s.vy = Math.sin(s.angle) * v;
  s.mode = 'fly';
  return true;
};
export const meters = (s: State) => Math.max(0, Math.floor(s.x / 20));
export const score = (s: State) => meters(s) + s.fish * 5;
export type Event = Kind | 'bounce' | 'land';
export const step = (s: State, dt: number, hold: boolean, random: Random): Event[] => {
  const events: Event[] = [];
  s.t += dt;
  if (s.mode === 'angle') s.angle = 0.62 + Math.sin(s.t * 2.4) * 0.5;
  if (s.mode === 'power') s.power = 0.5 - Math.cos(s.t * 3.2) * 0.5;
  if (s.mode !== 'fly') return events;
  while (s.next < s.x + 900) {
    const roll = random();
    const kind: Kind = roll < 0.5 ? 'fish' : roll < 0.7 ? 'cloud' : roll < 0.86 ? 'spring' : 'kite';
    s.things.push({ x: s.next, y: kind === 'spring' ? 0 : between(70, 460, random), kind, used: false });
    s.next += between(110, 230, random);
  }
  s.things = s.things.filter((t) => t.x > s.x - 400);
  /* 抬頭會用掉體力，換到升力；俯衝換速度 */
  const lift = hold && s.air > 0;
  if (lift) s.air = Math.max(0, s.air - dt * 26);
  s.tilt += ((lift ? 0.35 : -0.35) - s.tilt) * Math.min(1, dt * 5);
  s.vy -= 300 * dt;
  if (lift) {
    s.vy += Math.min(520, s.vx * 1.25) * dt;
    s.vx -= 26 * dt;
  }
  s.vx *= 1 - dt * 0.035;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  for (const t of s.things) {
    if (t.used || Math.abs(t.x - s.x) > 34 || Math.abs(t.y - s.y) > (t.kind === 'spring' ? 26 : 40)) continue;
    if (t.kind === 'spring' && s.vy > 0) continue;
    t.used = true;
    events.push(t.kind);
    if (t.kind === 'fish') {
      s.fish++;
      s.air = Math.min(100, s.air + 14);
    }
    if (t.kind === 'cloud') s.vy = Math.max(s.vy, 0) + 190;
    if (t.kind === 'kite') s.vx += 130;
    if (t.kind === 'spring') {
      s.vy = 400;
      s.vx += 45;
    }
  }
  if (s.y <= 0 && s.vy < 0) {
    s.y = 0;
    if (s.vy < -70 && s.vx > 60) {
      s.vy *= -0.42;
      s.vx *= 0.68;
      s.bounces++;
      events.push('bounce');
    } else {
      s.mode = 'over';
      events.push('land');
    }
  }
  return events;
};
