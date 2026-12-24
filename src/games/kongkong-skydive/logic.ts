import { goal, toward, type Basic, type Cue, type Input, type Side, type Spot } from '../../game-kit/quick';
import { between, pick, type Random } from '../../game-kit/random';

/** 跳傘穿褲。先在空中接到衣服，再趕在落地前開傘，越低開分數越高。 */
export const [JUMPS, TOP, FALL, SAFE, LATE] = [5, 1000, 92, 70, 340];
export const ME_Y = 190;
export const button = { x: 230, y: 412, w: 180, h: 54 };
export const wear = ['褲子', '衣服', '帽子'] as const;
/** kind 0 到 2 是衣物，3 是小鳥 */
export interface Thing { x: number; y: number; kind: number; vx: number }
export interface State extends Basic { jump: number; x: number; high: number; on: boolean[]; things: Thing[]; next: number; open: number; rest: number; result: '' | 'land' | 'crash'; dizzy: number; dressed: number }
const leap = (jump: number) => ({ jump, x: 320, high: TOP, on: [false, false, false], things: [], next: 0.5, open: 0, rest: 0, result: '' as const, dizzy: 0 });
export const create = (_: Random): State => ({ score: 0, over: false, dressed: 0, ...leap(0) });
export const press = (s: State, side: Side, _: Random, at?: Spot): Cue[] => {
  const inside = at && at.x >= button.x - 6 && at.x <= button.x + button.w + 6 && at.y >= button.y - 6;
  if (s.open || s.rest || (at ? !inside : side)) return [];
  s.open = s.high;
  return [['jump', '開傘', s.x, ME_Y - 40]];
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  if (s.rest) {
    if ((s.rest = Math.max(0, s.rest - dt))) return [];
    if (s.jump + 1 >= JUMPS) s.over = true;
    else Object.assign(s, leap(s.jump + 1));
    return [];
  }
  s.dizzy = Math.max(0, s.dizzy - dt);
  const speed = s.open ? 34 : FALL;
  s.high = Math.max(0, s.high - speed * dt * (s.open && s.high > 60 ? 3 : 1));
  const wants = input.y > button.y - 10 && !input.keys ? s.x : goal(s.x, input, 90);
  if (!s.dizzy) s.x = Math.max(50, Math.min(590, toward(s.x, wants, (s.open ? 120 : 400) * dt)));
  const cues: Cue[] = [];
  if (!s.open && s.high > 180 && (s.next -= dt) <= 0) {
    const need = [0, 1, 2].filter((i) => !s.on[i] && !s.things.some((t) => t.kind === i));
    const bird = !need.length || random() < 0.34 + s.jump * 0.05;
    s.things.push(bird ? { x: random() < 0.5 ? -20 : 660, y: between(300, 520, random), kind: 3, vx: 0 } : { x: between(70, 570, random), y: 520, kind: pick(need, random), vx: 0 });
    const last = s.things.at(-1)!;
    if (last.kind === 3) last.vx = (last.x < 0 ? 1 : -1) * between(90, 170, random);
    s.next = between(0.5, 0.85, random);
  }
  for (const t of s.things) {
    t.y -= (s.open ? 90 : 210) * dt;
    t.x += t.vx * dt;
    if (s.open || Math.abs(t.x - s.x) > 46 || Math.abs(t.y - ME_Y) > 48) continue;
    if (t.kind < 3) {
      s.on[t.kind] = true;
      s.score += 20;
      cues.push(['good', `穿上${wear[t.kind]}`, s.x, ME_Y - 50]);
    } else {
      s.dizzy = 0.7;
      /* 被撞到會掉一件，褲子最後才掉 */
      const lost = [2, 1, 0].find((i) => s.on[i]);
      if (lost !== undefined) {
        s.on[lost] = false;
        s.score -= 20;
      }
      cues.push(['bad', lost === undefined ? '撞到小鳥' : `${wear[lost]}被叼走了`, s.x, ME_Y - 50]);
    }
    t.y = -99;
  }
  s.things = s.things.filter((t) => t.y > -60 && t.x > -80 && t.x < 720);
  if (s.high > 0) return cues;
  s.rest = 1.7;
  /* 太晚開傘跟沒開一樣 */
  if (s.open < SAFE) {
    s.result = 'crash';
    return [...cues, ['bad', s.open ? '太晚開了' : '忘了開傘', 320, 120]];
  }
  s.result = 'land';
  const all = s.on.every(Boolean);
  if (all) s.dressed++;
  const got = Math.max(0, Math.round((LATE - s.open) / 4)) + (all ? 30 : 0);
  s.score += got;
  return [...cues, all ? ['great', `穿好了！+${got}`, 320, 120] : [s.on[0] ? 'good' : 'bad', s.on[0] ? `+${got}` : '沒穿褲子……', 320, 120]];
};
