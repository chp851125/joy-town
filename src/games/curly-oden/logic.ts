import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 串關東煮。鍋裡的料會漂來漂去，照單子的順序一個一個串起來。 */
export const kinds = ['白蘿蔔', '貢丸', '黑輪', '米血', '玉米', '高麗菜捲'];
export const POT = { x: 306, y: 280, rx: 268, ry: 128 };
export interface Bit { id: number; kind: number; x: number; y: number; vx: number; vy: number; sink: number }
export interface State extends Basic { hearts: number; time: number; bits: Bit[]; want: number[]; got: number[]; patience: number; most: number; made: number; wait: number; next: number }
const add = (s: State, kind: number, random: Random) => {
  const [a, d] = [random() * 6.28, Math.sqrt(random()) * 0.75];
  s.bits.push({ id: s.next++, kind, x: POT.x + Math.cos(a) * d * POT.rx, y: POT.y + Math.sin(a) * d * POT.ry, vx: between(-34, 34, random), vy: between(-20, 20, random), sink: random() * 6 });
};
const order = (s: State, random: Random) => {
  s.want = Array.from({ length: Math.min(5, 3 + Math.floor(s.made / 4)) }, () => int(0, 5, random));
  s.got = [];
  s.most = s.patience = Math.max(7, 14 - s.made * 0.35);
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, time: 90, bits: [], want: [], got: [], patience: 0, most: 0, made: 0, wait: 0, next: 0 };
  for (let i = 0; i < 14; i++) add(s, i % 6, random);
  order(s, random);
  return s;
};
/** 沉到湯裡的時候夾不到 */
export const isUp = (b: Bit) => Math.sin(b.sink) > -0.72;
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  const fast = 1 + s.made * 0.05;
  for (const b of s.bits) {
    b.sink += dt * 0.9;
    b.x += b.vx * dt * fast;
    b.y += b.vy * dt * fast;
    const [dx, dy] = [(b.x - POT.x) / POT.rx, (b.y - POT.y) / POT.ry];
    if (Math.hypot(dx, dy) > 0.84 && dx * b.vx + dy * b.vy > 0) {
      b.vx = -dx * between(22, 44, random) + between(-14, 14, random);
      b.vy = -dy * between(14, 28, random) + between(-8, 8, random);
    }
    /* 互相推開一點，才不會疊在一起點不到 */
    for (const c of s.bits) if (c.id > b.id) {
      const gap = Math.hypot(c.x - b.x, c.y - b.y) || 1;
      if (gap > 58) continue;
      const push = ((58 - gap) / gap) * dt * 2.2;
      b.x -= (c.x - b.x) * push;
      b.y -= (c.y - b.y) * push;
      c.x += (c.x - b.x) * push;
      c.y += (c.y - b.y) * push;
    }
  }
  if (s.wait > 0) {
    if ((s.wait -= dt) <= 0) order(s, random);
    return [];
  }
  if ((s.patience -= dt) > 0) return [];
  hurt(s);
  s.wait = 0.7;
  return [['bad', '湯都涼了', 320, 110]];
};
export const press = (s: State, _: Side, random: Random, at?: Spot): Cue[] => {
  if (!at || s.wait > 0) return [];
  const b = s.bits.filter(isUp).map((q) => ({ q, d: Math.hypot(q.x - at.x, q.y - at.y) })).filter((q) => q.d < 40).sort((x, y) => x.d - y.d)[0]?.q;
  if (!b) return [];
  if (b.kind !== s.want[s.got.length]) {
    s.patience -= 2.5;
    return [['bad', '不是這個', b.x, b.y - 30]];
  }
  s.bits = s.bits.filter((q) => q !== b);
  add(s, b.kind, random);
  s.got.push(b.kind);
  if (s.got.length < s.want.length) return [['pop']];
  s.made++;
  const points = s.want.length * 4 + Math.round((s.patience / s.most) * 8);
  s.score += points;
  s.wait = 0.7;
  return [['great', `一串 +${points}`, 320, 110]];
};
