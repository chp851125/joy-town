import { shuffle, type Random } from '../../game-kit/random';

/**
 * 點心落落。點心一盤一盤掉下來，排滿一層就收走。
 * 形狀從兩格到五格都有；果凍落地後會一顆顆往下滲，可以拿來補洞。
 */
export const [W, H] = [9, 14];
export const snacks = [
  { name: '糰子串', cells: [[-1, 0], [0, 0], [1, 0]] },
  { name: '三角飯糰', cells: [[0, 0], [1, 0], [0, 1]] },
  { name: '麻吉', cells: [[0, 0], [1, 0]] },
  { name: '吐司', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { name: '鯛魚燒', cells: [[-1, 0], [0, 0], [1, 0], [1, 1]] },
  { name: '小餅乾', cells: [[-1, 1], [-1, 0], [0, 0], [1, 0]] },
  { name: '甜甜圈', cells: [[-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]] },
  { name: '果凍', cells: [[0, 0], [1, 0], [0, 1]] },
] as const;
export const JELLY = 7;
export interface Piece { kind: number; x: number; y: number; cells: [number, number][] }
export interface State { grid: number[]; now: Piece; next: number; bag: number[]; timer: number; score: number; lines: number; combo: number; over: boolean }
const draw = (s: Pick<State, 'bag'>, random: Random) => {
  if (!s.bag.length) s.bag = shuffle([0, 0, 1, 1, 2, 3, 3, 4, 5, 6, 7], random);
  return s.bag.pop()!;
};
const spawn = (kind: number): Piece => ({ kind, x: 4, y: 0, cells: snacks[kind]!.cells.map(([x, y]) => [x, y]) });
export const create = (random: Random): State => {
  const s = { grid: Array<number>(W * H).fill(-1), bag: [] as number[], timer: 0, score: 0, lines: 0, combo: 0, over: false } as unknown as State;
  s.now = spawn(draw(s, random));
  s.next = draw(s, random);
  return s;
};
export const fits = (s: State, piece: Piece) => piece.cells.every(([dx, dy]) => {
  const [x, y] = [piece.x + dx, piece.y + dy];
  return x >= 0 && x < W && y < H && (y < 0 || s.grid[y * W + x]! < 0);
});
export const shift = (s: State, dx: number, dy = 0) => {
  const piece = { ...s.now, x: s.now.x + dx, y: s.now.y + dy };
  if (s.over || !fits(s, piece)) return false;
  s.now = piece;
  return true;
};
/** 轉了會卡到就試著往旁邊挪一格 */
export const rotate = (s: State) => {
  const cells = s.now.cells.map(([x, y]): [number, number] => [-y, x]);
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0]] as const) {
    const piece = { ...s.now, cells, x: s.now.x + dx, y: s.now.y + dy };
    if (!fits(s, piece)) continue;
    s.now = piece;
    return true;
  }
  return false;
};
export const landing = (s: State) => {
  const piece = { ...s.now };
  while (fits(s, { ...piece, y: piece.y + 1 })) piece.y++;
  return piece;
};
const lock = (s: State, random: Random): number[] => {
  const cells = [...s.now.cells].sort((a, b) => b[1] - a[1]);
  for (const [dx, dy] of cells) {
    const x = s.now.x + dx;
    let y = s.now.y + dy;
    /* 果凍每一顆各自往下掉到底 */
    if (s.now.kind === JELLY) while (y + 1 < H && s.grid[(y + 1) * W + x]! < 0) y++;
    if (y < 0) s.over = true;
    else s.grid[y * W + x] = s.now.kind;
  }
  const full = Array.from({ length: H }, (_, y) => y).filter((y) => s.grid.slice(y * W, y * W + W).every((c) => c >= 0));
  for (const y of full) {
    s.grid.splice(y * W, W);
    s.grid.unshift(...Array<number>(W).fill(-1));
  }
  s.combo = full.length ? s.combo + 1 : 0;
  s.lines += full.length;
  s.score += full.length ? full.length * full.length * 50 + (s.combo - 1) * 20 : 5;
  s.now = spawn(s.next);
  s.next = draw(s, random);
  s.timer = 0;
  if (!fits(s, s.now)) s.over = true;
  return full;
};
export const pace = (s: State) => Math.max(0.12, 0.8 - Math.floor(s.lines / 6) * 0.06);
/** 落地時回傳收走的層，還沒落地是 undefined */
export const step = (s: State, dt: number, fast: boolean, random: Random): number[] | undefined => {
  if (s.over) return undefined;
  s.timer += fast ? Math.max(dt, (dt * pace(s)) / 0.05) : dt;
  if (s.timer < pace(s)) return undefined;
  s.timer = 0;
  return shift(s, 0, 1) ? undefined : lock(s, random);
};
export const drop = (s: State, random: Random) => {
  if (s.over) return [];
  s.now = landing(s);
  return lock(s, random);
};
