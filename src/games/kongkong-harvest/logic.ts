import { hurt, toward, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { goal } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 收割。割草機一直往前開，左右移動割稻子，閃開石頭和稻草人。 */
export const [COLS, SIZE, LEFT, ME] = [10, 56, 40, 380] as const;
export type Cell = 'rice' | 'cut' | 'rock' | 'crow' | 'gold';
export interface Row { y: number; cells: Cell[] }
export interface State extends Basic { hearts: number; x: number; rows: Row[]; speed: number; safe: number; count: number; path: number }
const row = (s: State, y: number, random: Random): Row => {
  s.path = Math.max(0, Math.min(COLS - 2, s.path + int(-1, 1, random)));
  const blocks = s.count++ < 6 || s.count % 2 ? 0 : Math.min(5, 1 + Math.floor(s.count / 26));
  const cells = Array<Cell>(COLS).fill('rice');
  if (random() < 0.12) cells[int(0, COLS - 1, random)] = 'gold';
  /* 永遠留一條兩格寬的路 */
  for (let i = 0; i < blocks; i++) {
    const c = int(0, COLS - 1, random);
    if (c !== s.path && c !== s.path + 1) cells[c] = random() < 0.5 ? 'rock' : 'crow';
  }
  return { y, cells };
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, x: 320, rows: [], speed: 130, safe: 0, count: 0, path: 4 };
  for (let y = 300; y > -SIZE * 2; y -= SIZE) s.rows.push(row(s, y, random));
  return s;
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  const cues: Cue[] = [];
  s.safe = Math.max(0, s.safe - dt);
  s.speed = Math.min(330, s.speed + dt * 2.6);
  s.x = toward(s.x, Math.max(LEFT + 30, Math.min(600 - 30, goal(s.x, input))), 380 * dt);
  for (const r of s.rows) {
    r.y += s.speed * dt;
    if (r.y + SIZE < ME - 18 || r.y > ME + 12) continue;
    for (let i = Math.floor((s.x - 30 - LEFT) / SIZE); i <= Math.floor((s.x + 30 - LEFT) / SIZE); i++) {
      const cell = r.cells[i];
      const middle = LEFT + i * SIZE + SIZE / 2;
      if (cell === 'rice' || cell === 'gold') {
        r.cells[i] = 'cut';
        s.score += cell === 'gold' ? 20 : 1;
        if (cell === 'gold') cues.push(['good', '大豐收 +20', middle, ME - 40]);
      } else if ((cell === 'rock' || cell === 'crow') && !s.safe && Math.abs(middle - s.x) < 44) {
        r.cells[i] = 'cut';
        s.safe = 1.2;
        hurt(s);
        cues.push(['bad', cell === 'rock' ? '撞到石頭' : '撞到稻草人', s.x, ME - 40]);
      }
    }
  }
  while (s.rows[0]!.y > 500) s.rows.shift();
  while (s.rows.at(-1)!.y > -SIZE) s.rows.push(row(s, s.rows.at(-1)!.y - SIZE, random));
  return cues;
};
