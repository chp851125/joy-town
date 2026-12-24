/** 章魚燒攤的規則，不碰畫面，方便測試 */
export const ROUND = 90;
/** 一面烤熟的秒數，以及熟了之後多久會焦 */
export const SIDE = 3;
export const GRACE = 5;
export const HOLES = 8;
export const QUEUE = 3;

export type Stage = 'empty' | 'batter' | 'first' | 'second' | 'burnt';
export interface Hole {
  stage: Stage;
  t: number;
}
export interface Customer {
  id: number;
  who: number;
  order: number;
  got: number;
  patience: number;
  maxPatience: number;
}
export interface State {
  time: number;
  score: number;
  served: number;
  lives: number;
  holes: Hole[];
  customers: Customer[];
  /** 已經起鍋、等客人來拿的 */
  stock: number;
  nextCustomer: number;
  arrived: number;
}
export type Tap = 'batter' | 'octopus' | 'wait' | 'flip' | 'serve' | 'trash';
export type Event = { type: 'paid'; customer: Customer; amount: number } | { type: 'left'; customer: Customer } | { type: 'burnt'; hole: number };

export const create = (): State => ({
  time: ROUND,
  score: 0,
  served: 0,
  lives: 3,
  holes: Array.from({ length: HOLES }, () => ({ stage: 'empty', t: 0 })),
  customers: [],
  stock: 0,
  nextCustomer: 0.5,
  arrived: 0,
});

export const isOver = (s: State) => s.lives <= 0 || s.time <= 0;
export const isReady = (hole: Hole) => (hole.stage === 'first' || hole.stage === 'second') && hole.t >= SIDE;

export const tap = (s: State, index: number): Tap | undefined => {
  const hole = s.holes[index];
  if (!hole || isOver(s)) return;
  const to = (stage: Stage) => Object.assign(hole, { stage, t: 0 });
  switch (hole.stage) {
    case 'empty':
      to('batter');
      return 'batter';
    case 'batter':
      to('first');
      return 'octopus';
    case 'burnt':
      to('empty');
      return 'trash';
    case 'first':
      if (!isReady(hole)) return 'wait';
      to('second');
      return 'flip';
    case 'second':
      if (!isReady(hole)) return 'wait';
      to('empty');
      s.stock++;
      return 'serve';
  }
};

export const step = (s: State, dt: number, random: () => number): Event[] => {
  const events: Event[] = [];
  s.time = Math.max(0, s.time - dt);

  s.holes.forEach((hole, i) => {
    if (hole.stage !== 'first' && hole.stage !== 'second') return;
    hole.t += dt;
    if (hole.t > SIDE + GRACE) {
      Object.assign(hole, { stage: 'burnt', t: 0 });
      events.push({ type: 'burnt', hole: i });
    }
  });

  s.nextCustomer -= dt;
  if (s.nextCustomer <= 0 && s.customers.length < QUEUE) {
    const progress = 1 - s.time / ROUND;
    const order = 2 + Math.floor(random() * (2 + progress * 3));
    const patience = 20 + order * 3 - progress * 5;
    const last = s.customers.at(-1)?.who;
    const pick = Math.floor(random() * 3);
    s.customers.push({ id: s.arrived++, who: pick === last ? (pick + 1) % 3 : pick, order, got: 0, patience, maxPatience: patience });
    s.nextCustomer = 9 - progress * 4;
  }

  /* 起鍋的先給排最前面、還沒拿滿的客人 */
  for (const customer of s.customers) {
    const give = Math.min(s.stock, customer.order - customer.got);
    customer.got += give;
    s.stock -= give;
    customer.patience -= dt;
  }
  s.customers = s.customers.filter((customer) => {
    if (customer.got >= customer.order) {
      const amount = customer.order * 10 + Math.max(0, Math.round((customer.patience / customer.maxPatience) * 10));
      s.score += amount;
      s.served++;
      events.push({ type: 'paid', customer, amount });
      return false;
    }
    if (customer.patience <= 0) {
      s.lives--;
      events.push({ type: 'left', customer });
      return false;
    }
    return true;
  });
  return events;
};
