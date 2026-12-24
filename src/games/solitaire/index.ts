import { patienceGame, type Spot } from '../../game-kit/patience-ui';
import { rules } from './logic';

const x = (i: number) => 24 + i * 86;
const spots: Spot[] = [
  { x: x(0), y: 14, mark: '↻' },
  { x: x(1), y: 14, wide: 3 },
  ...[3, 4, 5, 6].map((i) => ({ x: x(i), y: 14, mark: 'A' })),
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: x(i), y: 114, fan: 24 })),
];
export default patienceGame({ rules, spots, color: '#7fcf9a', won: '麻糬看完了全程，沒有眨眼。' });
