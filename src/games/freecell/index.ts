import { patienceGame, type Spot } from '../../game-kit/patience-ui';
import { rules } from './logic';

const x = (i: number) => 14 + i * 78;
const spots: Spot[] = [
  ...[0, 1, 2, 3].map((i) => ({ x: x(i) - 6, y: 14 })),
  ...[4, 5, 6, 7].map((i) => ({ x: x(i) + 6, y: 14, mark: 'A' })),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: x(i), y: 114, fan: 26 })),
];
export default patienceGame({ rules, spots, color: '#8fc7e8', won: '四個空格終於可以休息了。' });
