import { hurt, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 送氣球。按住打氣，吹到客人要的大小放開；太大會爆，客人走到面前還沒好也不行。 */
export const sizes = [{ name: '小', r: 34 }, { name: '中', r: 54 }, { name: '大', r: 76 }];
export const OK = 9;
export const POP = 92;
export interface Guest { want: number; x: number; color: number }
export interface State extends Basic { hearts: number; r: number; pumping: boolean; queue: Guest[]; speed: number; served: number; fly: number }
export const DESK = 330;
const guest = (x: number, random: Random): Guest => ({ want: int(0, 2, random), x, color: int(0, 4, random) });
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, r: 0, pumping: false, queue: [560, 700, 840].map((x) => guest(x, random)), speed: 46, served: 0, fly: 0 });
export const press = (s: State): Cue[] => {
  s.pumping = true;
  return [];
};
const shift = (s: State, random: Random) => {
  s.queue.shift();
  s.queue.push(guest(Math.max(720, s.queue.at(-1)!.x + between(110, 160, random)), random));
  s.speed = Math.min(150, 46 + s.served * 2.6);
};
export const release = (s: State, random: Random): Cue[] => {
  if (!s.pumping) return [];
  s.pumping = false;
  const off = Math.abs(s.r - sizes[s.queue[0]!.want]!.r);
  const small = s.r < sizes[0]!.r - OK;
  if (small) return [];
  s.r = 0;
  if (off > OK) {
    hurt(s);
    return [['bad', '大小不對', 200, 170]];
  }
  s.served++;
  s.score += off < 3.5 ? 3 : 2;
  s.fly = 0.7;
  shift(s, random);
  return [[off < 3.5 ? 'great' : 'good', off < 3.5 ? '完美 +3' : '+2', 200, 170]];
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.fly = Math.max(0, s.fly - dt);
  if (s.pumping && input.hold) s.r += dt * Math.min(88, 52 + s.served);
  if (s.r > POP) {
    s.r = 0;
    s.pumping = false;
    hurt(s);
    return [['bad', '爆掉了', 200, 170]];
  }
  /* 整排一起往前走，離太遠的走快一點 */
  const gap = s.queue[0]!.x - DESK;
  for (const g of s.queue) g.x -= (gap > 230 ? 260 : s.speed) * dt;
  if (s.queue[0]!.x > DESK) return [];
  shift(s, random);
  hurt(s);
  return [['bad', '客人空手走了', DESK, 230]];
};
