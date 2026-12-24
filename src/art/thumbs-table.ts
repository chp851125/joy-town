import { O, at, bx, c, ci, el, k, ln, n, r, sh, t } from './draw';
import { curlyHead, mochi, plopHead } from './characters';
import { card, star } from './props';

/** 牌、棋和桌遊的縮圖 */
const RED = '#e8506a';
const felt = (color: string) => r(0,0,160,120,color);
const back = (x: number, y: number, color = '#a9b8ff') => bx(x,y,31,43,5,color)+c(x+15.5,y+21.5,8,'#fff');
const chip = (x: number, y: number, color: string) => ci(x,y,11,color)+c(x,y,5,'#fff');
const board = (light: string, dark: string, size = 20) => n(48,i=>r(i%8*size,(i/8|0)*size,size,size,(i+(i/8|0))%2?dark:light));

export const tableThumbs: Record<string, string> = {
  'freecell':
    felt('#8ec9e8')+n(2,i=>`<rect x="${8+i*36}" y="8" width="31" height="43" rx="5" fill="#ffffff50" stroke="#fff" stroke-width="3" stroke-dasharray="5 6"/>`)+card(84,8,'A♥',RED)+card(121,8,'2♠',O)+[['K♠',O],['Q♦',RED],['7♣',O],['J♥',RED]].map((q,i)=>card(8+i*37.6,60,q[0]!,q[1]!)+card(8+i*37.6,76,['Q♥','J♣','6♦','10♠'][i]!,i%2?O:RED)).join(''),
  'spider':
    felt('#b79be8')+[8,46,84,121].map((x,i)=>n(3,j=>card(x,8+j*15,['K♠','Q♠','J♠','10♠','9♠','8♠','7♠','6♠'][(i*3+j)%8]!,O))).join('')+ln('M136 0V74',O,3)+at(136,88,1,ln('M-14-8l-9-6M-16 0h-10M-14 8l-9 6M14-8l9-6M16 0h10M14 8l9 6',O,4)+ci(0,0,15,'#5b4a66')+c(-5,-2,3,'#fff')+c(5,-2,3,'#fff')+ln('M-4 6Q0 9 4 6','#fff',2)),
  'pyramid':
    felt('#ffd98a')+[[64.5,8,'K♠',O],[46,30,'6♥',RED],[83,30,'7♣',O],[27.5,52,'9♦',RED],[64.5,52,'4♠',O],[102,52,'A♥',RED]].map(q=>card(q[0] as number,q[1] as number,q[2] as string,q[3] as string)).join('')+bx(56,92,48,24,12,'#fff')+t(80,110,'= 13',O,17),
  'tripeaks':
    felt('#9adbc0')+[[25,6],[104,6]].map(q=>back(q[0]!,q[1]!)).join('')+card(8,28,'5♥',RED)+card(42,28,'6♣',O)+card(87,28,'9♠',O)+card(121,28,'J♦',RED)+back(38,74)+card(90,74,'7♦',RED)+ln('M58 74Q64 60 100 70','#fff',4)+ln('M92 63L101 70L92 77','#fff',4),
  'golf-cards':
    felt('#a5df94')+n(4,i=>card(10+i*36,8,['3♣','J♥','8♠','5♦'][i]!,i%2?RED:O)+card(10+i*36,24,['9♦','4♠','Q♥','10♣'][i]!,i%2?O:RED))+el(48,106,24,8,'#5fa85a')+el(48,104,16,5,O)+ln('M48 104V72',O,4)+sh('M48 72L74 80L48 88Z','#ff6f86')+card(100,74,'4♥',RED),
  'hearts':
    felt('#ff9fb8')+[[-26,'5♥'],[-9,'J♥'],[9,'Q♠'],[26,'A♥']].map((q,i)=>`<g transform="rotate(${q[0]} 80 150)">`+card(64.5,24+(i==2?-10:0),q[1] as string,i==2?O:RED)+'</g>').join('')+sh('M80 116C46 98 58 74 80 90C102 74 114 98 80 116Z','#ff5d73'),
  'spades':
    felt('#8fa6e8')+at(32,34,.7,mochi(false))+at(128,34,.7,curlyHead())+sh('M80 14C50 40 46 58 62 62Q74 64 77 54Q76 70 68 76H92Q84 70 83 54Q86 64 98 62C114 58 110 40 80 14Z','#5b4a66')+c(72,48,3,'#fff')+c(88,48,3,'#fff')+card(28,72,'K♠',O)+card(64,82,'A♠',O)+card(100,72,'Q♥',RED),
  'blackjack':
    felt('#6fc3a0')+`<g transform="rotate(-10 60 60)">`+at(20,12,1.5,card(0,0,'A♠',O))+`</g><g transform="rotate(9 100 60)">`+at(78,12,1.5,card(0,0,'K♥',RED))+'</g>'+bx(52,84,56,30,15,'#ffd23f')+t(80,106,'21',O,22)+chip(24,100,'#ff7f96')+chip(138,100,'#6fc9f5'),
  'poker':
    felt('#c79be8')+[['10♥',-24],['J♥',-12],['Q♥',0],['K♥',12],['A♥',24]].map(q=>`<g transform="rotate(${q[1]} 80 160)">`+card(64.5,34,q[0] as string,RED)+'</g>').join('')+star(22,24,1.2,'#ffd23f')+star(138,24,1.2,'#ffd23f')+chip(56,102,'#ffd23f')+chip(80,106,'#7ddc9a')+chip(104,102,'#ff7f96'),
  'slots':
    felt('#ffc27a')+bx(18,20,112,84,16,'#ff6f86')+bx(28,34,92,50,8,'#fffdf8')+ln('M58 36V82M90 36V82',O,3)+[43,74,105].map(x=>ci(x,59,12,'#e0a060')+ln(`M${x-9} 54q9-8 18 0`,'#8a4f3a',5)+c(x-4,60,1.8,O)+c(x+4,60,1.8,O)).join('')+ln('M130 72H142V36',O,7)+ci(142,30,9,'#ffd23f')+n(5,i=>c(34+i*20,94,4,i%2?'#fff':'#ffd23f'))+star(14,14,.9),
  'mahjong':
    felt('#7cc8a4')+[[14,40,'一',RED],[48,40,'中',RED],[82,40,'發','#3ba56a'],[116,40,'東',O],[31,8,'九',RED],[65,8,'●','#4a7de0'],[99,8,'中',RED]].map(q=>bx((q[0] as number)+3,(q[1] as number)+5,32,44,6,'#4fa07c')+bx(q[0] as number,q[1] as number,32,44,6,'#fffdf8')+t((q[0] as number)+16,(q[1] as number)+30,q[2] as string,q[3] as string,21)).join('')+[31,65,99].map(x=>bx(x,86,32,44,6,'#fffdf8')).join('')+c(47,104,5,'#4a7de0')+c(81,104,5,RED)+c(115,104,5,'#3ba56a'),
  'chess':
    board('#fff1da','#e0a878')+[[50,'#fffdf8',1],[108,'#6b5470',0]].map(q=>at(q[0] as number,66,1.15,sh('M-18 34H18V26Q10 18 9 2H-9Q-10 18-18 26Z',q[1] as string)+(q[2]?sh('M-14 2L-18-20L-7-11L0-24L7-11L18-20L14 2Z','#ffd23f'):ci(0,-10,13,'#6b5470'))+c(-4,q[2]?10:-10,2,q[2]?O:'#fff')+c(4,q[2]?10:-10,2,q[2]?O:'#fff'))).join(''),
  'checkers':
    board('#ffe9d0','#c98b8b')+[[30,30,'#5b4a66'],[70,30,'#5b4a66'],[110,30,'#5b4a66'],[50,90,'#ff7f96'],[130,90,'#ff7f96']].map(q=>ci(q[0] as number,(q[1] as number)+4,14,O)+ci(q[0] as number,q[1] as number,14,q[2] as string)+c(q[0] as number,q[1] as number,7,'#ffffff40')).join('')+ln('M52 74Q74 34 92 62','#fff',4)+ci(90,72,15,'#ff7f96')+sh('M82 77L80 66L86 70L90 63L94 70L100 66L98 77Z','#ffd23f',2),
  'reversi':
    felt('#6fc38a')+ln('M0 40H160M0 80H160M40 0V120M80 0V120M120 0V120','#4f9d6c',3)+[[20,20,0],[60,20,1],[100,20,1],[60,60,0],[100,60,1],[140,60,0],[20,60,1],[60,100,0],[100,100,0]].map(q=>ci(q[0]!,q[1]!+3,15,O)+ci(q[0]!,q[1]!,15,q[2]?'#fffdf8':'#5b4a66')+c(q[0]!-4,q[1]!-2,1.8,q[2]?O:'#fff')+c(q[0]!+4,q[1]!-2,1.8,q[2]?O:'#fff')).join(''),
  'gomoku':
    felt('#f0c27a')+n(6,i=>ln(`M${10+i*28} 0V120`,'#b98242',2.5))+n(5,i=>ln(`M0 ${4+i*28}H160`,'#b98242',2.5))+n(5,i=>ci(24+i*28-(0),116-i*28+0,11,'#5b4a66'))+[[38,32],[66,32],[94,88],[122,88]].map(q=>ci(q[0]!,q[1]!,11,'#fffdf8')).join('')+ln('M14 126L146-6','#ff5d73',5),
  'edge-match':
    felt('#a5c8f7')+[[32,12],[80,12],[32,60]].map((q,i)=>bx(q[0]!,q[1]!,48,48,4,'#fffdf8')+ln(`M${q[0]} ${q[1]}l48 48M${q[0]!+48} ${q[1]}l-48 48`,O,2.5)+[[24,14],[38,30],[24,45],[10,30]].map((e,j)=>t(q[0]!+e[0]!,q[1]!+e[1]!,String([[3,5,7,2],[8,1,4,5],[7,9,6,1]][i]![j]),['#e8506a','#4a7de0','#3ba56a','#c27a20'][j]!,14)).join('')).join('')+`<g transform="rotate(10 114 92)">`+bx(90,68,48,48,4,'#ffe27a')+ln('M90 68l48 48M138 68l-48 48',O,2.5)+t(114,82,'4','#3ba56a',14)+t(128,98,'2','#4a7de0',14)+t(114,113,'8','#c27a20',14)+t(100,98,'9','#e8506a',14)+'</g>',
  'code-breaker':
    felt('#c9b0ec')+bx(16,8,128,104,14,'#fff6e6')+n(3,j=>n(4,i=>ci(36+i*21,28+j*28,8.5,['#ff7f96','#ffd23f','#7ddc9a','#6fc9f5','#c9a0f5'][(i*2+j*3)%5]!))+n(4,i=>c(118+i%2*13,22+j*28+(i/2|0)*13,4.5,i<=j?'#5b3a48':'#ffb3c8')))+bx(24,98,88,20,8,'#8a6f86')+t(68,113,'？？？？','#fff',14),
  'sudoku':
    felt('#c5d5ff')+bx(26,6,108,108,6,'#fffdf8')+r(62,42,36,36,'#ffe27a')+n(2,i=>ln(`M${62+i*36} 6V114M26 ${42+i*36}H134`,O,3))+n(6,i=>{const q=[38,50,74,86,110,122][i];return ln(`M${q} 8V112M28 ${q! -20}H132`,'#5b3a4840',1.5)})+[[44,30,'5',O],[80,30,'9',O],[116,30,'2','#4a7de0'],[44,66,'7','#4a7de0'],[80,66,'3',O],[116,66,'6',O],[44,102,'1',O],[80,102,'8','#4a7de0'],[116,102,'4',O]].map(q=>t(q[0] as number,q[1] as number,q[2] as string,q[3] as string,22)).join(''),
  'whack':
    r(0,0,160,120,'#a5df94')+[[40,92],[120,92],[80,60]].map(q=>el(q[0]!,q[1]!,28,10,'#7d5a4a',k)).join('')+sh('M22 90V66Q22 46 40 46T58 66V90Q40 100 22 90Z','#b98a6a')+c(34,64,3,O)+c(46,64,3,O)+el(40,72,6,4,'#ff9fb0',k)+ln('M40 76v6M36 82h8',O,2.5)+at(120,72,.75,mochi(false))+el(120,92,28,6,'none')+at(80,26,1,ln('M10 10L44 34',O,11)+ln('M10 10L44 34','#e0a468',5)+bx(-22,-14,44,26,9,'#ff6f86'),18),
  'mask-match':
    felt('#5f5aa8')+[[34,34,'#ff8f7a',0],[80,34,'',0],[126,34,'#ffd23f',1],[34,88,'',0],[80,88,'#ff8f7a',0],[126,88,'',0]].map(q=>{const [x,y,f,e]=q as [number,number,string,number];return bx(x-20,y-24,40,48,8,f?'#fffdf8':'#8f86d6')+(f?sh(e?`M${x-14} ${y+12}Q${x-16} ${y-4} ${x-12} ${y-16}L${x-4} ${y-7}H${x+4}L${x+12} ${y-16}Q${x+16} ${y-4} ${x+14} ${y+12}Q${x} ${y+18} ${x-14} ${y+12}Z`:`M${x-13} ${y-8}Q${x} ${y-20} ${x+13} ${y-8}V${y+8}Q${x} ${y+20} ${x-13} ${y+8}Z`,f)+c(x-5,y,2.4,O)+c(x+5,y,2.4,O)+ln(`M${x-3} ${y+7}h6`,O,2):t(x,y+9,'？','#fff',24))}).join('')+at(150,112,.35,plopHead(false)),
};
