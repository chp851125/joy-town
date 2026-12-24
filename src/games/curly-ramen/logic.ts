import { int, shuffle, type Random } from '../../game-kit/random';

/** 煮泡麵。三口鍋子計時，煮好倒進碗裡，照客人的單子加料再端出去。 */
export const toppings = ['蛋', '蔥花', '魚板', '海苔', '玉米'] as const;
export const soups = ['醬油', '味噌', '辣味'] as const;
export const COOK = { ready: 4, soft: 8.5, burnt: 13 };
export const DAY = 120;
export interface Order { guest: number; soup: number; toppings: number[]; patience: number; full: number }
export interface Pot { soup: number; t: number }
export interface State { pots: (Pot | null)[]; bowl?: { soup: number; quality: number; toppings: number[] }; orders: (Order | null)[]; next: number; time: number; score: number; hearts: number; served: number; soup: number }
export const create = (): State => ({ pots: [null, null, null], orders: [null, null, null], next: 0.5, time: DAY, score: 0, hearts: 3, served: 0, soup: 0 });
export const stateOf = (pot: Pot) => (pot.t < COOK.ready ? 'raw' : pot.t < COOK.soft ? 'ready' : pot.t < COOK.burnt ? 'soft' : 'burnt');
/** 空鍋放麵；有麵的鍋子倒進碗裡 */
export const usePot = (s: State, i: number): 'start' | 'pour' | 'busy' | 'raw' | 'burnt' => {
  const pot = s.pots[i];
  if (!pot) {
    s.pots[i] = { soup: s.soup, t: 0 };
    return 'start';
  }
  const now = stateOf(pot);
  if (now === 'raw') return 'raw';
  if (now === 'burnt') {
    s.pots[i] = null;
    return 'burnt';
  }
  if (s.bowl) return 'busy';
  s.bowl = { soup: pot.soup, quality: now === 'ready' ? 1 : 0.6, toppings: [] };
  s.pots[i] = null;
  return 'pour';
};
export const addTopping = (s: State, i: number) => {
  if (!s.bowl || s.bowl.toppings.includes(i)) return false;
  s.bowl.toppings.push(i);
  return true;
};
export const matches = (s: State, order: Order) => Boolean(s.bowl) && s.bowl!.soup === order.soup && s.bowl!.toppings.length === order.toppings.length && order.toppings.every((x) => s.bowl!.toppings.includes(x));
/** 送錯不會收，回傳 -1 */
export const serve = (s: State, seat: number) => {
  const order = s.orders[seat];
  if (!order || !s.bowl) return -1;
  if (!matches(s, order)) {
    order.patience -= 4;
    return -1;
  }
  const points = Math.round((20 + order.toppings.length * 8) * s.bowl.quality + (order.patience / order.full) * 20);
  s.score += points;
  s.served++;
  s.orders[seat] = null;
  s.bowl = undefined;
  s.next = Math.min(s.next, 2);
  return points;
};
export const step = (s: State, dt: number, random: Random): ('come' | 'leave' | 'ready')[] => {
  const events: ('come' | 'leave' | 'ready')[] = [];
  s.time = Math.max(0, s.time - dt);
  for (const pot of s.pots) {
    if (!pot) continue;
    const before = stateOf(pot);
    pot.t += dt;
    if (before === 'raw' && stateOf(pot) === 'ready') events.push('ready');
  }
  s.orders.forEach((order, i) => {
    if (!order || (order.patience -= dt) > 0) return;
    s.orders[i] = null;
    s.hearts--;
    events.push('leave');
  });
  if ((s.next -= dt) <= 0 && s.time > 8) {
    const seat = s.orders.indexOf(null);
    s.next = Math.max(4.5, 9 - (DAY - s.time) / 26);
    if (seat >= 0) {
      const full = Math.max(22, 34 - (DAY - s.time) / 12);
      const count = int(1, s.time > 90 ? 2 : 3, random);
      s.orders[seat] = { guest: int(0, 4, random), soup: int(0, 2, random), toppings: shuffle([0, 1, 2, 3, 4], random).slice(0, count), patience: full, full };
      events.push('come');
    }
  }
  return events;
};
export const isOver = (s: State) => s.hearts <= 0 || (!s.time && s.orders.every((x) => !x));
