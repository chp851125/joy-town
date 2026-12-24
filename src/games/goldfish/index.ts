import { O } from '../../art/draw';
import { fish as fishArt } from '../../art/props';
import type { CreateGame, Point } from '../../game-kit/types';
import * as rules from './logic';

const colors: Record<rules.Kind, string> = { orange: '#ff7a4d', white: '#ffffff', gold: '#ffc02e' };
interface Note { x: number; y: number; text: string; age: number }

const create: CreateGame = async (kit) => {
  const { ctx } = kit;
  const art = {} as Record<rules.Kind, Awaited<ReturnType<typeof kit.sprite>>>;
  await Promise.all(
    (Object.keys(colors) as rules.Kind[]).map(async (kind) => {
      art[kind] = await kit.sprite(fishArt(0, 0, 1, colors[kind]), 30, rules.kinds[kind].size);
    }),
  );
  let s = rules.create(Math.random);
  let clock = 0;
  let notes: Note[] = [];

  const note = (text: string) => notes.push({ x: s.net.x, y: s.net.y - 50, text, age: 0 });
  /* 用手指玩時網子放在手指上方，才不會被擋住 */
  const place = (p: Point) => {
    s.net.x = Math.max(20, Math.min(620, p.x));
    s.net.y = Math.max(20, Math.min(460, p.y - (p.touch ? 70 : 0)));
  };
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒，紙網 ${s.nets} 張`);
  const broken = () => {
    kit.sound('bad');
    note('破了！');
  };
  const line = (width: number, color: string, path: () => void) => {
    ctx.beginPath();
    path();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const drawFish = (f: rules.Fish) => {
    const { size } = rules.kinds[f.kind];
    const wiggle = Math.sin(clock * (f.scared > 0 ? 24 : 9) + f.y) * 0.08;
    /* 原圖頭朝左；往右游時上下翻轉，眼睛才不會跑到下面 */
    art[f.kind](f.x, f.y, size, f.heading + Math.PI + wiggle, 1, Math.cos(f.heading) > 0 ? -1 : 1);
  };
  const drawNet = () => {
    const { x, y, down, dip } = s.net;
    const R = rules.NET_RADIUS;
    const scale = down ? 1 - Math.min(dip / rules.MIN_DIP, 1) * 0.06 : 1;
    ctx.save();
    ctx.translate(x, y);
    if (!down) {
      ctx.fillStyle = '#2b86a530';
      ctx.beginPath();
      ctx.arc(8, 14, R, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    const handle = () => (ctx.moveTo(R * 0.74, R * 0.74), ctx.lineTo(R * 1.75, R * 1.75));
    line(20, O, handle);
    line(12, '#ff8fa3', handle);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle = down ? '#d9f4fb70' : '#ffffffb8';
    ctx.fill();
    /* 紙越濕，裂痕越多 */
    const cracks = Math.floor((100 - s.paper) / 15);
    for (let i = 0; i < cracks; i++) {
      const a = i * 2.4;
      line(3, '#5b3a4888', () => {
        ctx.moveTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9);
        ctx.lineTo(Math.cos(a + 0.3) * R * 0.6, Math.sin(a + 0.3) * R * 0.6);
        ctx.lineTo(Math.cos(a - 0.1) * R * 0.3, Math.sin(a - 0.1) * R * 0.3);
      });
    }
    line(14, O, () => ctx.arc(0, 0, R, 0, Math.PI * 2));
    line(7, '#ff8fa3', () => ctx.arc(0, 0, R, 0, Math.PI * 2));
    ctx.restore();
  };

  return {
    start() {
      s = rules.create(Math.random);
      notes = [];
      hud();
    },
    update(dt) {
      clock += dt;
      if (rules.step(s, dt, Math.random)) broken();
      notes = notes.filter((x) => (x.age += dt) < 1);
      hud();
      if (rules.isOver(s))
        kit.end(s.score, s.nets ? '時間到' : '紙網都破了', s.caught ? `撈到 ${s.caught} 條魚，拿到 ${s.score} 分。` : '一條都沒撈到，魚鬆了一口氣。');
    },
    draw() {
      ctx.fillStyle = '#8adcf2';
      ctx.fillRect(0, 0, 640, 480);
      for (let i = 0; i < 9; i++) {
        const x = ((i * 250 + clock * 12) % 740) - 80;
        const y = 70 + i * 44;
        line(5, '#ffffff90', () => (ctx.moveTo(x, y), ctx.quadraticCurveTo(x + 18, y - 12, x + 36, y), ctx.quadraticCurveTo(x + 54, y + 12, x + 72, y)));
      }
      if (s.net.down) drawNet();
      s.fish.forEach(drawFish);
      if (!s.net.down) drawNet();
      line(26, O, () => ctx.rect(0, 0, 640, 480));
      line(18, '#5aa9f0', () => ctx.rect(0, 0, 640, 480));

      /* 紙網強度 */
      ctx.fillStyle = O;
      ctx.beginPath();
      ctx.roundRect(24, 24, 168, 24, 12);
      ctx.fill();
      ctx.fillStyle = s.paper > 35 ? '#fff' : '#ff8fa3';
      ctx.beginPath();
      ctx.roundRect(28, 28, Math.max(16, 1.6 * s.paper), 16, 8);
      ctx.fill();
      ctx.textAlign = 'center';
      for (const x of notes) {
        ctx.font = '700 30px Huninn, "Microsoft JhengHei", sans-serif';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#fff';
        ctx.strokeText(x.text, x.x, x.y - x.age * 30);
        ctx.fillStyle = O;
        ctx.fillText(x.text, x.x, x.y - x.age * 30);
      }
    },
    down(p) {
      place(p);
      rules.dip(s);
      kit.sound('tap');
    },
    move: place,
    up(p) {
      place(p);
      const result = rules.lift(s, Math.random);
      if (!result) return;
      if (result.type === 'broken') broken();
      else if (result.type === 'early') note('按久一點');
      else if (result.type === 'caught') {
        kit.sound(result.fish.length > 1 ? 'great' : 'good');
        note(`+${result.points}`);
      }
    },
  };
};
export default create;
