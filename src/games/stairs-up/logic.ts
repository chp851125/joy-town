import { between, type Random } from '../../game-kit/random';

/** 一路往上跳。y 越大越高，camera 是畫面底部的高度。 */
export type Kind = 'plain' | 'move' | 'weak' | 'spring';
export interface Step { x: number; y: number; w: number; kind: Kind; vx: number; floor: number; gone: boolean }
export const FEET = 20;
export const GAP = 74;
const [GRAVITY, JUMP] = [1150, 560];
export interface State { x: number; y: number; vx: number; vy: number; steps: Step[]; camera: number; floor: number; next: number; time: number; over: boolean }
export const create = (random: Random): State => {
  const s: State = { x: 320, y: 40 + FEET, vx: 0, vy: 0, steps: [{ x: 0, y: 40, w: 640, kind: 'plain', vx: 0, floor: 0, gone: false }], camera: 0, floor: 0, next: 1, time: 0, over: false };
  fill(s, random);
  return s;
};
const fill = (s: State, random: Random) => {
  while (s.next * GAP < s.camera + 620) {
    const floor = s.next++;
    const w = Math.max(76, 150 - floor * 0.7);
    const roll = random();
    const kind: Kind = floor < 5 ? 'plain' : roll < 0.1 ? 'spring' : roll < 0.1 + Math.min(0.35, floor * 0.005) ? 'move' : roll < 0.25 + Math.min(0.5, floor * 0.008) ? 'weak' : 'plain';
    const last = s.steps.at(-1)!;
    const near = last.floor ? last.x : 320 - w / 2;
    s.steps.push({ x: Math.max(8, Math.min(632 - w, near + between(-210, 210, random))), y: 40 + floor * GAP, w, kind, vx: kind === 'move' ? (random() < 0.5 ? -1 : 1) * between(60, 110, random) : 0, floor, gone: false });
  }
};
/** 畫面往上捲的速度，越高越快 */
export const scroll = (floor: number) => (floor < 3 ? 0 : Math.min(118, 34 + floor * 0.62));
export const step = (s: State, dt: number, move: number, random: Random): ('jump' | 'spring')[] => {
  const events: ('jump' | 'spring')[] = [];
  if (s.over) return events;
  s.time += dt;
  s.vx += (move * 330 - s.vx) * Math.min(1, dt * 11);
  /* 左右相通，從右邊出去會從左邊回來 */
  s.x = (s.x + s.vx * dt + 640) % 640;
  const before = s.y - FEET;
  s.vy -= GRAVITY * dt;
  s.y += s.vy * dt;
  for (const q of s.steps) {
    q.x += q.vx * dt;
    if (q.x < 4 || q.x + q.w > 636) q.vx *= -1;
    if (q.gone || s.vy > 0 || before < q.y - 1 || s.y - FEET > q.y || s.x < q.x - 12 || s.x > q.x + q.w + 12) continue;
    s.y = q.y + FEET;
    s.vy = q.kind === 'spring' ? JUMP * 1.55 : JUMP;
    s.floor = Math.max(s.floor, q.floor);
    if (q.kind === 'weak') q.gone = true;
    events.push(q.kind === 'spring' ? 'spring' : 'jump');
    break;
  }
  s.camera = Math.max(s.camera + scroll(s.floor) * dt, s.y - 290);
  s.steps = s.steps.filter((q) => q.y > s.camera - 40);
  fill(s, random);
  if (s.y < s.camera - 30) s.over = true;
  return events;
};
