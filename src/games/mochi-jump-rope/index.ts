import { mochi, mochiFlat } from '../../art/characters';
import { O } from '../../art/draw';
import { chick, cloud } from '../../art/props';
import { W, type CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const GROUND = 400;
const HAND_Y = 300;
const LEFT = 104;
const RIGHT = W - LEFT;

const comment = (count: number) =>
  count < 5 ? '麻糬沒說什麼，但看得出來有點失望。' : count < 15 ? '麻糬點了點頭。大概吧。' : count < 30 ? '小雞的手開始痠了。' : '小雞想下班，麻糬不想。';

const create: CreateGame = async (kit) => {
  const { ctx } = kit;
  const [body, flat, bird, sky] = await Promise.all([
    kit.sprite(mochi(), 52, 2),
    kit.sprite(mochiFlat(), 52, 2),
    kit.sprite(chick(0, 0), 18, 2.4),
    kit.sprite(cloud(0, 0, 1), 32, 2.4),
  ]);
  let s = rules.create();
  let clock = 0;
  let fallen = 0;

  const rope = () => {
    const swing = Math.cos(s.phase * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(LEFT + 14, HAND_Y);
    ctx.quadraticCurveTo(W / 2, HAND_Y + swing * 210, RIGHT - 14, HAND_Y);
    ctx.lineCap = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = O;
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ff6f86';
    ctx.stroke();
  };
  const press = () => {
    if (!s.tripped) rules.jump(s);
  };

  return {
    start() {
      s = rules.create();
      clock = fallen = 0;
      kit.hud(0, '跳過 0 下');
    },
    update(dt) {
      clock += dt;
      if (s.tripped) {
        fallen += dt;
        if (fallen > 0.9) kit.end(s.count, '絆倒了', `跳過 ${s.count} 下。${comment(s.count)}`);
        return;
      }
      for (const event of rules.step(s, dt, Math.random)) {
        if (event === 'jump') kit.sound('jump');
        if (event === 'trip') kit.sound('bad');
        if (event === 'pass') {
          kit.hud(s.count, `跳過 ${s.count} 下`);
          kit.sound(s.count % 10 ? 'tap' : 'great');
        }
      }
    },
    draw() {
      ctx.fillStyle = '#bdeaff';
      ctx.fillRect(0, 0, 640, 480);
      sky(((clock * 8 + 130) % 760) - 60, 80, 2);
      sky(((clock * 5 + 500) % 760) - 60, 130, 1.5);
      ctx.fillStyle = '#a5df94';
      ctx.fillRect(0, 350, 640, 130);

      /* 影子跟著高度縮小，看得出離地多高 */
      ctx.fillStyle = '#7cbd6c';
      ctx.beginPath();
      ctx.ellipse(W / 2, GROUND, 62 - s.y * 0.3, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      const front = s.phase > 0.5;
      if (!front) rope();
      if (s.tripped) flat(W / 2, GROUND - 58, 2);
      else {
        /* 剛起跳拉長、站著時輕輕呼吸 */
        const stretch = s.air < 0 ? 1 + Math.sin(clock * 5) * 0.012 : 1 + 0.1 * (1 - (2 * s.air) / rules.AIR_TIME) ** 2;
        body(W / 2, GROUND - 57 * stretch - s.y, 2, 0, 1 / stretch, stretch);
      }
      if (front) rope();
      const bob = Math.sin(s.phase * Math.PI * 2) * 5;
      bird(LEFT, HAND_Y + bob, 2.4);
      bird(RIGHT, HAND_Y + bob, 2.4);

      ctx.fillStyle = O;
      ctx.font = '700 64px Huninn, "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(s.count), W / 2, 90);
    },
    down: press,
    key(code) {
      if (code !== 'Space' && code !== 'ArrowUp') return false;
      press();
      return true;
    },
  };
};
export default create;
