import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [96, 16, 56];
export default versusGame('#ffc2d6', ({ kit, p, fx }) => {
  let s = rules.create();
  let past: rules.State[] = [];
  let last = -1;
  let level = 0;
  /** 每顆棋剛翻面的動畫 */
  let turned = Array<number>(64).fill(0);
  let before = 0;
  const go = (at: number) => {
    const side = s.turn;
    if (side === 1) past.push(s);
    for (const i of rules.flips(s.board, at, side)) turned[i] = 1;
    s = rules.play(s, at);
    last = at;
    if (s.turn === side && rules.moves(s).length) fx.say(320, 240, side === 1 ? '電腦沒地方下，再換你' : '你沒地方下，跳過');
  };
  return {
    start(i) {
      level = i;
      s = rules.create();
      past = [];
      last = -1;
      turned = Array<number>(64).fill(0);
    },
    mine: () => s.turn === 1,
    reply(i) {
      const m = rules.think(s, i, Math.random);
      if (m !== undefined) go(m);
    },
    result() {
      if (rules.moves(s).length) return undefined;
      const [me, foe] = [rules.count(s, 1), rules.count(s, -1)];
      return { score: me + (me > foe ? 50 * (level + 1) : 0), title: me > foe ? '你贏了' : me === foe ? '平手' : '輸了', text: `最後 ${me} 比 ${foe}。${me > foe ? '翻臉比翻書快，說的就是你。' : '棋子們翻來翻去，有點暈。'}` };
    },
    hud: () => [rules.count(s, 1), `${s.turn === 1 ? '輪到你（白色）' : '電腦思考中'}，對手 ${rules.count(s, -1)}`],
    undo() {
      const back = past.pop();
      if (back) s = back;
      last = -1;
      return Boolean(back);
    },
    draw(clock) {
      const dt = Math.min(0.05, Math.max(0, clock - before));
      before = clock;
      p.box(X - 8, Y - 8, C * 8 + 16, C * 8 + 16, 12, '#4fa777', 4);
      const options = s.turn === 1 ? rules.moves(s) : [];
      s.board.forEach((x, i) => {
        const [cx, cy] = [X + (i % 8) * C, Y + (i >> 3) * C];
        p.box(cx + 1.5, cy + 1.5, C - 3, C - 3, 6, i === last ? '#b7ecc4' : '#7fcf9a', 0);
        const t = (turned[i] = Math.max(0, turned[i]! - dt * 4));
        if (x) {
          p.oval(cx + C / 2, cy + C / 2, 22 * Math.abs(1 - 2 * t) + 2, 22, (t > 0.5 ? -x : x) > 0 ? '#fffdf8' : '#6b5570');
          if (x > 0 && !t) p.face(cx + C / 2, cy + C / 2 - 2, 0.75, 'flat');
        }
        if (options.includes(i)) p.ball(cx + C / 2, cy + C / 2, 7, '#ffffffb0', 0);
      });
    },
    down(at) {
      const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
      const i = y * 8 + x;
      if (x < 0 || x > 7 || y < 0 || y > 7 || !rules.moves(s).includes(i)) return kit.sound('bad');
      go(i);
      kit.sound('good');
    },
  };
});
