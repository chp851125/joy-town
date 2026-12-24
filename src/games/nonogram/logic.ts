import { pick, type Random } from '../../game-kit/random';

/** 數織。旁邊的數字是連續塗滿幾格，照線索把圖塗出來。每一題都不用猜就解得開。 */
export interface Puzzle { name: string; rows: string[] }
export const sizes = [
  { name: '小圖 5×5', list: [
    { name: '愛心', rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
    { name: '小船', rows: ['..#..', '..##.', '..#..', '#####', '.###.'] },
    { name: '蘑菇', rows: ['.###.', '#####', '#####', '..#..', '.###.'] },
    { name: '房子', rows: ['..#..', '.###.', '#####', '##.##', '##.##'] },
    { name: '小狗', rows: ['##...', '.#...', '.####', '.####', '.#..#'] },
    { name: '杯子', rows: ['####.', '#####', '####.', '####.', '.##..'] },
  ] },
  { name: '中圖 8×8', list: [
    { name: '貓咪', rows: ['#......#', '##....##', '########', '#.####.#', '########', '###..###', '.######.', '..####..'] },
    { name: '杯子蛋糕', rows: ['....#...', '...###..', '..#####.', '.#######', '########', '.#.##.#.', '.######.', '..####..'] },
    { name: '小鴨', rows: ['...###..', '..##.#..', '..######', '...###..', '#..###..', '#######.', '.######.', '..####..'] },
    { name: '櫻桃', rows: ['.....##.', '....###.', '...#.#..', '..#..#..', '.##..##.', '####.###', '####.###', '.##..##.'] },
    { name: '雨傘', rows: ['...##...', '..####..', '.######.', '########', '#..#..#.', '...#....', '.#.#....', '.###....'] },
    { name: '魚', rows: ['..###...', '.######.', '##.####.', '########', '########', '.######.', '..###.##', '......#.'] },
  ] },
  { name: '大圖 10×10', list: [
    { name: '冰淇淋', rows: ['...####...', '..######..', '.########.', '.###.####.', '##########', '.########.', '..#.##.#..', '..######..', '...####...', '....##....'] },
    { name: '小熊', rows: ['.##....##.', '####..####', '##########', '.########.', '##.####.##', '##########', '####..####', '###....###', '.###..###.', '..######..'] },
    { name: '蝸牛', rows: ['.........#', '..####..#.', '.######.##', '##.##.####', '##.#.##.##', '##.####.##', '###....###', '.########.', '##########', '.########.'] },
    { name: '刨冰', rows: ['....##....', '...####...', '..######..', '.########.', '##########', '.########.', '..######..', '...####...', '....##....', '..######..'] },
    { name: '聖誕樹', rows: ['....##....', '...####...', '..######..', '...####...', '..######..', '.########.', '..######..', '.########.', '##########', '....##....'] },
    { name: '兔子', rows: ['.##....##.', '.##....##.', '.##....##.', '.##.##.##.', '.########.', '##########', '##.####.##', '##########', '####..####', '.########.'] },
  ] },
] satisfies { name: string; list: Puzzle[] }[];
export const cluesOf = (line: boolean[]) => {
  const list: number[] = [];
  line.forEach((on, i) => on && (line[i - 1] ? list[list.length - 1]!++ : list.push(1)));
  return list.length ? list : [0];
};
export interface State { size: number; n: number; name: string; answer: boolean[]; rows: number[][]; cols: number[][]; /** 0 空白、1 塗滿、2 打叉 */ cells: number[]; hints: number; time: number }
export const line = (n: number, i: number, column: boolean) => Array.from({ length: n }, (_, k) => (column ? k * n + i : i * n + k));
export const load = (size: number, puzzle: Puzzle): State => {
  const n = puzzle.rows.length;
  const answer = puzzle.rows.flatMap((r) => [...r].map((x) => x === '#'));
  const clues = (column: boolean) => Array.from({ length: n }, (_, i) => cluesOf(line(n, i, column).map((k) => answer[k]!)));
  return { size, n, name: puzzle.name, answer, rows: clues(false), cols: clues(true), cells: Array<number>(n * n).fill(0), hints: 0, time: 0 };
};
export const create = (size: number, random: Random, not = '') => load(size, pick(sizes[size]!.list.filter((x) => x.name !== not), random));
export const lineDone = (s: State, i: number, column: boolean) => String(cluesOf(line(s.n, i, column).map((k) => s.cells[k] === 1))) === String((column ? s.cols : s.rows)[i]);
export const isDone = (s: State) => s.rows.every((_, i) => lineDone(s, i, false) && lineDone(s, i, true));
/** 打開一格正確答案：先改錯的，再補沒塗的 */
export const hint = (s: State, random: Random) => {
  const wrong = s.cells.flatMap((c, i) => ((c === 1) !== s.answer[i] && (c === 1 || s.answer[i]) ? [i] : []));
  if (!wrong.length) return -1;
  const bad = wrong.filter((i) => s.cells[i] === 1);
  const i = pick(bad.length ? bad : wrong, random);
  s.cells[i] = s.answer[i] ? 1 : 2;
  s.hints++;
  return i;
};
/** 只用「一行一行推」的方法解。解得完就代表不用猜，測試時確認每一題。 */
export const solve = (s: State) => {
  const cells = Array<number>(s.n * s.n).fill(0);
  const fits = (clues: number[], now: number[]): number[][] => {
    const all: number[][] = [];
    const go = (at: number, k: number, list: number[]) => {
      if (k === clues.length || !clues[k]) {
        const full = [...list, ...Array<number>(now.length - list.length).fill(2)];
        if (full.every((x, i) => !now[i] || now[i] === x)) all.push(full);
        return;
      }
      for (let start = at; start + clues[k]! <= now.length; start++) {
        const next = [...list, ...Array<number>(start - list.length).fill(2), ...Array<number>(clues[k]!).fill(1)];
        if (next.length < now.length) next.push(2);
        go(next.length, k + 1, next);
      }
    };
    go(0, 0, []);
    return all;
  };
  for (let moved = true; moved; ) {
    moved = false;
    for (const column of [false, true]) for (let i = 0; i < s.n; i++) {
      const at = line(s.n, i, column);
      const all = fits((column ? s.cols : s.rows)[i]!, at.map((k) => cells[k]!));
      at.forEach((k, j) => {
        if (cells[k] || !all.length || !all.every((x) => x[j] === all[0]![j])) return;
        cells[k] = all[0]![j]!;
        moved = true;
      });
    }
  }
  return cells;
};
export const score = (s: State) => Math.max(20, [100, 250, 500][s.size]! - s.hints * 30 - Math.floor(s.time / [2, 3, 3][s.size]!));
