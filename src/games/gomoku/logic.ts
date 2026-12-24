import type { Random } from '../../game-kit/random';

/** 13×13，先連成五顆贏。1 是玩家，-1 是電腦。 */
export const SIZE = 13;
export interface State { board: number[]; turn: 1 | -1; last: number; line: number[] }
export const create = (): State => ({ board: Array<number>(SIZE * SIZE).fill(0), turn: 1, last: -1, line: [] });
const ways = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
const walk = (board: number[], at: number, dx: number, dy: number, side: number) => {
  const cells: number[] = [];
  let [x, y] = [(at % SIZE) + dx, Math.floor(at / SIZE) + dy];
  while (x >= 0 && x < SIZE && y >= 0 && y < SIZE && board[y * SIZE + x] === side) {
    cells.push(y * SIZE + x);
    x += dx;
    y += dy;
  }
  const open = x >= 0 && x < SIZE && y >= 0 && y < SIZE && board[y * SIZE + x] === 0;
  return { cells, open };
};
export const play = (s: State, at: number) => {
  if (s.board[at] || s.line.length) return false;
  s.board[at] = s.turn;
  s.last = at;
  for (const [dx, dy] of ways) {
    const line = [at, ...walk(s.board, at, dx, dy, s.turn).cells, ...walk(s.board, at, -dx, -dy, s.turn).cells];
    if (line.length >= 5) s.line = line;
  }
  s.turn = -s.turn as 1 | -1;
  return true;
};
export const isFull = (s: State) => s.board.every(Boolean);
/** 下在這格能形成多好的連線 */
export const shape = (board: number[], at: number, side: number) => {
  let total = 0;
  let strong = 0;
  for (const [dx, dy] of ways) {
    const [a, b] = [walk(board, at, dx, dy, side), walk(board, at, -dx, -dy, side)];
    const count = a.cells.length + b.cells.length + 1;
    const open = Number(a.open) + Number(b.open);
    const value = count >= 5 ? 100000 : !open ? 0 : count === 4 ? (open === 2 ? 12000 : 1500) : count === 3 ? (open === 2 ? 1300 : 120) : count === 2 ? (open === 2 ? 100 : 12) : 2;
    if (value >= 1300) strong++;
    total += value;
  }
  /* 同時做出兩條威脅，對手擋不住 */
  return total + (strong > 1 ? 6000 : 0);
};
/** 困難用：只看比較重要的幾格，輪流往後想 depth 步，越後面看越少格 */
const look = (board: number[], side: number, depth: number, low = -Infinity, high = Infinity): { at: number; value: number } => {
  const near = (at: number) => {
    const [x, y] = [at % SIZE, Math.floor(at / SIZE)];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < SIZE && y + dy >= 0 && y + dy < SIZE && board[(y + dy) * SIZE + x + dx]) return true;
    return false;
  };
  const list: { at: number; attack: number; defend: number }[] = [];
  board.forEach((x, at) => {
    if (!x && near(at)) list.push({ at, attack: shape(board, at, side), defend: shape(board, at, -side) });
  });
  if (!list.length) return { at: board.indexOf(0), value: 0 };
  const win = list.find((x) => x.attack >= 100000);
  if (win) return { at: win.at, value: 1000000 + depth };
  if (!depth) return { at: -1, value: Math.max(...list.map((x) => x.attack)) - Math.max(...list.map((x) => x.defend)) * 0.6 };
  /* 對手差一顆就贏，只能擋 */
  const must = list.filter((x) => x.defend >= 100000);
  const next = (must.length ? must : list).sort((a, b) => b.attack * 1.1 + b.defend - a.attack * 1.1 - a.defend).slice(0, depth > 4 ? 6 : depth > 2 ? 5 : 4);
  let best = { at: next[0]!.at, value: -Infinity };
  for (const x of next) {
    board[x.at] = side;
    const extra = (x.attack + x.defend) * 0.02;
    const value = extra - look(board, -side, depth - 1, extra - high, extra - Math.max(low, best.value)).value;
    board[x.at] = 0;
    if (value > best.value) best = { at: x.at, value };
    if (value >= high) break;
  }
  return best;
};
export const think = (s: State, level: number, random: Random) => {
  const empty = s.board.flatMap((x, i) => (x ? [] : [i]));
  if (empty.length === s.board.length) return Math.floor(s.board.length / 2);
  const middle = (SIZE - 1) / 2;
  const rated = empty.map((at) => {
    const attack = shape(s.board, at, s.turn);
    const defend = shape(s.board, at, -s.turn);
    const centre = -Math.hypot((at % SIZE) - middle, Math.floor(at / SIZE) - middle);
    const noise = [260, 25, 0][level]! * random();
    /* 簡單的電腦有時會沒看到你快連線了 */
    const blind = level === 0 && defend < 20000 && random() < 0.35 ? 0.1 : 1;
    return { at, value: attack * 1.1 + defend * blind * (level === 2 ? 1 : 0.85) + centre + noise };
  });
  if (level < 2) return rated.reduce((a, b) => (b.value > a.value ? b : a)).at;
  return look([...s.board], s.turn, 6).at;
};
