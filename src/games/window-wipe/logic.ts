import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';

/** 擦窗戶。先抹泡泡，再用刮刀刮乾淨；沒抹過泡泡的地方刮不掉。 */
export const VIEWS = ['清晨的海', '下雨的街', '晚上的山'];
export const [X, Y, W, H] = [60, 40, 520, 360];
export const SOAP = 40;
export const BLADE = 38;
export interface State { view: number; step: 'soap' | 'wipe' | 'done'; soap: Mask; dirt: Mask; score: number }
export const create = (view = 0, score = 0): State => ({ view, step: 'soap', soap: mask(W, H), dirt: mask(W, H), score });
/** 座標從窗戶左上角算起 */
export const stroke = (s: State, a: Point, b: Point): 'soaped' | 'clean' | '' => {
  if (s.step === 'soap') {
    rub(s.soap, a, b, SOAP);
    if (cleaned(s.soap) < 0.97) return '';
    s.step = 'wipe';
    return 'soaped';
  }
  if (s.step === 'wipe') {
    rub(s.dirt, a, b, BLADE);
    if (cleaned(s.dirt) < 0.985) return '';
    s.step = 'done';
    s.score += 100;
    return 'clean';
  }
  return '';
};
export const progress = (s: State) => (s.step === 'done' ? 1 : s.step === 'soap' ? cleaned(s.soap) / 2 : 0.5 + cleaned(s.dirt) / 2);
