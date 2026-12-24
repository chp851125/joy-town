import { hitAt, hurt, row, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, pick, type Random } from '../../game-kit/random';

/** 捲捲美甲。照著樣本，選顏色塗指甲，再貼上裝飾。 */
export const colors = ['#ff7f96', '#6fc9f5', '#ffd23f', '#c9a0f5', '#7ddc9a'];
export const gems = ['愛心', '星星', '珍珠'];
/** 前五個是顏色，後三個是裝飾 */
export const tools = row(8, 410, 58, 14, 626, 8);
export const nails = [{ x: 212, y: 252, r: 24 }, { x: 278, y: 164, r: 26 }, { x: 350, y: 140, r: 27 }, { x: 420, y: 162, r: 26 }, { x: 486, y: 216, r: 22 }];
export const guestsCount = 5;
export interface Nail { color: number; gem: number }
export interface State extends Basic { hearts: number; time: number; guest: number; want: Nail[]; got: Nail[]; tool: number; patience: number; most: number; made: number; wait: number }
const order = (s: State, random: Random) => {
  const used = Math.min(5, 2 + Math.floor(s.made / 2));
  const set = colors.map((_, i) => i).sort(() => random() - 0.5).slice(0, used);
  s.want = nails.map(() => ({ color: pick(set, random), gem: random() < Math.min(0.7, 0.2 + s.made * 0.08) ? int(0, 2, random) : -1 }));
  s.got = nails.map(() => ({ color: -1, gem: -1 }));
  s.guest = (s.guest + int(1, 4, random)) % guestsCount;
  s.most = s.patience = Math.max(13, 24 - s.made * 0.9);
  return s;
};
export const create = (random: Random): State => order({ score: 0, over: false, hearts: 3, time: 100, guest: 0, want: [], got: [], tool: 0, patience: 0, most: 0, made: 0, wait: 0 }, random);
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if (s.wait > 0) {
    if ((s.wait -= dt) <= 0) order(s, random);
    return [];
  }
  if ((s.patience -= dt) > 0) return [];
  hurt(s);
  s.wait = 0.8;
  return [['bad', '客人等太久了', 350, 90]];
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 8) return [];
  s.tool = n - 1;
  return [['tap']];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const tool = hitAt(tools, at);
  if (tool >= 0) return digit(s, tool + 1);
  if (!at || s.wait > 0) return [];
  const i = nails.findIndex((q) => Math.hypot(q.x - at.x, q.y - at.y) < q.r + 12);
  if (i < 0) return [];
  const nail = s.got[i]!;
  if (s.tool < 5) Object.assign(nail, { color: s.tool, gem: -1 });
  else if (nail.color < 0) return [['tap', '先塗顏色', nails[i]!.x, nails[i]!.y - 40]];
  else nail.gem = nail.gem === s.tool - 5 ? -1 : s.tool - 5;
  if (!s.want.every((q, k) => q.color === s.got[k]!.color && q.gem === s.got[k]!.gem)) return [['pop']];
  s.made++;
  const points = 20 + Math.round((s.patience / s.most) * 20);
  s.score += points;
  s.wait = 0.9;
  return [['great', `好漂亮 +${points}`, 350, 90]];
};
