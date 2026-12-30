'use strict';
(()=>{
const $=s=>document.querySelector(s),cv=$('#ch51-cv'),g=cv.getContext('2d'),hud=$('#ch51-hud'),overlay=$('#ch51-overlay'),card=$('#ch51-card');
const W=960,H=540,TAU=Math.PI*2,KEY='ch51_progress';
const EP=[
 {name:'Чистый лист',place:'Разрыв между холмами',intro:'Дорога оборвалась над пропастью. Нужно собрать мост из трёх досок.',task:'Перетащи три доски на пустые места моста.',hint:'Каждая доска должна лечь в один из трёх светлых промежутков.',kind:'bridge'},
 {name:'Цветная река',place:'Акварельный берег',intro:'Вода не может пройти по запутанным трубам. Поверни секции и соедини русло.',task:'Нажимай на трубы, чтобы поворачивать их.',hint:'Вода идёт слева направо. Все пять секций должны лежать горизонтально.',kind:'pipes'},
 {name:'Город набросков',place:'Улица недостроенных домов',intro:'У пяти домов пропали крыши. Подбери каждой крыше дом по цветовой подсказке.',task:'Нажми на цветную крышу, затем на дом с нужным номером.',hint:'Красный → 3 · Синий → 1 · Жёлтый → 4 · Зелёный → 2 · Фиолетовый → 5. Ошибиться не страшно — попробуй ещё раз.',kind:'roofs'},
 {name:'Мастерская художника',place:'Мастерская',intro:'Краски разлетелись по мастерской! Собери их кистью в нужном порядке.',task:'Собирай капли в порядке, показанном на палитре.',hint:'Сначала розовая, затем жёлтая, голубая, зелёная, фиолетовая и снова розовая.',kind:'paint'},
 {name:'Последний рисунок',place:'Галерея незаконченных картин',intro:'На большом рисунке перепутались четыре фрагмента. Верни их на свои места.',task:'Нажми на два фрагмента, чтобы поменять их местами.',hint:'Собери картинку по номерам: 1, 2, 3, 4.',kind:'tiles'},
 {name:'Мир оживает',place:'Центральный холст',intro:'Осталось соединить звёзды на холсте. Проведи линию по правильному маршруту.',task:'Нажимай на светящиеся точки по порядку, не пропуская ни одной.',hint:'Начни с большой звезды слева и двигайся по золотым номерам.',kind:'stars'}
];
let S={ep:1,done:[],muted:false};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
let scene='menu',T=0,last=0,keys={},toast='',toastT=0,task=null,drag=null,player={x:330,y:420,walk:0,dir:1,moving:false,cheer:0,use:0},arinaPos={x:405,y:420,walk:0,dir:1};
const A={walk:0,dir:1},P={moving:false,walk:0,dir:1,cheer:0,use:0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function txt(t,x,y,size=20,c='#554239'){g.fillStyle=c;g.font=`bold ${size}px Georgia`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);g.textAlign='left'}
function arina(x,y){const w=Math.sin(A.walk),OUT='#4a2318';
 const paint=(c,z=2)=>{g.fillStyle=c;g.fill();g.strokeStyle=OUT;g.lineWidth=z;g.stroke()};
 const E=(a,b,rx,ry,c,z=2)=>{g.beginPath();g.ellipse(a,b,rx,ry,0,0,TAU);z?paint(c,z):(g.fillStyle=c,g.fill())};
 const path=(d,c,z)=>{const q=new Path2D(d);g.fillStyle=c;g.fill(q);g.strokeStyle=OUT;g.lineWidth=z||2;g.stroke(q)};
 const line=(d,c,z)=>{g.strokeStyle=c;g.lineWidth=z;g.lineCap='round';g.stroke(new Path2D(d))};
 g.save();g.translate(x,y);E(0,3,22,6,'#0004',0);g.translate(0,-Math.abs(w)*3);g.scale(A.dir,1);
 /* длинные волнистые волосы */
 const hair=g.createLinearGradient(0,-125,0,-25);hair.addColorStop(0,'#f8dc8c');hair.addColorStop(1,'#d9a04e');
 path('M0 -124 C-30 -124 -38 -100 -34 -82 C-46 -70 -30 -60 -40 -48 C-50 -36 -34 -28 -24 -24 C-20 -34 -14 -34 -8 -30 L8 -30 C14 -34 20 -34 24 -24 C34 -28 50 -36 40 -48 C30 -60 46 -70 34 -82 C38 -100 30 -124 0 -124Z',hair,2.5);
 line('M-30 -76 Q-22 -64 -31 -50 Q-36 -40 -28 -32','#fff2b8',2);line('M30 -76 Q22 -64 31 -50 Q36 -40 28 -32','#fff2b8',2);
 /* ноги */
 [[-9,-w*6],[2,w*6]].forEach(([a,k])=>{g.beginPath();g.roundRect(a+k,-26,7,24,3);paint('#3b3355');E(a+k+4,-2,6,4,'#5a2a3a')});
 /* руки и рубашка */
 [-1,1].forEach(k=>{const hy=-30+w*k*5;line(`M${k*13} -58 L${k*25} ${hy}`,'#7b3fb5',11);line(`M${k*13} -58 L${k*25} ${hy}`,'#d63b3b',7);E(k*26,hy+4,4,4,'#ffe0c7',1.5)});
 g.beginPath();g.moveTo(-13,-64);g.lineTo(13,-64);g.lineTo(18,-24);g.lineTo(-18,-24);g.closePath();paint('#d63b3b');
 line('M-7 -62 L-9 -26 M7 -62 L9 -26 M-15 -44 L15 -44 M-17 -32 L17 -32','#2a1a1a',2.5);
 /* лицо и чёлка */
 E(0,-90,24,23,'#ffe6d0',2.5);
 path('M-25 -92 C-27 -120 27 -120 25 -92 C16 -102 10 -100 6 -109 C0 -99 -12 -98 -25 -92Z',hair);
 [-1,1].forEach(k=>{E(k*11,-88,7,8,'#fff',0);E(k*11,-87,5,6.5,'#1fbfae',0);E(k*11,-86,2.5,3.5,'#0b4a46',0);E(k*11+2,-90,2,2,'#fff',0);
  g.beginPath();g.ellipse(k*11,-88,10,10,0,0,TAU);g.strokeStyle='#ff3f9e';g.lineWidth=2.5;g.stroke();E(k*20,-96,3,3,'#3ecf6a',1);E(k*17,-78,4,2.5,'#ff8fa855',0)});
 line('M-1 -89 Q0 -92 1 -89','#ff3f9e',2.5);
 path('M-7 -77 Q0 -66 7 -77 Q0 -75 -7 -77Z','#8d2b3a',1.5);g.fillStyle='#fff';g.fillRect(-1.5,-76,3.5,3);
 /* бант и цветок */
 path('M0 -63 L-15 -71 Q-19 -61 -14 -53 Z','#c21f2b');path('M0 -63 L15 -71 Q19 -61 14 -53 Z','#c21f2b');E(0,-62,4,4,'#8d1020');
 for(let i=0;i<5;i++)E(5+Math.cos(i*TAU/5)*5,-118+Math.sin(i*TAU/5)*5,4,4,'#9b3d2e',1.5);E(5,-118,3,3,'#e9a15f',0);
 g.restore()}

function matya(x,y){const w=P.moving?Math.sin(P.walk):0,joy=P.cheer>0,b=joy?Math.abs(Math.sin(T*10))*14:Math.abs(w)*4;
 g.save();g.translate(x,y);circle(0,2,14,'#0005');g.translate(0,-b);g.scale(P.dir,1);
 const line=(a,b2,c,d,col,z)=>{g.strokeStyle=col;g.lineWidth=z;g.lineCap='round';g.beginPath();g.moveTo(a,b2);g.lineTo(c,d);g.stroke()};
 line(-6,-20,-6-w*9,0,'#192957',8);line(6,-20,6+w*9,0,'#192957',8);
 g.fillStyle='#ff5fa2';g.beginPath();g.roundRect(-15,-47,30,30,8);g.fill();
 line(-13,-40,-22,joy?-60:-24+w*6,'#ff5fa2',7);line(13,-40,P.use>0?30:22,joy?-60:P.use>0?-40:-24-w*6,'#ff5fa2',7);
 [[-7,-35],[7,-28]].forEach(([a,c])=>txt('★',a,c,11,'#ffd93b'));
 [[-15,-70],[15,-70],[-17,-60],[17,-60],[-12,-77],[12,-77],[-13,-51],[13,-51]].forEach(([a,c])=>circle(a,c,8,'#c99b62'));
 circle(0,-62,16,'#f7c59f');circle(-5,-74,8,'#c99b62');circle(5,-74,8,'#c99b62');
 [-6,7].forEach(a=>{circle(a,-62,5,'#fff');circle(a+1,-62,3,'#6b3e1e')});
 g.strokeStyle='#5a2a2a';g.lineWidth=2;g.beginPath();g.arc(1,-55,5,.2,2.9);g.stroke();
 g.fillStyle='#ff5fa2';g.beginPath();g.moveTo(-4,-78);g.lineTo(14,-75);g.lineTo(9,-97);g.fill();line(1,-84,11,-83,'#ffd93b',3);circle(9,-97,4,'#fff');g.restore()}


function showCard(title,body,buttons){overlay.hidden=false;card.innerHTML=`<h2>${title}</h2><p>${body}</p><div class="ch51-card-actions"></div>`;const box=card.querySelector('.ch51-card-actions');buttons.forEach(b=>{const el=document.createElement('button');el.textContent=b.text;el.className=b.secondary?'secondary':'';el.onclick=b.fn;box.append(el)})}
function hideCard(){overlay.hidden=true}
function menu(){scene='menu';task=null;showCard('Глава 51 · Мир, который нарисовали',`Матя и Арина прилетели в мир, нарисованный на огромном листе бумаги. Здесь нужно не отвечать на вопросы, а по-настоящему помогать миру: строить, чинить, собирать и рисовать.<br><br>Пройдено: ${S.done.length}/6 эпизодов.`,[{text:'Начать приключение',fn:()=>{hideCard();startEpisode()}},{text:'Сбросить прогресс',secondary:true,fn:()=>{S={ep:1,done:[],muted:false};save();menu()}}])}
function startEpisode(){scene='world';task=null;player.x=320;player.y=420;arinaPos.x=245;arinaPos.y=420;toast=EP[S.ep-1].intro;toastT=5;save()}
function pause(){if(scene==='pause'){hideCard();scene='world';return}if(scene!=='world'&&scene!=='puzzle')return;scene='pause';showCard('Пауза','Можно продолжить приключение или вернуться к началу главы.',[{text:'Продолжить',fn:()=>{hideCard();scene=task?'puzzle':'world'}},{text:'В меню главы',secondary:true,fn:menu}])}
function openTask(){if(scene!=='world')return;const e=EP[S.ep-1];task=makeTask(e.kind);scene='puzzle';showCard('Испытание · '+e.name,`${e.task}<br><br><b>Управление:</b> мышь или касание.`,[{text:'Начать',fn:()=>hideCard()},{text:'Подсказка',secondary:true,fn:()=>showCard('Подсказка',e.hint,[{text:'Понятно',fn:()=>showCard('Испытание · '+e.name,e.task,[{text:'Начать',fn:()=>hideCard()}])}])}])}
function makeTask(k){if(k==='bridge')return{kind:k,placed:[false,false,false],pieces:[{x:220,y:390},{x:480,y:390},{x:740,y:390}]};
 if(k==='pipes')return{kind:k,rot:[1,0,1,0,1],done:false};
 if(k==='roofs')return{kind:k,placed:[false,false,false,false,false],selected:-1,colors:[{name:'СИНИЙ',color:'#78b8d1',number:1},{name:'ЗЕЛЁНЫЙ',color:'#83b887',number:2},{name:'КРАСНЫЙ',color:'#df7773',number:3},{name:'ЖЁЛТЫЙ',color:'#e8c45f',number:4},{name:'ФИОЛЕТОВЫЙ',color:'#aa8ac7',number:5}]};
 if(k==='paint')return{kind:k,order:[0,1,2,3,4,0],at:0,drops:[]};
 if(k==='tiles')return{kind:k,tiles:[2,4,1,3],selected:-1};
 return{kind:k,at:0,points:[[175,300],[325,205],[480,300],[635,205],[785,300]],trail:[]};}
function complete(){const n=S.ep;if(!S.done.includes(n))S.done.push(n);save();task=null;scene='world';player.cheer=1.5;showCard('Получилось! ✨',n===6?'Последний штрих готов! Нарисованный мир ожил и наполнился красками.':'Отличная работа! Матя и Арина могут двигаться дальше.',[{text:n<6?'Следующий эпизод':'Завершить главу',fn:()=>{hideCard();if(n<6){S.ep=n+1;save();startEpisode()}else finish()}}])}
function finish(){scene='ending';save();showCard('Глава 51 завершена!',`Матя и Арина закончили огромный рисунок. На холсте остались они сами — вместе, на своей летающей платформе. Весь мир за их спинами ожил, словно настоящая иллюстрированная сказка.<br><br><b>«Мир снова ожил. Но впереди ещё много историй...»</b>`,[{text:'Продолжить путешествие',fn:()=>{try{if(window.parent&&window.parent!==window&&typeof window.parent.onChapterCompleted==='function')window.parent.onChapterCompleted(51,{completed:true,chapter:51})}catch(e){}location.href='../chapter52/index.html'}},{text:'В меню',secondary:true,fn:menu}])}
function path(d,c,stroke='#725b49',w=3){const p=new Path2D(d);g.fillStyle=c;g.fill(p);g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
function cloud(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);path('M-45 8 Q-58 -16 -30 -22 Q-25 -49 0 -34 Q20 -54 34 -24 Q58 -19 45 8Z','#fffaf0','#a98e75',2);g.restore()}
function tree(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);path('M-5 0 L-4 -55 L6 -55 L8 0Z','#ae805c');path('M-32 -42 Q-52 -74 -25 -83 Q-16 -111 5 -90 Q28 -108 37 -80 Q57 -54 29 -42Z','#9db38b','#668568',3);g.restore()}
function house(x,y,w=90,done=false){g.save();g.translate(x,y);path(`M${-w/2} 0 L${-w/2} -58 L0 -${95+w/5} L${w/2} -58 L${w/2} 0Z`,done?'#f3d8a9':'#eee4d3','#826b56',3);if(done)path(`M${-w/2-8} -58 L0 -${110+w/5} L${w/2+8} -58Z`,'#d88778','#826b56',3);else{g.setLineDash([6,5]);g.strokeStyle='#a98e75';g.strokeRect(-w/2,-58,w,58);g.setLineDash([])}g.restore()}
function drawWorld(){const ep=S.ep;g.fillStyle='#f4ead4';g.fillRect(0,0,W,H);
 // paper fibres
 for(let i=0;i<75;i++){g.fillStyle=i%2?'#b39a7920':'#fff9e533';g.fillRect((i*137)%W,(i*83)%H,2,2)}
 g.fillStyle='#dfe8d2';g.beginPath();g.moveTo(0,330);g.quadraticCurveTo(210,245,430,325);g.quadraticCurveTo(700,235,960,320);g.lineTo(960,540);g.lineTo(0,540);g.fill();cloud(130,100,.8);cloud(420,78,.65);cloud(810,105,.9);
 g.fillStyle=ep===2?'#a9d9d8':'#cbdab7';g.beginPath();g.moveTo(0,370);g.quadraticCurveTo(210,330,370,380);g.quadraticCurveTo(700,330,960,370);g.lineTo(960,540);g.lineTo(0,540);g.fill();for(let i=0;i<6;i++)tree(65+i*170,420,.7+(i%2)*.12);
 if(ep===1){g.fillStyle='#ead8b9';g.fillRect(0,420,960,120);g.fillStyle='#f4ead4';g.fillRect(370,405,220,140);g.strokeStyle='#a88c6c';g.lineWidth=4;g.setLineDash([8,7]);g.strokeRect(370,405,220,130);g.setLineDash([]);}
 if(ep===2){g.fillStyle='#91cdd0';g.beginPath();g.moveTo(0,350);g.bezierCurveTo(260,300,310,490,520,410);g.bezierCurveTo(730,330,810,450,960,375);g.lineTo(960,490);g.bezierCurveTo(750,550,650,450,500,490);g.bezierCurveTo(260,560,190,440,0,470);g.fill();g.strokeStyle='#fff9e7';g.lineWidth=5;g.stroke();}
 if(ep===3){house(240,430,80,true);house(480,430,110,false);house(720,430,145,false)}
 if(ep===4){path('M260 420 L260 260 L700 260 L700 420Z','#d9c5a5','#846b53',5);path('M310 310 Q390 245 470 310 Q550 375 630 300 L630 380 L310 380Z','#f8e8ca','#aa8a69',2);for(let i=0;i<5;i++)circle(350+i*65,300,14,['#f17c9d','#f4d15e','#82bfd1','#8cb98b','#ad8cc5'][i]);}
 if(ep===5||ep===6){path('M220 130 L740 130 L740 435 L220 435Z','#f5e8ce','#987b60',8);if(ep===5){for(let i=0;i<4;i++){g.fillStyle=['#e9a16b','#8bb8c1','#91b38b','#d68a8a'][i];g.fillRect(260+i%2*220,170+(i/2|0)*120,200,100)}}else{for(let i=0;i<6;i++)circle(310+i*65,265+Math.sin(i)*65,12,['#ef7e9b','#f1c85d','#83bdca','#8bb48b'][i%4]);}}
 // two drawn heroes, same models as chapter 50
 P.moving=player.moving;P.walk=player.walk;P.dir=player.dir;P.cheer=player.cheer;P.use=player.use;matya(player.x,player.y);A.walk=arinaPos.walk;A.dir=arinaPos.dir;arina(arinaPos.x,arinaPos.y);
 // objective marker
 circle(500,300+Math.sin(T*2)*5,27,'#f2c85f');circle(500,300+Math.sin(T*2)*5,18,'#fff4c9');txt('E',500,300+Math.sin(T*2)*5,20,'#70543d');
 g.fillStyle='#fff8e9e8';g.beginPath();g.roundRect(220,28,520,74,16);g.fill();g.strokeStyle='#b79a78';g.lineWidth=2;g.stroke();txt(EP[ep-1].place,480,53,22);txt('Подойди к золотому значку и нажми E',480,80,15,'#806b55');
 g.fillStyle='#fff8e9e8';g.beginPath();g.roundRect(130,475,700,42,12);g.fill();txt(EP[ep-1].intro,480,496,15,'#58483c');}
function drawPuzzle(){g.fillStyle='#f4ead4';g.fillRect(0,0,W,H);for(let i=0;i<65;i++){g.fillStyle='#a98b6720';g.fillRect(i*71%W,i*43%H,2,2)}
 const title=EP[S.ep-1].name;txt(title,480,45,27,'#754e4b');txt(EP[S.ep-1].task,480,82,16,'#665447');
 const panel=(x,y,w,h)=>{g.fillStyle='#fff8e9';g.beginPath();g.roundRect(x,y,w,h,18);g.fill();g.strokeStyle='#b99a77';g.lineWidth=3;g.stroke()};
 panel(70,120,820,350);
 if(task.kind==='bridge'){
  txt('Перетащи доски в пропасть',480,150,18);g.fillStyle='#d6c19f';g.fillRect(120,285,245,110);g.fillRect(595,285,245,110);g.fillStyle='#f4ead4';g.fillRect(365,285,230,110);g.strokeStyle='#a98a68';g.setLineDash([7,6]);g.strokeRect(365,285,230,110);g.setLineDash([]);
  for(let i=0;i<3;i++){const x=task.placed[i]?402+i*64:task.pieces[i].x,y=task.placed[i]?315:task.pieces[i].y;g.save();g.translate(x,y);path('M-34 -12 L34 -12 L34 12 L-34 12Z','#c48b58','#77543b',3);for(let k=-25;k<30;k+=12){g.strokeStyle='#8b603f';g.beginPath();g.moveTo(k,-10);g.lineTo(k+3,10);g.stroke()}g.restore()}txt(`${task.placed.filter(Boolean).length}/3 доски`,480,435,17,'#6e5745');
 }else if(task.kind==='pipes'){
  txt('Поверни все секции, чтобы вода прошла слева направо',480,150,17);g.strokeStyle='#8ecbd0';g.lineWidth=15;g.lineCap='round';g.beginPath();g.moveTo(165,290);g.lineTo(795,290);g.stroke();
  for(let i=0;i<5;i++){const x=220+i*130,y=290;g.save();g.translate(x,y);g.rotate(task.rot[i]*Math.PI/2);g.fillStyle='#d6c19f';g.strokeStyle='#775f4c';g.lineWidth=4;g.beginPath();g.roundRect(-36,-36,72,72,12);g.fill();g.stroke();g.strokeStyle='#5baeb6';g.lineWidth=15;g.beginPath();g.moveTo(-28,0);g.lineTo(28,0);g.stroke();g.restore();txt('↻',x,365,23,'#86664c')}
  txt('Нажми на каждую трубу, пока стрелка не станет горизонтальной',480,425,15,'#6e5745');
 }else if(task.kind==='roofs'){
  txt('Сначала выбери крышу, потом нажми на дом с нужным номером',480,145,16);
  const mapY=183;let mx=92;
  task.colors.forEach((c,i)=>{const widths=[142,142,142,142,190],x=mx+widths.slice(0,i).reduce((a,b)=>a+b+7,0),w=widths[i];g.fillStyle='#fffdf5';g.beginPath();g.roundRect(x,mapY,w,38,9);g.fill();g.strokeStyle='#d1bda0';g.lineWidth=1.5;g.stroke();circle(x+14,mapY+19,7,c.color);txt(c.name+' → '+c.number,x+w/2+8,mapY+19,12,'#5d4a3d')});
  const hx=[150,315,480,645,810];
  for(let i=0;i<5;i++){const x=hx[i],num=i+1,c=task.colors.find(v=>v.number===num);g.fillStyle='#e9d8b8';g.fillRect(x-48,300,96,83);g.strokeStyle='#96785d';g.lineWidth=2.5;g.strokeRect(x-48,300,96,83);path(`M${x-59} 301 L${x} 245 L${x+59} 301Z`,task.placed[i]?c.color:'#fff8e9',task.placed[i]?'#795d4c':'#b99e7c',3);if(!task.placed[i]){g.setLineDash([5,4]);g.strokeStyle=c.color;g.beginPath();g.moveTo(x-59,301);g.lineTo(x,245);g.lineTo(x+59,301);g.stroke();g.setLineDash([])}g.fillStyle='#805e49';g.beginPath();g.roundRect(x-12,337,24,46,4);g.fill();txt(''+num,x,402,20,'#604b3c');if(task.placed[i])txt('✓',x+39,320,18,'#4c9660')}
  const roofY=448,roofW=132,startX=96;
  task.colors.forEach((c,i)=>{if(task.placed[c.number-1])return;const x=startX+i*166,selected=task.selected===i;g.fillStyle=selected?'#fff0b9':'#fffaf0';g.beginPath();g.roundRect(x,roofY-28,roofW,48,10);g.fill();g.strokeStyle=selected?'#d58b43':'#c5ae8e';g.lineWidth=selected?4:2;g.stroke();path(`M${x+13} ${roofY-4} L${x+31} ${roofY-23} L${x+49} ${roofY-4}Z`,c.color,'#765c49',2);txt(c.name,x+91,roofY-4,12,'#5c4a3d')});
  txt(task.selected<0?'Выбери одну из цветных крыш внизу':`Выбрана крыша: ${task.colors[task.selected].name}. Теперь нажми на дом № ${task.colors[task.selected].number}`,480,485,14,'#6e5745');
 }else if(task.kind==='paint'){
  txt('Собери капли в нужном порядке',480,150,18);const colors=['#ed79a0','#f1c84f','#80b9d1','#8dbb8c','#ae8bc7'];const names=['Розовая','Жёлтая','Голубая','Зелёная','Фиолетовая','Розовая'];for(let i=0;i<6;i++){const done=i<task.at;circle(300+i*72,215,done?21:27,colors[[0,1,2,3,4,0][i]]);g.strokeStyle=done?'#fff8e9':'#765b48';g.lineWidth=done?3:2;g.beginPath();g.arc(300+i*72,215,done?15:27,0,TAU);g.stroke();if(done){circle(300+i*72,215,10,'#fff8e9');txt('✓',300+i*72,215,13,'#527c55')}}txt('Порядок:',480,280,17);for(let i=0;i<6;i++){g.fillStyle=i===task.at?'#fff0bb':'#e8dcc8';g.beginPath();g.roundRect(180+i*100,320,90,72,12);g.fill();g.strokeStyle='#b89a78';g.stroke();circle(225+i*100,352,14,colors[[0,1,2,3,4,0][i]]);txt(names[i],225+i*100,414,12)}txt(`${task.at}/6 собрано · нажми на каплю правильного цвета`,480,450,15);
 }else if(task.kind==='tiles'){
  txt('Нажми два фрагмента, чтобы поменять их местами',480,150,18);const colors=['#e9a16b','#8bb8c1','#91b38b','#d68a8a'];for(let i=0;i<4;i++){const x=330+i%2*170,y=225+(i/2|0)*110;g.fillStyle=colors[task.tiles[i]-1];g.beginPath();g.roundRect(x-70,y-43,140,86,12);g.fill();g.strokeStyle=task.selected===i?'#d24d8d':'#80684f';g.lineWidth=task.selected===i?7:3;g.stroke();txt('Фрагмент '+task.tiles[i],x,y,17,'#fffaf0');txt(['🌳','🏠','☁️','🌼'][task.tiles[i]-1],x,y-5,27)}txt('Собрано правильно: '+task.tiles.filter((v,i)=>v===i+1).length+'/4',480,445,16);
 }else if(task.kind==='stars'){
  txt('Нажимай большие звёзды по номерам: 1 → 2 → 3 → 4 → 5',480,150,18);
  const pts=task.points;
  g.strokeStyle='#d8b96e';g.lineWidth=8;g.lineCap='round';g.lineJoin='round';
  if(task.trail.length>1){g.beginPath();task.trail.forEach((i,k)=>k?g.lineTo(pts[i][0],pts[i][1]):g.moveTo(pts[i][0],pts[i][1]));g.stroke()}
  pts.forEach(([x,y],i)=>{
   const done=i<task.at,active=i===task.at;
   g.save();g.shadowColor=active?'#f4c64f':'transparent';g.shadowBlur=active?22:0;
   g.fillStyle=done?'#f0c45c':active?'#ffe58b':'#fff8d8';g.strokeStyle=active?'#bd7b35':'#9d805d';g.lineWidth=active?5:3;
   g.beginPath();g.arc(x,y,active?36:29,0,TAU);g.fill();g.stroke();g.restore();
   txt(done?'✓':String(i+1),x,y,22,'#654e3b');
  });
  txt(task.at===0?'Начни со звезды № 1':`Отлично! Теперь нажми звезду № ${Math.min(task.at+1,5)}`,480,425,17,'#6e5745');
  txt(`${task.at}/5 звёзд соединено`,480,452,15,'#8b7057');
 }
}
function update(dt){T+=dt;if(toastT>0)toastT-=dt;if(scene!=='world')return;const dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.down?1:0)-(keys.up?1:0);player.moving=!!(dx||dy);const speed=155;player.x=clamp(player.x+dx*speed*dt,80,880);player.y=clamp(player.y+dy*speed*.55*dt,345,445);if(dx)player.dir=dx;player.walk+=Math.hypot(dx,dy)*dt*8;const tx=player.x+(player.x<480?-70:70);arinaPos.x+=(tx-arinaPos.x)*Math.min(1,dt*3.5);arinaPos.y+=(player.y-arinaPos.y)*Math.min(1,dt*3.5);arinaPos.walk+=Math.abs(tx-arinaPos.x)*dt*.05;arinaPos.dir=player.x<arinaPos.x?-1:1;}
function pointer(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
function hitTask(p){if(!task)return;
 if(task.kind==='bridge'){if(drag){const i=drag.i;if(p.y>260&&p.y<390&&p.x>360&&p.x<600){task.placed[i]=true;if(task.placed.every(Boolean))complete()}else{task.pieces[i].x=220+i*260;task.pieces[i].y=390}drag=null}}
 else if(task.kind==='pipes'){for(let i=0;i<5;i++)if(Math.hypot(p.x-(220+i*130),p.y-290)<48){task.rot[i]=(task.rot[i]+1)%2;if(task.rot.every(v=>v===0))complete();return}}
 else if(task.kind==='roofs'){
  const hx=[150,315,480,645,810];
  if(p.y>410&&p.y<490){for(let i=0;i<5;i++){const x=96+i*166;if(Math.abs(p.x-(x+66))<72&&!task.placed[task.colors[i].number-1]){task.selected=i;return}}}
  if(p.y>235&&p.y<410){const house=hx.findIndex(x=>Math.abs(p.x-x)<62);if(house>=0&&task.selected>=0){const chosen=task.colors[task.selected];if(chosen.number===house+1){task.placed[house]=true;task.selected=-1;toast='Правильно! Крыша на месте.';toastT=1.2;if(task.placed.every(Boolean))complete()}else{toast=`Эта крыша подходит дому № ${chosen.number}. Посмотри на подсказку сверху.`;toastT=2}return}}
 }
 else if(task.kind==='paint'){const wanted=[0,1,2,3,4,0][task.at];const dropColors=[0,1,2,3,4,0];for(let i=0;i<dropColors.length;i++){if(Math.hypot(p.x-(300+i*72),p.y-215)<42){if(dropColors[i]===wanted){task.at++;toast='Капля собрана!';toastT=0.8;if(task.at===6)complete()}else{toast='Сейчас нужна другая капля. Смотри на образец сверху.';toastT=1.5}return}}}
 else if(task.kind==='tiles'){for(let i=0;i<4;i++){const x=330+i%2*170,y=225+(i/2|0)*110;if(Math.abs(p.x-x)<72&&Math.abs(p.y-y)<46){if(task.selected<0)task.selected=i;else{[task.tiles[task.selected],task.tiles[i]]=[task.tiles[i],task.tiles[task.selected]];task.selected=-1;if(task.tiles.every((v,k)=>v===k+1))complete()}return}}}
 else if(task.kind==='stars'){
  const i=task.at,pt=task.points[i];
  if(pt&&Math.hypot(p.x-pt[0],p.y-pt[1])<62){
   task.trail.push(i);task.at++;toast='Звезда соединена!';toastT=.7;
   if(task.at===task.points.length)complete();
  }else if(pt){toast=`Нажми на большую звезду № ${i+1}. Она подсвечена.`;toastT=1.8}
 }
}
cv.addEventListener('pointerdown',e=>{const p=pointer(e);if(scene==='world'){if(Math.hypot(p.x-500,p.y-300)<55||p.y<110)openTask();return}if(scene!=='puzzle'||!overlay.hidden)return;
 if(task.kind==='bridge'){for(let i=0;i<3;i++)if(!task.placed[i]&&Math.hypot(p.x-task.pieces[i].x,p.y-task.pieces[i].y)<60){drag={i,x:p.x,y:p.y};return}}
 hitTask(p)});
cv.addEventListener('pointermove',e=>{if(drag){const p=pointer(e);drag.x=p.x;drag.y=p.y}});
cv.addEventListener('pointerup',e=>{if(drag){const p=pointer(e);hitTask(p)}});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='escape'){pause();return}if(k==='e'||k==='enter'){if(scene==='world')openTask();return}keys[{arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'}[k]||k]=true});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[{arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'}[k]||k]=false});
document.querySelectorAll('.ch51-touch button').forEach(b=>{const k=b.dataset.key;const down=e=>{e.preventDefault();if(k==='e')openTask();else if(k==='esc')pause();else keys[k]=true};const up=()=>keys[k]=false;b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up)});
function frame(ts){const dt=Math.min(.04,(ts-last)/1000||0);last=ts;update(dt);if(scene==='world')drawWorld();else if(scene==='puzzle')drawPuzzle();else if(scene==='menu'||scene==='pause'||scene==='ending'){g.fillStyle='#f4ead4';g.fillRect(0,0,W,H)}hud.innerHTML=`<span>Глава 51 · ${S.ep}/6</span><span>${EP[S.ep-1].name}</span><span>${S.done.length}/6 готово</span>`;if(toastT>0&&scene==='puzzle'&&overlay.hidden){g.fillStyle='#fff8e9';g.beginPath();g.roundRect(270,485,420,34,10);g.fill();txt(toast,480,502,14,'#765a45')}requestAnimationFrame(frame)}
menu();requestAnimationFrame(frame);
})();
