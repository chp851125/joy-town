import { hitAt, hurt, row, type Basic, type Cue, type Input, type Side, type Spot } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 巧克力冰棒。按住往下沾，沾到客人要的高度就放開，趁還沒乾撒上配料。 */
export const toppings = [{ name: '花生碎', color: '#e0a860' }, { name: '彩色糖', color: '#ff7f96' }, { name: '椰子絲', color: '#fff' }];
export const buttons = row(3, 408, 56);
export const TIME = 90;
export const DRY = 3.2;
export interface State extends Basic { hearts: number; time: number; want: number; top: number; depth: number; stage: 'dip' | 'top' | 'go'; wait: number; dry: number; made: number; perfect: number; ice: number; put: number; held: boolean }
const order = (s: State, random: Random) => Object.assign(s, { want: between(0.35, 0.95, random), top: int(0, 2, random), depth: 0, stage: 'dip', dry: DRY, ice: int(0, 2, random), put: -1, held: false });
export const create = (random: Random): State => order({ score: 0, over: false, hearts: 3, time: TIME, want: 0, top: 0, depth: 0, stage: 'dip', wait: 0, dry: 0, made: 0, perfect: 0, ice: 0, put: -1, held: false }, random) as State;
const fail = (s: State, text: string): Cue[] => {
  hurt(s);
  s.stage = 'go';
  s.wait = 0.7;
  return [['bad', text, 320, 130]];
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if (s.stage === 'go') {
    if ((s.wait -= dt) <= 0) order(s, random);
    return [];
  }
  if (s.stage === 'top') {
    s.dry -= dt * (1 + s.made * 0.03);
    return s.dry <= 0 ? fail(s, '乾掉了，黏不住') : [];
  }
  if (!s.held || !input.hold) return [];
  s.depth += dt * (0.44 + s.made * 0.01);
  return s.depth > 1.12 ? fail(s, '連棍子都沾到了') : [];
};
export const release = (s: State): Cue[] => {
  if (s.stage !== 'dip' || !s.held) return [];
  s.held = false;
  if (s.depth < 0.12) return [];
  const off = Math.abs(s.depth - s.want);
  if (off > 0.15) return fail(s, s.depth > s.want ? '沾太多了' : '沾太少了');
  s.stage = 'top';
  const good = off < 0.05;
  s.score += good ? 12 : 6;
  s.perfect += Number(good);
  return [[good ? 'great' : 'good', good ? '剛剛好 +12' : '+6', 320, 130]];
};
export const digit = (s: State, n: number): Cue[] => {
  if (s.stage !== 'top' || n > 3) return [];
  s.put = n - 1;
  if (s.put !== s.top) return fail(s, '配料撒錯了');
  s.made++;
  s.score += 5;
  s.stage = 'go';
  s.wait = 0.9;
  return [['good', '+5', 320, 180]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = hitAt(buttons, at);
  if (i >= 0) return digit(s, i + 1);
  if (s.stage === 'dip') s.held = true;
  return [];
};
