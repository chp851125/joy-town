import { clamp } from '../../game-kit/pen';
import { hitAt, row, type Basic, type Cue, type Input, type Side, type Spot } from '../../game-kit/quick';
import { shake, type Random } from '../../game-kit/random';

/** 隔牆丟瓜。看風向存力氣，把西瓜丟過牆，三個鄰居一個比一個準。 */
export const foes = [{ name: '小豬', error: 0.075 }, { name: '黑熊', error: 0.05 }, { name: '青蛙', error: 0.032 }];
export const items = [{ name: '大西瓜' }, { name: '丟兩顆' }, { name: '吃便當' }];
export const itemButtons = row(3, 424, 44, 130, 510);
export const GROUND = 392;
export const X = [84, 556] as const;
export const WALL = { x: 306, w: 28, y: 246 };
export const G = 520;
export interface Melon { x: number; y: number; vx: number; vy: number; big: boolean; who: 0 | 1; age: number }
export interface State extends Basic { foe: number; hp: [number, number]; turn: 0 | 1; wind: number; charge: number; power: number; held: boolean; used: boolean[]; next: number; again: number; melon: Melon | undefined; wait: number; hurt: [number, number] }
const breeze = (s: State, random: Random) => Math.round((random() * 2 - 1) * (4 + s.foe * 2));
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, foe: 0, hp: [100, 100], turn: 0, wind: 0, charge: 0, power: 0, held: false, used: [false, false, false], next: -1, again: 0, melon: undefined, wait: 0, hurt: [0, 0] };
  s.wind = breeze(s, random);
  return s;
};
export const speedOf = (power: number) => 270 + 420 * power;
const launch = (who: 0 | 1, power: number, big: boolean): Melon => {
  const v = speedOf(power);
  return { x: X[who], y: GROUND - 70, vx: Math.cos(0.98) * v * (who ? -1 : 1), vy: -Math.sin(0.98) * v, big, who, age: 0 };
};
const fly = (m: Melon, wind: number, dt: number) => {
  m.vx += wind * 13 * dt;
  m.vy += G * dt;
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  m.age += dt;
};
/** 會落在哪裡；撞到牆就停在牆邊 */
export const landing = (who: 0 | 1, power: number, wind: number) => {
  const m = launch(who, power, false);
  while (m.y < GROUND - 26 || m.vy < 0) {
    fly(m, wind, 1 / 60);
    if (m.x > WALL.x - 12 && m.x < WALL.x + WALL.w + 12 && m.y > WALL.y) return m.x;
  }
  return m.x;
};
/** 剛好打中對面的力氣 */
export const aim = (who: 0 | 1, wind: number) => {
  let best = 0.5;
  let least = Infinity;
  for (let i = 0; i <= 100; i++) {
    const off = Math.abs(landing(who, i / 100, wind) - X[who ? 0 : 1]);
    if (off < least) [least, best] = [off, i / 100];
  }
  return best;
};
const hit = (s: State, m: Melon): Cue[] => {
  const other = m.who ? 0 : 1;
  const off = Math.abs(m.x - X[other]);
  const base = off < 30 ? 26 : off < 66 ? 13 : 0;
  const pain = Math.round(base * (m.big ? 1.7 : 1));
  s.hp[other] = Math.max(0, s.hp[other] - pain);
  if (pain) s.hurt[other] = 0.7;
  if (!m.who) s.score += pain;
  if (!pain) return [['splash', m.who ? '閃過了' : '沒中', clamp(m.x, 60, 580), GROUND - 60]];
  return [[m.who ? 'bad' : off < 30 ? 'great' : 'good', off < 30 ? `正中 -${pain}` : `擦到 -${pain}`, X[other], GROUND - 130]];
};
const swap = (s: State, random: Random): Cue[] => {
  if (!s.hp[1]) {
    s.score += 100 + s.hp[0];
    if (s.foe + 1 >= foes.length) {
      s.over = true;
      return [];
    }
    s.foe++;
    s.hp = [Math.min(100, s.hp[0] + 50), 100];
    s.turn = 0;
    s.used = [false, false, false];
    s.wind = breeze(s, random);
    return [['great', `換${foes[s.foe]!.name}上場`, 320, 150]];
  }
  if (!s.hp[0]) {
    s.over = true;
    return [];
  }
  s.turn = s.turn ? 0 : 1;
  s.wind = breeze(s, random);
  s.wait = s.turn ? 1.1 : 0;
  return [];
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.hurt = [Math.max(0, s.hurt[0] - dt), Math.max(0, s.hurt[1] - dt)];
  const { melon: m } = s;
  if (m) {
    fly(m, s.wind, dt);
    const wall = m.x > WALL.x - 12 && m.x < WALL.x + WALL.w + 12 && m.y > WALL.y;
    if (!wall && m.y < GROUND - 26) return [];
    s.melon = undefined;
    const cues: Cue[] = wall ? [['pop', '撞牆了', m.x, WALL.y - 20]] : hit(s, m);
    if (s.again && s.hp[1]) {
      s.again = 0;
      s.melon = launch(0, clamp(s.power + shake(random, 0.05), 0, 1), false);
      return cues;
    }
    s.again = 0;
    s.wait = 0.8;
    s.power = 0;
    return cues;
  }
  if (s.wait > 0) {
    if ((s.wait -= dt) > 0) return [];
    if (s.turn === 1 && s.power === 0 && s.hp[1] && s.next !== -9) {
      s.next = -9;
      s.melon = launch(1, clamp(aim(1, s.wind) + shake(random, foes[s.foe]!.error * 2), 0, 1), false);
      return [['jump']];
    }
    s.next = -1;
    return swap(s, random);
  }
  if (!s.turn && s.held && input.hold) {
    s.charge += dt / 1.25;
    const t = s.charge % 2;
    s.power = t < 1 ? t : 2 - t;
  }
  return [];
};
export const useItem = (s: State, i: number): Cue[] => {
  if (s.turn || s.melon || s.wait > 0 || s.used[i] || i < 0 || i > 2) return [];
  s.used[i] = true;
  if (i === 2) {
    s.hp[0] = Math.min(100, s.hp[0] + 30);
    return [['good', '+30', X[0], GROUND - 130]];
  }
  if (i) s.again = 1;
  else s.next = 0;
  return [['good', i ? '這次丟兩顆' : '換大西瓜', X[0] + 40, GROUND - 130]];
};
export const press = (s: State, _side: Side, _random: Random, at?: Spot): Cue[] => {
  const i = hitAt(itemButtons, at);
  if (i >= 0) return useItem(s, i);
  if (s.turn || s.melon || s.wait > 0) return [];
  s.held = true;
  s.charge = s.power = 0;
  return [['tap']];
};
export const digit = (s: State, n: number) => useItem(s, n - 1);
export const release = (s: State): Cue[] => {
  if (!s.held) return [];
  s.held = false;
  if (s.power < 0.04) return [];
  s.melon = launch(0, s.power, s.next === 0);
  s.next = -1;
  return [['jump']];
};
