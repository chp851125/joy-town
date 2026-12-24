import { O } from '../art/draw';
import type { Pen } from './pen';

/** 16 種約 40 單位寬的點心小圖，配對和整理類遊戲共用 */
export const snackNames = ['蘋果', '飯糰', '布丁', '星星糖', '蛋', '胡蘿蔔', '甜甜圈', '茶杯', '西瓜', '魚', '葡萄', '乳酪', '冰棒', '蘑菇', '櫻桃', '餅乾'];
export const snacks: ((p: Pen) => void)[] = [
  (p) => { p.ball(0, 2, 15, '#ff6262'); p.line([0, -12, 4, -20]); p.oval(9, -16, 6, 3.5, '#7ddc9a', 2); },
  (p) => { p.poly([0, -18, 19, 15, -19, 15], '#fffdf8'); p.box(-8, 3, 16, 13, 2, '#4f6b57', 2); },
  (p) => { p.poly([-11, -10, 11, -10, 17, 14, -17, 14], '#ffe27a'); p.box(-13, -16, 26, 10, 5, '#b0713f'); },
  (p) => p.star(0, 0, 19, '#ffb3c8'),
  (p) => { p.oval(0, 1, 18, 15, '#fff'); p.ball(2, 0, 7, '#ffb02e', 2); },
  (p) => { p.poly([-10, -8, 10, -8, 0, 20], '#ff9a4a'); p.line([-5, -10, -8, -20], '#5fb865', 4); p.line([5, -10, 8, -20], '#5fb865', 4); },
  (p) => { p.ball(0, 0, 18, '#ff9fb8'); p.ball(0, 0, 6, '#fff'); p.line([-10, -6, -7, -9], '#fff', 3); p.line([9, 6, 12, 3], '#ffe27a', 3); },
  (p) => { p.arc(14, 0, 7, -1.5, 1.5, O, 4); p.box(-16, -11, 28, 25, 8, '#8fc7ff'); p.line([-8, -4, 4, -4], '#fff', 3); },
  (p) => { p.ctx.beginPath(); p.ctx.arc(0, -6, 20, 0, Math.PI); p.ctx.closePath(); p.ctx.fillStyle = '#ff6f86'; p.ctx.fill(); p.arc(0, -6, 19, 0, Math.PI, '#5fb865', 6); p.line([-19, -6, 19, -6]); for (const x of [-7, 1, 8]) p.ball(x, 1, 2, O, 0); },
  (p) => { p.poly([8, 0, 20, -10, 20, 10], '#6fc9f5'); p.oval(-3, 0, 16, 11, '#6fc9f5'); p.ball(-10, -2, 2.2, O, 0); },
  (p) => { for (const [x, y] of [[-9, -6], [0, -6], [9, -6], [-5, 3], [5, 3], [0, 12]]) p.ball(x!, y!, 6.5, '#a98ad6', 2); p.line([0, -12, 3, -20], '#5fb865', 4); },
  (p) => { p.poly([-18, 12, -18, 0, 16, -14, 18, 12], '#ffd23f'); p.ball(-6, 6, 3, '#ffb02e', 0); p.ball(8, 0, 4, '#ffb02e', 0); },
  (p) => { p.box(-3, 8, 6, 14, 3, '#e8c08a', 2); p.box(-11, -20, 22, 30, 10, '#9be3d0'); p.line([-4, -12, -4, 0], '#fff', 3); },
  (p) => { p.box(-7, 0, 14, 18, 6, '#fff6e6'); p.ctx.beginPath(); p.ctx.arc(0, 2, 18, Math.PI, 0); p.ctx.closePath(); p.ctx.fillStyle = '#ff7a68'; p.ctx.fill(); p.ctx.lineWidth = 3; p.ctx.strokeStyle = O; p.ctx.stroke(); p.ball(-6, -6, 3, '#fff', 0); p.ball(6, -4, 3, '#fff', 0); },
  (p) => { p.line([-8, 6, 2, -18], '#5fb865', 3); p.line([9, 8, 2, -18], '#5fb865', 3); p.ball(-9, 9, 8, '#e8304a'); p.ball(9, 11, 8, '#e8304a'); },
  (p) => { p.ball(0, 0, 17, '#e0a468'); for (const [x, y] of [[-6, -5], [5, -7], [7, 5], [-4, 7]]) p.ball(x!, y!, 3, '#7d4f35', 0); },
];
