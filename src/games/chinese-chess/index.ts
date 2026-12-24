import { O } from '../../art/draw';
import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [136, 33, 46];
const words: Record<string, string> = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '包', p: '卒' };
export default versusGame('#a9d9c4', ({ kit, p, fx }) => {
  let s = rules.create();
  let past: rules.State[] = [];
  let seen: string[] = [];
  let picked = -1;
  let last: rules.Move | undefined;
  let state: ReturnType<typeof rules.status> = 'play';
  let options: rules.Move[] = [];
  let level = 0;
  const spot = (i: number) => [X + (i % rules.W) * C, Y + Math.floor(i / rules.W) * C] as const;
  const refresh = () => {
    state = rules.status(s, seen);
    options = rules.moves(s);
    picked = -1;
  };
  const go = (m: rules.Move) => {
    if (s.board[m.to]) fx.pop(...spot(m.to), '#ff7f96');
    past.push(s);
    s = rules.play(s, m);
    seen.push(rules.keyOf(s));
    last = m;
    refresh();
    if (state === 'check') fx.say(320, 240, '將軍！');
  };
  return {
    start(i) {
      level = i;
      s = rules.create();
      past = [];
      seen = [rules.keyOf(s)];
      last = undefined;
      refresh();
    },
    mine: () => s.red,
    reply(i) {
      const m = rules.think(s, i, Math.random);
      if (m) go(m);
    },
    result() {
      if (state !== 'lost' && state !== 'draw') return undefined;
      const taken = rules.captured(s);
      if (state === 'draw') return { score: taken + 50, title: '和棋', text: '兩邊的將軍約好去喝茶。' };
      return s.red ? { score: taken, title: '被將死了', text: '帥說沒關係，再擺一盤。' } : { score: taken + 150 * (level + 1), title: '將死！', text: '旁邊看棋的阿伯點了點頭。' };
    },
    hud: () => [rules.captured(s), state === 'check' ? '將軍！' : s.red ? '輪到你（紅色）' : '電腦思考中'],
    undo() {
      if (past.length < 2) return false;
      past.pop();
      s = past.pop()!;
      seen.splice(-2);
      last = undefined;
      refresh();
      return true;
    },
    draw() {
      const [w, h] = [C * 8, C * 9];
      p.box(X - 28, Y - 27, w + 56, h + 54, 14, '#ffe0ae', 4);
      const ink = '#b57a52';
      for (let y = 0; y < 10; y++) p.line([X, Y + y * C, X + w, Y + y * C], ink, 2);
      for (let x = 0; x < 9; x++) for (const [a, b] of x % 8 ? [[0, 4], [5, 9]] as const : [[0, 9]] as const) p.line([X + x * C, Y + a * C, X + x * C, Y + b * C], ink, 2);
      for (const y of [0, 7]) { p.line([X + 3 * C, Y + y * C, X + 5 * C, Y + (y + 2) * C], ink, 2); p.line([X + 5 * C, Y + y * C, X + 3 * C, Y + (y + 2) * C], ink, 2); }
      p.text('楚　河', X + 1.9 * C, Y + 4.5 * C, 22, ink);
      p.text('漢　界', X + 6.1 * C, Y + 4.5 * C, 22, ink);
      if (last) for (const i of [last.from, last.to]) p.ball(...spot(i), 23, '#ffd23f90', 0);
      const targets = options.filter((m) => m.from === picked).map((m) => m.to);
      s.board.forEach((x, i) => {
        const [cx, cy] = spot(i);
        if (x) {
          const up = i === picked ? 5 : 0;
          const color = rules.isRed(x) ? '#d93a52' : O;
          p.ball(cx, cy + 2, 20, '#d9a86a', 0);
          p.ball(cx, cy - up, 20, i === picked ? '#fff1b8' : '#fffaf0', 3);
          p.arc(cx, cy - up, 16, 0, Math.PI * 2, color, 1.5);
          p.text(words[x]!, cx, cy + 1 - up, 23, color);
        }
        if (targets.includes(i)) x ? p.arc(cx, cy, 23, 0, Math.PI * 2, '#3f9e55', 4) : p.ball(cx, cy, 7, '#3f9e55', 0);
      });
    },
    down(at) {
      const [x, y] = [Math.round((at.x - X) / C), Math.round((at.y - Y) / C)];
      if (x < 0 || x > 8 || y < 0 || y > 9) return;
      const i = y * rules.W + x;
      const m = options.find((o) => o.from === picked && o.to === i);
      if (m) {
        go(m);
        return kit.sound('good');
      }
      picked = rules.isRed(s.board[i]!) ? i : -1;
      kit.sound('tap');
    },
  };
});
