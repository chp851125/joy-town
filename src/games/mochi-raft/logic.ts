import { hurt, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 急流泛舟。河道會彎，游泳圈會滑，按住左右慢慢修方向。 */
export const ME = 350;
export const STEP = 40;
export interface Thing { x: number; y: number; r: number; kind: 'rock' | 'log' | 'fruit'; done: boolean }
export interface State extends Basic { hearts: number; x: number; vx: number; far: number; speed: number; banks: { y: number; mid: number; half: number }[]; bend: number; things: Thing[]; safe: number; fruit: number; count: number }
const addBank = (s: State, y: number, random: Random) => {
  const last = s.banks.at(-1);
  s.bend = Math.max(-1, Math.min(1, s.bend + between(-0.5, 0.5, random)));
  const half = Math.max(125, 220 - s.count * 0.5);
  const mid = Math.max(half + 20, Math.min(620 - half, (last?.mid ?? 320) + s.bend * 17));
  if (mid === half + 20 || mid === 620 - half) s.bend *= -0.5;
  s.banks.push({ y, mid, half });
  if (++s.count > 14 && s.count % Math.max(4, 7 - Math.floor(s.count / 80)) === 0) {
    const fruit = random() < 0.3;
    s.things.push({ x: mid + between(-half + 40, half - 40, random), y, r: fruit ? 16 : int(20, 30, random), kind: fruit ? 'fruit' : random() < 0.5 ? 'rock' : 'log', done: false });
  }
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, x: 320, vx: 0, far: 0, speed: 130, banks: [], bend: 0, things: [], safe: 0, fruit: 0, count: 0 };
  for (let y = 520; y > -STEP * 2; y -= STEP) addBank(s, y, random);
  return s;
};
export const bankAt = (s: State, y: number) => {
  const i = Math.max(1, s.banks.findIndex((b) => b.y <= y));
  const [a, b] = [s.banks[i - 1]!, s.banks[i]!];
  const q = Math.max(0, Math.min(1, (a.y - y) / STEP));
  return { mid: a.mid + (b.mid - a.mid) * q, half: a.half + (b.half - a.half) * q };
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  const cues: Cue[] = [];
  s.safe = Math.max(0, s.safe - dt);
  s.speed = Math.min(300, s.speed + dt * 2);
  s.far += s.speed * dt;
  s.vx += input.way * 620 * dt;
  s.vx *= 1 - 1.7 * dt;
  s.x += s.vx * dt;
  for (const b of s.banks) b.y += s.speed * dt;
  for (const t of s.things) t.y += s.speed * dt;
  while (s.banks.at(-1)!.y > -STEP) addBank(s, s.banks.at(-1)!.y - STEP, random);
  while (s.banks[1]!.y > 520) s.banks.shift();
  const ouch = (text: string) => {
    if (s.safe) return;
    s.safe = 1.2;
    hurt(s);
    cues.push(['bad', text, s.x, ME - 50]);
  };
  const { mid, half } = bankAt(s, ME);
  if (Math.abs(s.x - mid) > half - 24) {
    const side = Math.sign(s.x - mid);
    s.x = mid + side * (half - 25);
    s.vx = -side * 170;
    ouch('撞到岸邊');
  }
  for (const t of s.things) {
    if (t.done || Math.hypot(t.x - s.x, t.y - ME) > t.r + 22) continue;
    if (t.kind === 'fruit') {
      t.done = true;
      s.fruit++;
      cues.push(['good', '+20', s.x, ME - 50]);
    } else ouch(t.kind === 'rock' ? '撞到石頭' : '撞到木頭');
  }
  s.things = s.things.filter((t) => t.y < 530 && !t.done);
  s.score = Math.floor(s.far / 25) + s.fruit * 20;
  return cues;
};
