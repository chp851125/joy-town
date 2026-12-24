import { O, at, blush, bx, c, ci, el, k, ln, n, r, sh, t } from './draw';
import { curly, curlyHead, kongkongArt as kk, plopHead, woolPile } from './characters';
import { playThumbs } from './thumbs-play';
import { seriesThumbs } from './thumbs-series';
import { moreThumbs } from './thumbs-more';
import { healingThumbs } from './thumbs-healing';
import { matchThumbs } from './thumbs-match';
import { arcadeThumbs } from './thumbs-arcade';
import { littleThumbs } from './thumbs-little';
import { mayorThumbs } from './thumbs-mayor';
import { tableThumbs } from './thumbs-table';
import { apple, card, chick, cloud, fish, person, star, tako } from './props';

/**
 * 遊戲縮圖，畫布 160×120，鍵值就是遊戲的檔名。
 * 牌類和棋類在 thumbs-table.ts，動作、益智和療癒在 thumbs-play.ts，空空和捲捲系列在 thumbs-series.ts。
 */
export const thumbs: Record<string, string> = {
  ...tableThumbs,
  ...playThumbs,
  ...seriesThumbs,
  ...moreThumbs,
  ...healingThumbs,
  ...matchThumbs,
  ...arcadeThumbs,
  ...littleThumbs,
  ...mayorThumbs,
  /* 空空跳繩 */
  'kongkong-jump-rope':
    r(0,0,160,120,'#bdeaff')+cloud(34,24,.9)+cloud(128,30,.7)+r(0,88,160,32,'#a5df94')+ln('M24 70Q80 134 136 70','#ff6f86',5)+chick(20,72)+chick(140,72)+ln('M64 100H96','#7cbd6c',5)+at(80,50,.72,kk({a:[-37,-12],b:[37,-12],c:[-15,46],d:[15,46]})),
  /* 撈金魚 */
  'goldfish':
    r(0,0,160,120,'#8adcf2')+ln('M14 26q9-7 18 0t18 0M112 108q9-7 18 0M20 98q9-7 18 0','#fff',3)+fish(42,56,1.1,'#ff7a4d',-12)+fish(118,86,1.1,'#ffb03b',14)+fish(66,96,.8,'#fff')+fish(136,30,.8,'#ff7a4d',190)+ln('M112 66L148 104',O,11)+ln('M112 66L148 104','#ff8fa3',5)+c(94,48,25,'#ffffffb0',`stroke="${O}" stroke-width="9"`)+c(94,48,25,'none','stroke="#ff8fa3" stroke-width="4"')+fish(92,49,.9,'#ff7a4d',-20),
  /* 章魚燒 */
  'takoyaki':
    r(0,0,160,120,'#ffcf5c')+bx(10,22,140,92,12,'#75606c')+n(8,i=>c(33+i%4*31,48+(i/4|0)*38,16,'#554450'))+[0,1,4,5,6].map((i,j)=>tako(33+i%4*31,46+(i/4|0)*38,.95,j%2==0)).join('')+c(95,47,13,'#fff0bd',k)+c(95,47,4,'#ff8fa3')+c(126,85,13,'#fff0bd',k)+ln('M150 6L112 40',O,8)+ln('M150 6L118 35','#e9b77c',3),
  /* 噗通澡堂 */
  'bathhouse':
    r(0,0,160,120,'#c4f1ea')+n(6,i=>ln(`M${i*32} 0V80`,'#a4e0d7',2))+n(3,i=>ln(`M0 ${18+i*28}H160`,'#a4e0d7',2))+ln('M40 30q-7-7 0-14t0-12M124 32q-7-7 0-14t0-12','#fff',5)+at(80,56,1.05,plopHead())+sh('M8 76H152V120H8Z','#7bd3ee')+ln('M18 87q8-6 16 0t16 0M104 89q8-6 16 0t16 0','#fff')+bx(4,96,152,30,6,'#e0a468')+ln('M42 98V120M80 98V120M118 98V120')+chick(128,72,.85),
  /* 套圈圈 */
  'ring-toss':
    r(0,0,160,120,'#ffd3e2')+r(0,84,160,36,'#f7a9c4')+([[30,'#8fd07a'],[80,'#ffd23f'],[130,'#8fc7ff']] as [number,string][]).map(q=>at(q[0],72,1,sh('M-14 26V-4Q-14-12-15-22L-6-15H6L15-22Q14-12 14-4V26Z',q[1])+c(-5,-4,2,O)+c(5,-4,2,O)+ln('M-3 3Q0 6 3 3',O,2)+blush(9,2))).join('')+el(80,84,25,8,'none',`stroke="${O}" stroke-width="9"`)+el(80,84,25,8,'none','stroke="#ff5d73" stroke-width="4"')+`<g transform="rotate(-18 116 24)">`+el(116,24,23,8,'none',`stroke="${O}" stroke-width="9"`)+el(116,24,23,8,'none','stroke="#5fc9e8" stroke-width="4"')+`</g>`+ln('M22 24q12-14 26-8M30 34q8-8 16-6','#fff'),
  /* 捲捲煮泡麵 */
  'curly-ramen':
    r(0,0,160,120,'#ffe07d')+at(80,40,.95,curlyHead())+ln('M18 80H142',O,12)+ln('M18 80H142','#ff8a7a',6)+sh('M30 70H130V98Q130 114 112 114H48Q30 114 30 98Z','#ff6f61')+el(80,71,50,12,'#ffc06b',k)+ln('M42 70q8-7 16 0t16 0t16 0t16 0t14 0M50 76q8-6 16 0t16 0t16 0','#fff1b8',4)+el(66,69,11,6,'#fff')+el(66,68,5,3.5,'#ffb02e')+ln('M100 64l8 4M96 72l8-1','#5fb865',4),
  /* 空空接蘋果 */
  'kongkong-apples':
    r(0,0,160,120,'#c9efff')+r(0,98,160,22,'#a5df94')+[[14,8],[48,2],[84,10],[120,2],[152,10]].map(q=>c(q[0],q[1],25,'#74c46e')).join('')+apple(28,30,1)+apple(112,42,1.1)+apple(140,68,1)+apple(64,34,1)+at(76,96,.66,kk({a:[-34,-40],b:[34,-40]}))+sh('M50 48H102L95 68H57Z','#e0a468')+apple(68,45,.8)+apple(84,45,.8)+ln('M54 58H98','#b57a42',2),
  /* 捲捲換裝 */
  'curly-dress-up':
    r(0,0,160,120,'#dcd0ff')+el(80,112,36,7,'#bba9ef')+at(80,50,1.02,curly(sh('M-14 22L-21 48Q0 56 21 48L14 22Z','#ff9fb8')+c(0,34,2.5,'#fff')+c(0,43,2.5,'#fff')))+([[26,'#8fd8c8'],[134,'#ffd23f']] as [number,string][]).map(q=>at(q[0],48,1,ln('M0-16V-22q6-2 4-7')+sh('M-9-12L-15 0L-9 3L-16 32H16L9 3L15 0L9-12Q0-6-9-12Z',q[1])+c(0,8,2,'#fff')+c(0,18,2,'#fff'))).join('')+star(48,18,1)+star(114,98,.9)+star(112,16,.7),
  /* 捲捲美髮店 */
  'curly-salon':
    r(0,0,160,120,'#aeeedd')+at(68,62,1,woolPile(47,14))+at(68,62,1.1,curlyHead())+at(138,40,.9,ln('M-6-24L6 8M6-24L-6 8',O,8)+ln('M-6-24L6 8M6-24L-6 8','#fff',3)+c(-8,15,7,'none','stroke="#ff6f86" stroke-width="5"')+c(8,15,7,'none','stroke="#ff6f86" stroke-width="5"'),24)+at(136,98,.5,woolPile(10,7))+at(146,78,.35,woolPile(10,7)),
  /* 空空疊漢堡 */
  'kongkong-burger':
    r(0,0,160,120,'#ff9f7a')+bx(38,98,84,14,7,'#f0b060')+bx(34,88,92,11,5,'#8a4f3a')+sh('M34 88q8-9 16 0t16 0t16 0t16 0t16 0t12 0V82H34Z','#8fd07a')+bx(42,70,84,11,5,'#ffd23f')+bx(36,60,88,11,5,'#8a4f3a')+at(80,32,.62,kk({a:[-36,-24],b:[36,-24],c:[-20,44],d:[20,44]}))+ln('M20 20v12M140 14v14M28 40v8','#ffd8c6',4),
  /* 捲捲做蛋糕 */
  'curly-cake':
    r(0,0,160,120,'#ffc2d6')+el(76,104,62,9,'#fff',k)+bx(24,64,104,40,8,'#fff4dc')+sh('M24 74V66Q24 58 34 58H118Q128 58 128 66V74q-6 10-13 0q-6 10-13 0q-6 10-13 0q-6 10-13 0q-6 10-13 0q-6 10-13 0q-6 10-13 0q-7 10-13 0Z','#ff8fab')+bx(44,32,64,27,7,'#fff4dc')+sh('M44 42V36Q44 30 52 30H100Q108 30 108 36V42q-6 8-11 0q-5 8-10 0q-5 8-11 0q-5 8-11 0q-5 8-10 0q-5 8-11 0Z','#fff')+[60,76,92].map(x=>sh(`M${x-7} 20Q${x} 14 ${x+7} 20Q${x+5} 31 ${x} 32Q${x-5} 31 ${x-7} 20Z`,'#ff5d6c')).join('')+c(62,86,2.4,O)+c(90,86,2.4,O)+ln('M72 88Q76 92 80 88',O,2.5)+star(142,30,1.2)+star(16,40,.9),
  /* 踩地雷 */
  'minesweeper':
    r(0,0,160,120,'#cdbff5')+n(20,i=>{const x=i%5*32,y=(i/5|0)*30,o=[6,7,8,11,12,13].includes(i);return bx(x+2,y+2,28,26,6,o?'#fff6e6':'#a994ea')+(o?'':ln(`M${x+8} ${y+8}H${x+20}`,'#d9cdff',3))})+t(48,52,'1','#4a7de0',19)+t(80,52,'2','#3ba56a',19)+t(112,52,'1','#4a7de0',19)+t(48,82,'3','#e8506a',19)+t(112,82,'2','#3ba56a',19)+at(80,74,1.25,ci(0,2,13,'#5b4a66')+ln('M7-9q4-7 9-5')+star(17,-14,.7,'#ffb02e')+c(-4,1,2.2,'#fff')+c(4,1,2.2,'#fff')+ln('M-3 7Q0 9 3 7','#fff',2))+ln('M13 24V7')+sh('M13 7L25 12L13 17Z','#ff5d73'),
  /* 接龍 */
  'solitaire':
    r(0,0,160,120,'#7fcf9a')+bx(8,8,31,43,5,'#ff9fb8')+c(23.5,29.5,8,'#fff')+card(84,8,'A♠',O)+card(121,8,'A♥','#e8506a')+card(8,64,'K♥','#e8506a')+card(46,64,'9♣',O)+card(46,78,'8♦','#e8506a')+card(84,64,'Q♠',O)+card(84,78,'J♥','#e8506a')+card(121,64,'5♦','#e8506a'),
  /* 貪食蛇 */
  'snake':
    r(0,0,160,120,'#e4f5a6')+n(10,i=>c(16+i%5*32,24+(i/5|0)*64,3,'#cbe37c'))+ln('M20 96H70V56H38V28H98',O,24)+ln('M20 96H70V56H38V28H98','#6cc46a',18)+ln('M24 96H66V60','#a4e08f',5)+ci(104,28,17,'#6cc46a')+c(101,23,2.6,O)+c(112,23,2.6,O)+ln('M103 32Q107 36 111 32',O,2.5)+el(97,31,4,2.5,'#ff9fb0')+apple(142,32,1.4)+star(128,84,1,'#fff'),
  /* 高壓清洗 */
  'pressure-washer':
    r(0,0,160,120,'#b79a7c')+n(12,i=>bx(i%4*40+2,(i/4|0)*40+2,36,36,5,'#a98a6b'))+`<path d="M0 0H100Q112 34 86 58Q60 84 0 78Z" fill="#dff7fb"/>`+ln('M40 0V74M80 0V60M0 40H98','#a9dfe9',3)+star(24,22,1.3)+star(62,54,1)+star(70,18,.8)+at(24,100,.8,sh('M-18 6Q-22-10-6-10Q4-20 12-8Q24-4 16 8Q0 16-18 6Z','#7d6148')+c(-5,-1,2.2,'#fff')+c(5,-1,2.2,'#fff')+ln('M-4 6Q0 3 4 6','#fff',2))+ln('M126 98L86 40M126 98L100 32M126 98L74 54','#fff',5)+ln('M154 118L128 98',O,18)+ln('M154 118L128 98','#ff9a4a',11),
  /* 射泡泡 */
  'bubble-shooter':
    r(0,0,160,120,'#a9b8ff')+n(17,i=>{const w=i<8?0:i<15?1:2,j=w==0?i:w==1?i-8:(i-15)*3+2;return ci(10+j*20+(w%2)*10,11+w*18,9.5,['#ff7f96','#ffd23f','#7ddc9a','#6fc9f5','#ff7f96','#ff7f96','#7ddc9a'][(i*3+w)%7])+c(7+j*20+(w%2)*10,8+w*18,2.5,'#fff')})+ln('M80 78L98 52','#fff',3)+ci(80,82,10,'#ffd23f')+sh('M66 120V108Q80 92 94 108V120Z','#8a7ad6'),
  /* 下樓梯 */
  'stairs-down':
    r(0,0,160,120,'#8f86d6')+n(10,i=>sh(`M${i*16} 0H${i*16+16}L${i*16+8} 14Z`,'#e9e6ff'))+bx(8,56,56,10,5,'#7ddc9a')+bx(92,84,60,10,5,'#ffd23f')+bx(20,108,56,10,5,'#ff8fa3')+ln('M70 24v14M112 24v12M91 16v8','#c8c1ff',4)+at(94,58,.85,person()),
  /* 桌球 */
  'table-tennis':
    r(0,0,160,120,'#ffd9a0')+sh('M14 70H146L158 112H2Z','#4fb99f')+ln('M80 70V112','#fff')+bx(76,54,8,40,3,'#fff')+ln('M50 60l6 14',O,7)+ci(48,54,11,'#ff6f61')+ln('M110 60l-6 14',O,7)+ci(112,54,11,'#5aa9f0')+ci(94,40,6,'#fff')+ln('M74 34q8-6 13 0','#fff'),
};

/** 首頁大圖：章魚燒的烤盤 */
export const hero =
  r(0,0,160,120,'#4b4a8f')+n(8,i=>`<path d="M${i*20} 0h20v12a10 9 0 0 1-20 0Z" fill="${i%2 ?'#fff':'#ff6f61'}" ${k}/>`)+bx(6,30,148,84,12,'#75606c')+n(12,i=>c(28+i%4*35,48+(i/4|0)*25,12,'#554450'))+n(12,i=>i===2||i===7?'':i===5||i===10?ci(28+i%4*35,48+(i/4|0)*25,10,'#fff0bd')+c(28+i%4*35,48+(i/4|0)*25,3.5,'#ff8fa3'):tako(28+i%4*35,47+(i/4|0)*25,.76,i%3===0))+ln('M158 26L112 48',O,7)+ln('M158 26L122 43','#e9b77c',3);
