/** 麻糬跳繩的規則，不碰畫面，方便測試 */
export const AIR_TIME = 0.5;
export const JUMP_HEIGHT = 78;
/** 繩子掃過時，腳至少要離地這麼高 */
export const CLEARANCE = 14;
/** 落地前這段時間內按跳，落地後會立刻起跳 */
const BUFFER = 0.09;

export interface State {
  /** 繩子的位置，0 是掃過地面，0.5 是在頭頂 */
  phase: number;
  /** 甩一圈的秒數 */
  period: number;
  count: number;
  /** 離地高度與起跳後經過的時間，-1 代表站在地上 */
  y: number;
  air: number;
  buffer: number;
  tripped: boolean;
}
export type Event = 'jump' | 'pass' | 'trip';

export const create = (): State => ({ phase: 0.02, period: 1.7, count: 0, y: 0, air: -1, buffer: 0, tripped: false });

/** 越跳越快；10 下之後有三成機率突然變快或變慢 */
export const nextPeriod = (count: number, random: () => number) => {
  const base = Math.max(0.8, 1.5 - count * 0.025);
  if (count < 10 || random() > 0.3) return base;
  return random() < 0.5 ? Math.max(0.68, base * 0.8) : base * 1.35;
};

export const jump = (s: State) => {
  s.buffer = BUFFER;
};

export const step = (s: State, dt: number, random: () => number): Event[] => {
  const events: Event[] = [];
  if (s.tripped) return events;
  if (s.air >= 0) {
    s.air += dt;
    if (s.air >= AIR_TIME) s.air = -1;
  }
  if (s.air < 0 && s.buffer > 0) {
    s.air = 0;
    s.buffer = 0;
    events.push('jump');
  }
  s.buffer = Math.max(0, s.buffer - dt);
  const t = s.air < 0 ? 0 : s.air / AIR_TIME;
  s.y = 4 * JUMP_HEIGHT * t * (1 - t);

  s.phase += dt / s.period;
  if (s.phase >= 1) {
    s.phase -= 1;
    if (s.y < CLEARANCE) {
      s.phase = 0;
      s.tripped = true;
      events.push('trip');
    } else {
      s.count++;
      s.period = nextPeriod(s.count, random);
      events.push('pass');
    }
  }
  return events;
};
