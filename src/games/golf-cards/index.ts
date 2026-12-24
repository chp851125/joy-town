import { chainGame } from '../../game-kit/pick-cards-ui';
import { places } from './logic';

export default chainGame(places, '#a5df94', 60, '一桿進洞。雖然這裡沒有洞，也沒有桿。');
