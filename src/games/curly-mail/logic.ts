import { hitAt, hurt, row, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 捲捲分信。看信封上畫的是誰就投誰的信箱；蓋紅章的先走快遞，沒貼郵票的要退回。 */
export const boxes = ['貓', '兔', '熊', '蛙', '快遞', '退回'];
export const buttons = row(6, 344, 116, 14, 626, 8);
export interface Letter { to: number; urgent: boolean; stamp: boolean; color: number; left: number; most: number }
export interface State extends Basic { hearts: number; time: number; now: Letter; queue: Letter[]; sent: number; combo: number; gone: { box: number; age: number; letter: Letter } | undefined }
const make = (sent: number, random: Random): Letter => {
  const urgent = sent >= 8 && random() < 0.2;
  const most = Math.max(1.5, 3.4 - sent * 0.03);
  return { to: int(0, 3, random), urgent, stamp: !(sent >= 18 && random() < 0.18), color: int(0, 3, random), left: most, most };
};
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, time: 80, now: make(0, random), queue: [1, 2, 3].map((i) => make(i, random)), sent: 0, combo: 0, gone: undefined });
/** 沒郵票的一定要退，就算蓋了紅章也一樣 */
export const right = (q: Letter) => (!q.stamp ? 5 : q.urgent ? 4 : q.to);
const next = (s: State, random: Random) => {
  s.now = s.queue.shift()!;
  s.queue.push(make(s.sent + 3, random));
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if (s.gone && (s.gone.age += dt) > 0.3) s.gone = undefined;
  if ((s.now.left -= dt) > 0) return [];
  hurt(s);
  s.combo = 0;
  next(s, random);
  return [['bad', '太慢了，掉到地上', 320, 90]];
};
export const digit = (s: State, n: number, random: Random): Cue[] => {
  if (n > 6) return [];
  const ok = right(s.now) === n - 1;
  s.gone = { box: n - 1, age: 0, letter: s.now };
  const letter = s.now;
  s.sent++;
  next(s, random);
  if (!ok) {
    hurt(s);
    s.combo = 0;
    return [['bad', !letter.stamp ? '那封沒貼郵票' : letter.urgent ? '那封是快遞' : '投錯了', 320, 90]];
  }
  s.combo++;
  const points = 5 + Math.min(5, Math.floor(s.combo / 5));
  s.score += points;
  return s.combo % 10 ? [['pop']] : [['great', `連續 ${s.combo} 封`, 320, 90]];
};
export const press = (s: State, _: Side, random: Random, at?: Spot): Cue[] => {
  const i = hitAt(buttons, at);
  return i < 0 ? [] : digit(s, i + 1, random);
};
