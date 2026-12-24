import { cleaned, mask, rub, type Mask, type Point } from '../../game-kit/wipe';

/** 擦窗戶。先抹泡泡，再用刮刀刮乾淨；沒抹過泡泡的地方刮不掉。 */
/** 後面幾扇窗戶先有人貼了貼紙，要一張張撕掉 */
export interface Sticker { x: number; y: number; kind: number; off: boolean }
export const VIEWS = ['清晨的海', '下雨的街', '晚上的山', '貓咪咖啡店', '下雪的早上'];
export const [X, Y, W, H] = [60, 40, 520, 360];
export const SOAP = 40;
export const BLADE = 38;
export interface State { view: number; step: 'peel' | 'soap' | 'wipe' | 'done'; stickers: Sticker[]; soap: Mask; dirt: Mask; score: number }
export const create = (view = 0, score = 0): State => ({ view, step: view < 2 ? 'soap' : 'peel', stickers: Array.from({ length: view < 2 ? 0 : view + 2 }, (_, i) => ({ x: 70 + ((i * 151 + view * 60) % 390), y: 60 + ((i * 97 + view * 40) % 240), kind: i % 4, off: false })), soap: mask(W, H), dirt: mask(W, H), score });
/** 撕掉手邊那張貼紙；全部撕完才開始抹泡泡 */
export const peel = (s: State, at: Point) => {
  if (s.step !== 'peel') return undefined;
  const q = s.stickers.findLast((x) => !x.off && Math.hypot(x.x - at.x, x.y - at.y) < 38);
  if (!q) return undefined;
  q.off = true;
  s.score += 5;
  if (s.stickers.every((x) => x.off)) s.step = 'soap';
  return q;
};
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
export const progress = (s: State) => (s.step === 'done' ? 1 : s.step === 'peel' ? 0 : s.step === 'soap' ? cleaned(s.soap) / 2 : 0.5 + cleaned(s.dirt) / 2);
