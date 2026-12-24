import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 蓋郵戳：信從輸送帶過來，郵票到印章下面時蓋下去，越正分數越高。蓋過的不要再蓋。 */
export const TIME = 60;
export const STAMP = 240;
export interface Mail { x: number; w: number; color: number; at: number; used: boolean; /** 蓋在哪裡，跟郵票差多少 */ mark: number | undefined; missed: boolean }
export interface State { score: number; over: boolean; time: number; list: Mail[]; next: number; press: number; combo: number; best: number; done: number; tape: number }
export const speed = (time: number) => 125 + time * 2.7;
const hit = (s: State): Cue[] => {
  if (s.press > 0) return [];
  s.press = 0.24;
  const mail = s.list.find((m) => Math.abs(m.x - STAMP) < m.w / 2 && m.mark === undefined);
  if (!mail) return [['tap']];
  const off = STAMP - (mail.x + mail.at);
  mail.mark = off + mail.at;
  if (mail.used) {
    s.combo = 0;
    s.score = Math.max(0, s.score - 10);
    return [['bad', '這封蓋過了', STAMP, 130]];
  }
  const far = Math.abs(off);
  if (far > 30) {
    s.combo = 0;
    return [['bad', '蓋歪了', STAMP, 130]];
  }
  s.combo++;
  s.best = Math.max(s.best, s.combo);
  s.done++;
  const won = (far < 7 ? 20 : far < 16 ? 12 : 6) + Math.min(10, s.combo);
  s.score += won;
  return [[far < 7 ? 'great' : 'good', far < 7 ? '超正！' : `+${won}`, STAMP, 130]];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, time: 0, list: [], next: 0.2, press: 0, combo: 0, best: 0, done: 0, tape: 0 }),
  down: hit,
  space: hit,
  step(s, dt, random: Random) {
    s.time += dt;
    s.press -= dt;
    if (s.time >= TIME) s.over = true;
    const v = speed(s.time);
    s.tape += v * dt;
    for (const m of s.list) m.x += v * dt;
    if ((s.next -= v * dt) <= 0) {
      const w = 120 + random() * 60;
      s.list.push({ x: -w / 2 - 10, w, color: Math.floor(random() * 4), at: (random() - 0.5) * (w - 60), used: s.time > 8 && random() < 0.2, mark: undefined, missed: false });
      s.next = w + 34 + random() * 70;
    }
    const out: Cue[] = [];
    for (const m of s.list) if (!m.missed && m.x + m.at > STAMP + 40) {
      m.missed = true;
      if (m.used || m.mark !== undefined) continue;
      s.combo = 0;
      out.push(['pop', '漏掉一封', 340, 250]);
    }
    s.list = s.list.filter((m) => m.x < 620);
    return out;
  },
};
