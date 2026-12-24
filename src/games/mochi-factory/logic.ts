import { hurt, type Basic, type Cue } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 生產線。點心一個一個過來，壞掉的要在紅框裡拍掉，好的放行。 */
export const [GATE, HALF] = [330, 52] as const;
/** flaw 0 是好的，1 焦掉、2 被咬過、3 倒過來、4 長得不一樣 */
export interface Item { x: number; kind: number; flaw: number; gone: number }
export interface State extends Basic { hearts: number; items: Item[]; next: number; speed: number; passed: number; hand: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, items: [], next: 0.3, speed: 150, passed: 0, hand: 0 });
export const press = (s: State): Cue[] => {
  s.hand = 0.18;
  const item = s.items.filter((i) => !i.gone && Math.abs(i.x - GATE) < HALF).sort((a, b) => Math.abs(a.x - GATE) - Math.abs(b.x - GATE))[0];
  if (!item) return [['tap']];
  item.gone = 0.01;
  if (item.flaw) {
    s.score += 3;
    return [['good', '+3', GATE, 190]];
  }
  hurt(s);
  return [['bad', '那個是好的', GATE, 190]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.hand = Math.max(0, s.hand - dt);
  s.speed = Math.min(470, s.speed + dt * 4.2);
  if ((s.next -= dt) <= 0) {
    s.items.push({ x: 700, kind: int(0, 2, random), flaw: random() < 0.36 ? int(1, 4, random) : 0, gone: 0 });
    s.next = between(118, 190, random) / s.speed;
  }
  for (const i of s.items) {
    if (i.gone) {
      i.gone += dt;
      continue;
    }
    const before = i.x;
    i.x -= s.speed * dt;
    if (before >= GATE - HALF && i.x < GATE - HALF) {
      s.passed++;
      if (i.flaw) {
        hurt(s);
        cues.push(['bad', '瑕疵品溜走了', GATE - 90, 190]);
      } else s.score++;
    }
  }
  s.items = s.items.filter((i) => i.x > -50 && i.gone < 0.6);
  return cues;
};
