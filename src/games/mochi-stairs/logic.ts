import { between, pick, type Random } from '../../game-kit/random';

/** 平台一直往上捲，踩著平台往下走。y 是畫面座標。 */
export type Kind = 'plain' | 'spike' | 'spring' | 'left' | 'right' | 'weak';
export interface Step { x: number; y: number; w: number; kind: Kind; used: boolean; /** 會塌的平台踩上去後剩多久 */ life: number; floor: number }
export const FEET = 20;
export const TOP = 26;
const HALF = 15;
export interface State { x: number; y: number; vx: number; vy: number; on?: Step; steps: Step[]; life: number; floor: number; safe: number; next: number; time: number; over: '' | 'fell' | 'hurt' }
export type Event = 'land' | 'spring' | 'hurt' | 'ceiling';
export const speedOf = (floor: number) => Math.min(150, 54 + floor * 0.75);
const make = (y: number, floor: number, random: Random, near: number): Step => {
  const w = between(96, 130, random);
  const danger = Math.min(0.26, 0.05 + floor * 0.003);
  const roll = random();
  const kind: Kind = floor < 3 ? 'plain' : roll < danger ? 'spike' : roll < danger + 0.12 ? 'spring' : roll < danger + 0.28 ? pick(['left', 'right'], random) : roll < danger + 0.42 ? 'weak' : 'plain';
  /* 下一階不會離上一階太遠，才不會無路可走 */
  const x = Math.max(16, Math.min(624 - w, near + between(-215, 215, random)));
  return { x, y, w, kind, used: false, life: 0.45, floor };
};
export const create = (random: Random): State => {
  const s: State = { x: 320, y: 180 - FEET, vx: 0, vy: 0, steps: [{ x: 250, y: 180, w: 140, kind: 'plain', used: true, life: 1, floor: 0 }], life: 10, floor: 0, safe: 0, next: 1, time: 0, over: '' };
  fill(s, random);
  return s;
};
const fill = (s: State, random: Random) => {
  let last = s.steps.at(-1)!;
  while (last.y < 540) {
    last = make(last.y + between(62, 84, random), s.next++, random, last.x);
    /* 不連續出現兩階尖刺 */
    if (last.kind === 'spike' && s.steps.at(-1)!.kind === 'spike') last.kind = 'plain';
    s.steps.push(last);
  }
};
/** move 是 -1、0、1 */
export const step = (s: State, dt: number, move: number, random: Random): Event[] => {
  const events: Event[] = [];
  if (s.over) return events;
  const rise = speedOf(s.floor) * dt;
  s.time += dt;
  s.safe = Math.max(0, s.safe - dt);
  for (const x of s.steps) x.y -= rise;
  s.steps = s.steps.filter((x) => x.y > -20 && x.life > 0);
  fill(s, random);
  s.vx = move * 230;
  if (s.on?.kind === 'left') s.vx -= 95;
  if (s.on?.kind === 'right') s.vx += 95;
  s.x = Math.max(HALF, Math.min(640 - HALF, s.x + s.vx * dt));
  const over = (p: Step) => s.x > p.x - HALF * 0.7 && s.x < p.x + p.w + HALF * 0.7;
  if (s.on) {
    if (s.on.kind === 'weak') s.on.life -= dt;
    if (s.on.life <= 0 || !over(s.on)) s.on = undefined;
    else s.y = s.on.y - FEET;
  }
  if (!s.on) {
    const before = s.y + FEET;
    s.vy = Math.min(460, s.vy + 1000 * dt);
    s.y += s.vy * dt;
    const land = s.vy > 0 && s.steps.find((p) => before <= p.y + rise + 3 && s.y + FEET >= p.y && over(p));
    if (land) {
      s.y = land.y - FEET;
      s.vy = 0;
      if (land.floor > s.floor) s.floor = land.floor;
      if (!land.used) {
        land.used = true;
        if (land.kind === 'spike') {
          s.life -= 4;
          events.push('hurt');
        } else s.life = Math.min(10, s.life + 1);
      }
      if (land.kind === 'spring') {
        s.vy = -330;
        events.push('spring');
      } else {
        s.on = land;
        events.push('land');
      }
    }
  }
  if (s.y - FEET < TOP) {
    s.y = TOP + FEET;
    s.vy = Math.max(60, s.vy);
    s.on = undefined;
    if (!s.safe) {
      s.life -= 4;
      s.safe = 0.8;
      events.push('ceiling');
    }
  }
  if (s.life <= 0) s.over = 'hurt';
  else if (s.y > 510) s.over = 'fell';
  return events;
};
