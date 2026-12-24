import { goal, toward, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 推雪球。從後面看，雪堆和石頭由遠到近過來；黏到雪堆變大，撞到石頭變小。 */
export const [ROUND, BALL_Y, MIN, MAX] = [45, 318, 16, 92];
export type Kind = 'snow' | 'big' | 'rock' | 'tree';
export interface Thing { x: number; y: number; kind: Kind; hit: boolean }
export interface State extends Basic { x: number; r: number; time: number; went: number; next: number; things: Thing[]; rocks: number; roll: number; bump: number }
export const create = (_: Random): State => ({ score: 0, over: false, x: 320, r: MIN, time: ROUND, went: 0, next: 0.3, things: [], rocks: 0, roll: 0, bump: 0 });
export const pace = (s: State) => 190 + (ROUND - s.time) * 3.2;
export const cm = (s: State) => Math.round(s.r * 4);
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  s.bump = Math.max(0, s.bump - dt * 3);
  /* 雪球越大越難轉彎 */
  const x = toward(s.x, goal(s.x, input, 90), (430 - s.r * 2.6) * dt);
  s.x = Math.max(40 + s.r * 0.6, Math.min(600 - s.r * 0.6, x));
  const go = pace(s) * dt;
  s.went += go;
  s.roll += go / s.r;
  s.r = Math.min(MAX, s.r + dt * 0.35);
  if ((s.next -= dt) <= 0) {
    const roll = random();
    s.things.push({ x: between(60, 580, random), y: -50, kind: roll < 0.5 ? 'snow' : roll < 0.6 ? 'big' : roll < 0.86 ? 'rock' : 'tree', hit: false });
    s.next = between(0.26, 0.5, random);
  }
  const cues: Cue[] = [];
  for (const t of s.things) {
    t.y += go;
    if (t.hit || Math.abs(t.y - BALL_Y) > s.r * 0.6 + 14 || Math.abs(t.x - s.x) > s.r * 0.85 + 18) continue;
    t.hit = true;
    if (t.kind === 'snow' || t.kind === 'big') {
      const more = t.kind === 'big' ? 5.5 : 2.6;
      s.r = Math.min(MAX, s.r + more);
      cues.push([t.kind === 'big' ? 'great' : 'good', `+${Math.round(more * 4)}`, t.x, BALL_Y - s.r]);
    } else {
      s.r = Math.max(MIN, s.r * (t.kind === 'rock' ? 0.82 : 0.72));
      s.rocks++;
      s.bump = 1;
      cues.push(['bad', '碎了一塊', s.x, BALL_Y - s.r]);
    }
  }
  s.things = s.things.filter((t) => t.y < 540 && !(t.hit && (t.kind === 'snow' || t.kind === 'big')));
  s.score = cm(s);
  if (!s.time) s.over = true;
  return cues;
};
