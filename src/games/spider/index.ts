import { patienceGame, type Spot } from '../../game-kit/patience-ui';
import { spider } from './logic';

const spots: Spot[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ x: 12 + i * 62, y: 12, fan: 25 })),
  { x: 12, y: 398 },
  { x: 90, y: 398, mark: 'K–A' },
];
export default patienceGame({
  rules: spider(1),
  levels: [
    { label: '簡單：一種花色', rules: spider(1) },
    { label: '普通：兩種花色', rules: spider(2) },
    { label: '困難：四種花色', rules: spider(4) },
  ],
  spots,
  cardWidth: 56,
  color: '#a9b8ff',
  won: '八串都排好了，蜘蛛很滿意。',
});
