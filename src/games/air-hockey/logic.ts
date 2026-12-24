import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { clamp } from '../../game-kit/pen';

/** 桌上氣墊球。下面是自己，上面是電腦，先進五球的贏，一共三個對手。 */
export const [LEFT, RIGHT, GOAL, PUCK, PAD] = [56, 424, 72, 17, 30];
export interface Pad { x: number; y: number; vx: number; vy: number }
export interface State { score: number; over: boolean; stage: number; me: Pad; foe: Pad; puck: Pad; mine: number; yours: number; wait: number; shake: number; won: boolean; rally: number; aim: number; think: number; idle: number; free: number }
export const foes = [{ name: '小豬', speed: 230, sharp: 0.35, guest: 4 }, { name: '蛙蛙', speed: 340, sharp: 0.65, guest: 3 }, { name: '橘貓', speed: 470, sharp: 1, guest: 0 }];
export const WIN = 5;
const serve = (s: State, toMe: boolean) => {
  Object.assign(s.puck, { x: 240, y: toMe ? 300 : 180, vx: 0, vy: 0 });
  s.wait = 0.9;
};
const hit = (s: State, p: Pad): boolean => {
  const b = s.puck;
  const [dx, dy] = [b.x - p.x, b.y - p.y];
  const d = Math.hypot(dx, dy) || 1;
  if (d >= PUCK + PAD) return false;
  const [ux, uy] = [dx / d, dy / d];
  b.x = p.x + ux * (PUCK + PAD);
  b.y = p.y + uy * (PUCK + PAD);
  const speed = (b.vx - p.vx) * ux + (b.vy - p.vy) * uy;
  if (speed < 0) {
    b.vx -= 1.85 * speed * ux;
    b.vy -= 1.85 * speed * uy;
  }
  return speed < -30;
};
export const rules: TrayRules<State> = {
  create() {
    const pad = (y: number): Pad => ({ x: 240, y, vx: 0, vy: 0 });
    const s: State = { score: 0, over: false, stage: 0, me: pad(410), foe: pad(70), puck: pad(300), mine: 0, yours: 0, wait: 0, shake: 0, won: false, rally: 0, aim: 240, think: 0, idle: 0, free: 0 };
    serve(s, true);
    return s;
  },
  step(s, dt, random, hand) {
    s.shake = Math.max(0, s.shake - dt);
    const { me, foe, puck } = s;
    const goto = (p: Pad, x: number, y: number, speed: number, top: number, low: number) => {
      const [tx, ty] = [clamp(x, LEFT + PAD, RIGHT - PAD), clamp(y, top, low)];
      const far = Math.hypot(tx - p.x, ty - p.y);
      const k = far ? Math.min(1, (speed * dt) / far) : 0;
      const [nx, ny] = [p.x + (tx - p.x) * k, p.y + (ty - p.y) * k];
      [p.vx, p.vy] = [(nx - p.x) / dt, (ny - p.y) / dt];
      [p.x, p.y] = [nx, ny];
    };
    if (hand.keys || hand.tilt) goto(me, me.x + hand.keys * 60, me.y + hand.tilt * 60, 520, 240 + PAD, 480 - PAD - 6);
    else goto(me, hand.x, hand.y, 1700, 240 + PAD, 480 - PAD - 6);
    const { speed, sharp } = foes[s.stage]!;
    /* 電腦：球在自己半邊就去打，不然守在門前面 */
    if ((s.think -= dt) <= 0) {
      s.think = 0.34 - sharp * 0.2;
      s.aim = puck.x + puck.vx * 0.12 * sharp + (random() - 0.5) * 70 * (1.15 - sharp);
    }
    /* 球被自己壓在角落，先退開 */
    if (s.idle > 0.7 && puck.y < 240) goto(foe, 240, 150, speed, PAD + 6, 240 - PAD);
    else if (puck.y < 232 && puck.vy < 260) goto(foe, s.aim, puck.y < foe.y ? 30 + PAD : puck.y - 12, speed * (puck.y < foe.y ? 0.8 : 1.15), PAD + 6, 240 - PAD);
    else goto(foe, 240 + (s.aim - 240) * 0.6, 62, speed * 0.75, PAD + 6, 240 - PAD);
    if ((s.wait -= dt) > 0) return [];
    if (s.mine >= WIN || s.yours >= WIN) {
      if (s.mine < WIN || s.stage + 1 >= foes.length) {
        s.won = s.mine >= WIN;
        s.over = true;
        return [];
      }
      Object.assign(s, { stage: s.stage + 1, mine: 0, yours: 0 });
      serve(s, true);
      return [['good', `下一位：${foes[s.stage]!.name}`]];
    }
    const cues: Cue[] = [];
    for (let n = 0; n < 4; n++) {
      const h = dt / 4;
      puck.x += puck.vx * h;
      puck.y += puck.vy * h;
      if (puck.x < LEFT + PUCK || puck.x > RIGHT - PUCK) {
        puck.x = clamp(puck.x, LEFT + PUCK, RIGHT - PUCK);
        puck.vx *= -0.9;
        cues.push(['tap']);
      }
      const inGoal = Math.abs(puck.x - 240) < GOAL - 6;
      if (!inGoal && (puck.y < PUCK + 6 || puck.y > 474 - PUCK)) {
        puck.y = clamp(puck.y, PUCK + 6, 474 - PUCK);
        puck.vy *= -0.9;
        cues.push(['tap']);
      }
      for (const p of [me, foe]) if (s.free <= 0 && hit(s, p)) s.rally++, cues.push(['pop']);
      puck.x = clamp(puck.x, LEFT + PUCK - 2, RIGHT - PUCK + 2);
      if (!inGoal) puck.y = clamp(puck.y, PUCK + 4, 476 - PUCK);
    }
    const drag = 0.62 ** dt;
    const v = Math.hypot(puck.vx, puck.vy);
    const k = v > 980 ? (980 / v) * drag : drag;
    puck.vx *= k;
    puck.vy *= k;
    /* 停在中線附近誰都碰不到的話，輕輕推一下 */
    if (v < 14 && Math.abs(puck.y - 240) < 16) puck.vy += puck.y > 240 ? 40 : -40;
    /* 卡在牆邊太久，桌子的風會把球吹開 */
    s.free -= dt;
    s.idle = v < 30 ? s.idle + dt : 0;
    if (s.idle > (puck.y < 240 ? 1.5 : 3)) {
      s.idle = 0;
      s.free = 0.35;
      puck.vx = (240 - puck.x) * 1.2 + (random() - 0.5) * 160;
      puck.vy = puck.y < 240 ? 420 : -520;
    }
    if (puck.y > -PUCK && puck.y < 480 + PUCK) return cues.slice(0, 2);
    const mine = puck.y < 0;
    if (mine) s.mine++;
    else s.yours++;
    s.shake = 0.5;
    if (mine) s.score += 20 + s.stage * 10;
    s.rally = 0;
    const done = s.mine >= WIN || s.yours >= WIN;
    serve(s, !mine);
    if (done) {
      s.wait = 1.6;
      if (mine) s.score += 50 + (WIN - s.yours) * 10;
    }
    return [mine ? ['great', done ? '贏了！' : '進球！', 240, 60] : ['bad', '被進球', 240, 420]];
  },
};
