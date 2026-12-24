import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 炸地瓜球。外圈縮到跟球一樣大時壓下去，球才會膨起來。先聽一次順序，再照拍子壓。 */
export const COUNT = 6;
export const WINDOW = 0.26;
/** 圈圈從出現到縮好的時間 */
export const LEAD = 1.1;
export const ball = (i: number) => ({ x: 200 + (i % 3) * 120, y: 200 + Math.floor(i / 3) * 118 });
export interface Note { at: number; ball: number; done: 0 | 1 | 2 }
export interface State extends Basic { hearts: number; batch: number; t: number; beat: number; notes: Note[]; size: number[]; press: number; combo: number; rest: number }
const deal = (s: State, random: Random) => {
  s.batch++;
  s.beat = Math.max(0.3, 0.66 - s.batch * 0.032);
  s.t = 0;
  s.size = Array(COUNT).fill(0) as number[];
  s.notes = [];
  let at = LEAD + 0.3;
  let last = -1;
  /* 每顆要壓兩次才會全膨，後面會出現半拍 */
  for (let i = 0; i < COUNT * 2; i++) {
    const open = Array.from({ length: COUNT }, (_, b) => b).filter((b) => b !== last && s.notes.filter((n) => n.ball === b).length < 2);
    const pool = open.length ? open : [last];
    last = pool[Math.floor(random() * pool.length)]!;
    s.notes.push({ at, ball: last, done: 0 });
    at += s.beat * (s.batch > 2 && random() < 0.28 ? 0.5 : 1);
  }
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 5, batch: 0, t: 0, beat: 0.6, notes: [], size: [], press: 0, combo: 0, rest: 0 };
  deal(s, random);
  return s;
};
const hit = (s: State, note: Note | undefined): Cue[] => {
  s.press = 0.12;
  if (!note) return [['tap']];
  const off = Math.abs(note.at - s.t);
  const { x, y } = ball(note.ball);
  note.done = 1;
  s.size[note.ball]!++;
  s.combo++;
  s.score += off < 0.09 ? 10 : 5;
  if (s.combo % 12 === 0) s.score += 20;
  return [[off < 0.09 ? 'good' : 'pop', off < 0.09 ? '啵！' : '', x, y - 40]];
};
export const press = (s: State, _side: Side, _random: Random, at?: Spot): Cue[] => {
  const due = s.notes.filter((n) => !n.done && Math.abs(n.at - s.t) < WINDOW).sort((a, b) => a.at - b.at);
  if (!at) return hit(s, due[0]);
  const near = due.find((n) => Math.hypot(ball(n.ball).x - at.x, ball(n.ball).y - at.y) < 62);
  return hit(s, near);
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.press = Math.max(0, s.press - dt);
  if (s.rest > 0) {
    if ((s.rest -= dt) <= 0) deal(s, random);
    return [];
  }
  s.t += dt;
  const cues: Cue[] = [];
  for (const n of s.notes) if (!n.done && s.t - n.at > WINDOW) {
    n.done = 2;
    s.combo = 0;
    hurt(s);
    cues.push(['bad', '沒膨起來', ball(n.ball).x, ball(n.ball).y - 40]);
  }
  if (!s.over && s.notes.every((n) => n.done)) {
    const all = s.size.every((x) => x > 1);
    s.score += all ? 30 : 10;
    if (all && s.hearts < 5) s.hearts++;
    s.rest = 1.1;
    cues.push(['great', all ? '整鍋都圓滾滾' : '起鍋', 320, 120]);
  }
  return cues;
};
