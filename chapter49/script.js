'use strict';
const $=s=>document.querySelector(s),cv=$('#ch49-cv'),g=cv.getContext('2d'),KEY='ch49_progress',TAU=Math.PI*2;
const fresh=()=>({unlocked:1,done:[],ep:1,step:0,got:[],tickets:0,tokens:0,gold:0,secrets:0,found:[],best:{},rides:{},vol:.5,mute:false});
let S=fresh();try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const COL=['#ff4d94','#ffd43b','#4cc9f0','#80ed99','#b388ff'];
const P={x:200,y:900,dir:1,walk:0,moving:false,cheer:0,use:0},cam={x:0,y:400,z:1};
let K={},mode='menu',mg=null,T=0,show=0,msg='',msgT=0;

const O=(id,x,y,name,icon,duo)=>({id,x,y,name,icon,duo});
const LIM=Array(6).fill([580,1100]);
const EP=[
{n:'Регистрация',o:[O('bags',500,800,'Багаж','🧳'),O('cards',1000,700,'Карточки гостей','🗂️'),O('desk',1500,800,'Стойка регистрации','🛎️')],
s:[['bags','Разбери багаж по биркам',['Арина: Смотри, на столе карточки с нашими именами!','Матя: Но мы никому не говорили, что придём…'],'bags'],['cards','Посели гостей по подсказкам','Арина: Все нашли свои номера.','guests'],['desk','Восстанови порядок регистрации','Матя: Нам выдали два ключа!','reg']]},
{n:'Комната № 404',o:[O('grav',1000,750,'Парящая мебель','🛋️'),O('lever',700,900,'Механизм выхода','⚙️',[1300,900])],
s:[['grav','Меняй гравитацию и доберись до двери',['Матя: Мебель падает туда же, куда и я!','Арина: Значит, ею можно загородиться.'],'grav'],['lever','Откройте выход вместе','Арина: Раз, два, три!','rhythm']]},
{n:'Коридор бесконечности',o:[O('hall',400,800,'Странная картина','🖼️'),O('way',1600,800,'Меняющиеся двери','🚪')],
s:[['hall','Осмотри коридор','Арина: Заметь: у каждой двери свой звук. Запоминай значки, а не места!'],['way','Пройди по звукам и значкам','Матя: Коридор наконец закончился.','doors']]},
{n:'Номера из других миров',o:[O('water',350,700,'Подводный номер','🌊'),O('cook',1000,700,'Гостиничная кухня','🍳'),O('music',1650,700,'Музыкальный номер','🎹')],
s:[['water','Проведи воду по трубам слева направо','Арина: Вода подняла нужный сундучок!','water'],['cook','Собери заказы гостей','Матя: Три заказа готовы!','cook'],['music','Повтори мелодию','Арина: Инструменты нам аплодируют.','melody']]},
{n:'Этаж, которого нет',o:[O('lift',300,800,'Лифт без номера','🛗'),O('photo',800,1000,'Старая фотография','📷'),O('book',1250,650,'Журнал постояльцев','📕'),O('letter',1700,1000,'Письмо хозяйки','✉️'),O('think',1000,850,'Сложить улики','🧩')],
s:[['lift','Доведи лифт до 13-го этажа','Арина: Этажа нет на плане, а мы на нём!','lift'],['photo book letter','Найди фото, журнал и письмо',['Фото: на крыше отеля стоит антенна, такая же, как на станции.','Журнал: «Записываю тех, кто ответил на сигнал».','Письмо: «Ответившим я заранее готовлю номера».']],['think','Почему карточки ждали Матю и Арину?','Арина: Отель услышал наш ответ из эфира!','why']]},
{n:'Последний ключ',o:[O('room',500,800,'Зал механизмов','🕹️'),O('lock',1100,700,'Замок на два ключа','🔐',[1250,700]),O('out',1750,900,'Выход','🚶')],
s:[['room','Пройдите зал вдвоём (E — сменить героиню)','Матя: Без тебя я бы не прошла.','coop'],['lock','Поверните ключи одновременно',['За дверью два кресла, столик и большое окно.','Записка: «Некоторые путешествия заканчиваются. Другие только начинаются».','Арина: Отель хранит истории тех, кто в нём был.'],'rhythm'],['out','Выйдите из отеля',['Матя: Смотри… отель исчезает.','Выезд оформлен. До новых встреч!']]]}];
const CODES={},MAZE=[];
const HID=[[1900,1090,'Золотой колокольчик',1],[120,650,'Перо с подушки',2],[1880,620,'Дверная ручка',3],[1000,1090,'Ракушка',4],[120,1090,'Кнопка лифта',5],[1900,620,'Открытка из отеля',6]];
const SEATS=[];
let era=0,grav=0,dlg=null,pending=false,flash=0,chat=0;
const ok=()=>true
const doors=()=>[];
/* ---------- Арина ---------- */
const A={x:0,y:0,dir:1,goal:null,trail:[],walk:0};
const together=()=>true;
function follow(dt){const last=A.trail.at(-1);if(!last||Math.hypot(last[0]-P.x,last[1]-P.y)>12)A.trail.push([P.x,P.y]);
 let t=A.goal?{x:A.goal[0],y:A.goal[1]}:A.trail.length>7?{x:A.trail[0][0],y:A.trail[0][1]}:null;
 let d=t?Math.hypot(t.x-A.x,t.y-A.y):0;if(t&&d<8){if(!A.goal)A.trail.shift();d=0}
 if(d){const v=Math.min(d,(A.trail.length>30?420:250)*dt);A.dir=t.x<A.x?-1:1;A.x+=(t.x-A.x)/d*v;A.y+=(t.y-A.y)/d*v;A.walk+=dt*10}else{A.walk=0;A.dir=P.x<A.x?-1:1}}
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
/* ---------- радиоэфир ---------- */
let radio=null;
function radioOn(){if(radio||!ac)return;const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),a=b.getChannelData(0);let l=0;for(let i=0;i<a.length;i++){l=l*.9+(Math.random()*2-1)*.3;a[i]=l}
 const src=ac.createBufferSource(),f=ac.createBiquadFilter(),n=ac.createGain(),osc=ac.createOscillator(),t=ac.createGain();src.buffer=b;src.loop=true;f.type='bandpass';n.gain.value=t.gain.value=0;src.connect(f).connect(n).connect(ac.destination);osc.connect(t).connect(ac.destination);src.start();osc.start();radio={src,f,n,osc,t}}
function radioOff(){if(radio){radio.src.stop();radio.osc.stop();radio.n.disconnect();radio.t.disconnect();radio=null}}
/* ---------- звук ---------- */
let ac,beat=0;
function tone(f,d=.15,type='sine',v=.2){if(!ac||S.mute||!S.vol)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(v*S.vol,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start();o.stop(t+d)}
const arp=(a,type)=>a.forEach((f,i)=>setTimeout(()=>tone(f,.25,type),i*90));
const SFX={coin:()=>arp([988,1319],'square'),win:()=>arp([523,659,784,1047],'triangle'),gate:()=>arp([110,98,87,131],'sawtooth'),ride:()=>arp([262,330,392,523,659],'sine'),light:()=>arp([660,880,1100],'sine'),bad:()=>tone(130,.3,'sawtooth')};
const MUS=[['sine',700,[57,0,0,64,0,60,0,0]],['sine',560,[50,57,62,0,60,57,0,0]],['triangle',620,[62,0,69,65,0,72,0,0]],['square',420,[69,76,81,0,74,81,86,0]],['sine',760,[53,60,65,64,0,57,62,0]],['triangle',420,[60,64,67,72,74,76,79,84]]];
(function music(){const [type,ms,n]=MUS[S.ep-1],m=n[beat++%n.length];if(m&&mode!=='pause'&&!document.hidden&&!radio&&!S.mute&&ac){const v=S.vol;S.vol=S.mvol??.4;tone(440*2**((m-69)/12),ms/600,type,type==='square'?.06:.15);S.vol=v}setTimeout(music,ms)})();
const audio=()=>{try{ac=ac||new AudioContext();ac.resume()}catch{}};

/* ---------- окна ---------- */
function ui(html,btns,m='ui'){mode=m;K={};$('#ch49-card').innerHTML=html;btns.forEach(([t,f,off])=>{const b=document.createElement('button');b.textContent=t;b.disabled=!!off;b.onclick=()=>{audio();f()};$('#ch49-card').append(b)});$('#ch49-ov').hidden=false}
const play=()=>{$('#ch49-ov').hidden=true;mode='play'};
const menu=()=>ui('<h2>Отель тысячи дверей</h2><p>Глава 49. WASD — идти, Shift — быстрее, E — действие и разговор с Ариной, H — подсказка, Esc — пауза.</p>',[['Продолжить',()=>start(S.ep,false)],...EP.map((e,i)=>[`${i+1}. ${e.n}${S.done.includes(i+1)?' ✓':''}`,()=>start(i+1,true),i+1>S.unlocked]),...(S.done.length===6?[['Перейти к главе 50',next]]:[]),['Настройки звука',()=>sound(menu)],['В главное меню',()=>go('openMainMenu','../index.html')]],'menu');
function sound(back){ui(`<h3>Звук</h3><p>Эффекты</p><input type="range" min="0" max="1" step=".1" value="${S.vol}"><p>Музыка</p><input id="mus" type="range" min="0" max="1" step=".1" value="${S.mvol??.4}">`,[[S.mute?'Включить звук':'Выключить звук',()=>{S.mute=!S.mute;save();sound(back)}],['Назад',back]],mode);$('#ch49-card input').oninput=e=>{S.vol=+e.target.value;save();tone(660)};$('#mus').oninput=e=>{S.mvol=+e.target.value;save()}}
const pause=()=>ui('<h2>Пауза</h2>',[['Продолжить',()=>mg?($('#ch49-ov').hidden=true,mode='game'):play()],['Перезапустить эпизод',()=>start(S.ep,true)],['Настройки звука',()=>sound(pause)],['Перезапустить главу',()=>ui('<h3>Стереть прогресс главы 49?</h3>',[['Да, начать заново',()=>{S=fresh();save();mg=null;start(1,true)}],['Отмена',pause]],'pause')],['Вернуться в меню главы',()=>{mg=null;menu()}]],'pause');
function go(fn,url){try{if(parent!==window&&typeof parent[fn]==='function')return fn==='loadChapter'?parent[fn](46):parent[fn]()}catch{}location.href=url}
function next(){if(next.busy)return;next.busy=true;try{if(parent!==window&&typeof parent.loadChapter==='function'){parent.loadChapter(50);return}}catch{}location.href='../chapter50/index.html'}

/* ---------- ход эпизода ---------- */
function start(n,reset){audio();mg=null;show=0;pending=false;era=0;grav=0;P.sit=false;A.goal=null;A.trail=[];
 if(reset||S.done.includes(n)){if(S.snap&&S.snap.ep===n&&!S.done.includes(n))Object.assign(S,S.snap.d);S.step=0;S.got=[]}
 S.ep=n;if(!S.step&&!S.got.length)S.snap={ep:n,d:{secrets:S.secrets,found:[...S.found]}};save();P.x=200;P.y=n===6?1000:750;A.x=P.x-70;A.y=P.y;play();say(EP[n-1].n+'. (E или клик — дальше)')}
const say=t=>{const q=[].concat(t);dlg={t:q.shift(),q,n:0}};
function talk(){if(dlg.n<dlg.t.length)dlg.n=dlg.t.length;else if(dlg.q.length)say(dlg.q);else dlg=null}
const step=()=>EP[S.ep-1].s[S.step];
const active=()=>{const s=step();return s?EP[S.ep-1].o.filter(o=>s[0].split(' ').includes(o.id)&&!S.got.includes(o.id)&&(o.e===undefined||o.e===era)):[]};
const near=()=>[...active(),...doors()].find(o=>Math.hypot(o.x-P.x,o.y-P.y)<80);
const TALK=['Арина: Читай бирки внимательно, там всё написано.','Арина: Сначала подумай, что упадёт первым.','Арина: Слушай звук и смотри на значок.','Арина: Можно начать с любого номера, который светится.','Арина: Ответ спрятан в фото, журнале и письме.','Арина: Встану там, где скажешь!'];
function act(){const o=near();if(!o){if(together()&&Math.hypot(A.x-P.x,A.y-P.y)<110){say(TALK[S.ep-1]);tone(700)}return}P.use=.4;tone(520);A.dir=o.x<A.x?-1:1;
 if(o.id==='gate'){flash=1;SFX.ride();if(o.go===undefined){grav^=1;return}era=o.go;P.x=200;P.y=780;return}
 if(o.duo)A.goal=o.duo;const m=step()[3];m?launch(m,()=>advance(o)):advance(o)}
function advance(o){A.goal=S.ep===4&&o.id==='plate'?o.duo:null;const s=step(),ids=s[0].split(' ');S.got.push(o.id);SFX.coin();
 if(ids.every(i=>S.got.includes(i))){S.step++;S.got=[];P.cheer=1.2;say(s[2]);
  if(S.ep===6&&!step()){show=8;SFX.win()}
  if(!step())finish()}else say('Найдено: '+S.got.length+' из '+ids.length);save()}
function finish(){if(!S.done.includes(S.ep))S.done.push(S.ep);S.unlocked=Math.max(S.unlocked,Math.min(6,S.ep+1));save();pending=true}
function results(){pending=false;const n=S.ep,res=`<p>Шагов пройдено: ${EP[n-1].s.length}<br>Секреты: ${S.found.length}/6</p>`;
 if(n<6)return ui(`<h2>Эпизод ${n} пройден</h2>${res}`,[['Дальше',()=>start(n+1,true)]]);
 try{parent!==window&&parent.onChapterCompleted?.(49,{chapter:49,secrets:S.secrets,found:S.found.length,best:S.best})}catch{}
 SFX.win();ui(`<h2>Глава 49 завершена!</h2>${res}`,[['Перейти к главе 50',next],['Меню главы',menu]])}

/* ---------- мини-игры ---------- */
const mix=a=>a.sort(()=>Math.random()-.5);
const SORT={bags:{items:['🧳 с якорем','👜 с ложкой','🎒 с нотой','💼 с лупой'],bins:['Моряк','Повар','Музыкант','Сыщик'],ans:[0,1,2,3]},
guests:{items:['Моряк','Повар','Музыкант','Сыщик'],bins:['№1','№2','№3','№4'],ans:[1,0,3,2],clue:'Музыкант в №4. Повар в №1. Моряк не рядом с музыкантом.'}};
const PICK={reg:{q:'Что делает гость по порядку?',c:['🔑 Получает ключ','✍️ Пишет имя','🛎️ Звонит в звонок'],ans:[2,1,0]},why:{q:'Почему отель ждал именно их?',c:['Они бронировали номер','Они ответили на сигнал станции','Карточки лежат там случайно'],ans:[1]}};
const FOOD=['🍞','🧀','🍅','🥚','🥬','🍓'],PIPE=[[6,12,5,3],[9,3,10,10],[10,6,9,5]].flat(),INS=['🎹','🎸','🥁','🎺'],SIGN=['🌙','⭐','🍀'];
const GRAV=['M..#..','.B....','...B#.','#.....','..#..E'];
const COOP=['..#.C.#D.','M.#...#.1','..a...b..','R.#...#.2','.A#.B.#..'];
const turn=m=>((m<<1)|(m>>3))&15;
const rnd=n=>Array.from({length:n},()=>Math.random()*4|0);
function gravState(){const boxes=[];let me;GRAV.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='M')me=[x,y];if(c==='B')boxes.push([x,y])}));return{me,boxes}}
const NEW={rhythm:()=>({n:0}),bags:()=>({sel:-1,put:[]}),guests:()=>({sel:-1,put:[]}),reg:()=>({n:0,order:[0,1,2]}),why:()=>({n:0,order:mix([0,1,2])}),
grav:gravState,doors:()=>({round:0,seq:rnd(3).map(v=>v%3),i:0,pos:[0,1,2],at:0}),water:()=>({p:PIPE.map(v=>{for(let k=1+Math.random()*3|0;k--;)v=turn(v);return v})}),
cook:()=>({n:0,i:0,left:15,order:rnd(3)}),melody:()=>({round:0,seq:rnd(3),i:0,at:0}),lift:()=>({floor:1,used:0}),coop:()=>({g:[[0,1],[0,3]],who:0})};
const open49=(m,c)=>{const plate=c==='a'?'AC':'BD';return m.g.some(([x,y])=>plate.includes(COOP[y][x]))};
const wet=p=>{const q=[[0,1,8]],seen=new Set();while(q.length){const[x,y,from]=q.shift(),i=y*4+x;if(!(p[i]&from)||seen.has(i))continue;seen.add(i);
 if(x===3&&y===1&&p[i]&2)return{seen,done:true};[[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]].forEach(([bit,dx,dy,back])=>{const X=x+dx,Y=y+dy;if(p[i]&bit&&X>=0&&X<4&&Y>=0&&Y<3)q.push([X,Y,back])})}return{seen}};
function extraInput(x,y,key){const m=mg,t=m.type,col=(x0,w,n)=>{const i=Math.floor((x-x0)/w);return i>=0&&i<n?i:-1};
 if(t==='rhythm'){if(Math.abs((m.t*150)%260-200)<30){hit();if(m.score>=5)win()}else SFX.bad();return}
 if(SORT[t]){const c=col(160,160,4);if(c<0)return;if(y>170&&y<260&&!m.put.includes(c))m.sel=c;else if(y>320&&y<420&&m.sel>=0){if(SORT[t].ans[m.sel]===c){m.put.push(m.sel);m.sel=-1;SFX.coin();if(m.put.length===4)win()}else{SFX.bad();m.sel=-1}}}
 else if(PICK[t]){const i=Math.floor((y-170)/80);if(i<0||i>2)return;if(m.order[i]!==PICK[t].ans[m.n])return fail();tone(600+m.n*150);if(++m.n===PICK[t].ans.length)win()}
 else if(t==='grav'){const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};if(!key&&y>420){gravState&&Object.assign(m,gravState());return}
  if(!key){const a=x-480,b=y-270;key=Math.abs(a)>Math.abs(b)?a>0?'right':'left':b>0?'down':'up'}const v=D[key];if(!v)return;const[dx,dy]=v;tone(200,.15,'square',.1);
  const all=[m.me,...m.boxes].sort((a,b)=>(b[0]-a[0])*dx+(b[1]-a[1])*dy);let out=false;
  for(const q of all)for(;;){const X=q[0]+dx,Y=q[1]+dy,c=GRAV[Y]?.[X];if(!c||c==='#'||all.some(z=>z!==q&&z[0]===X&&z[1]===Y))break;q[0]=X;q[1]=Y;if(q===m.me&&c==='E'){out=true;break}}if(out)win()}
 else if(t==='doors'){if(m.at<m.seq.length+.5)return;const c=col(255,150,3);if(c<0||y<200||y>400)return;const v=m.pos[c];tone(300+v*200,.3);if(v!==m.seq[m.i])return fail();if(++m.i===m.seq.length){if(++m.round===3)return win();m.seq=rnd(3+m.round).map(v=>v%3);m.i=0;m.at=0;mix(m.pos)}}
 else if(t==='water'){const cx=col(320,80,4),cy=Math.floor((y-160)/80);if(cx<0||cy<0||cy>2)return;m.p[cy*4+cx]=turn(m.p[cy*4+cx]);tone(400);if(wet(m.p).done)win()}
 else if(t==='cook'){const i=key?+key-1:y>330&&y<430?col(180,100,6):-1;if(i<0||i>5)return;if(i!==m.order[m.i]){SFX.bad();m.i=0;return}tone(500+m.i*120);if(++m.i===m.order.length){SFX.coin();if(++m.n===3)return win();m.i=0;m.left=15;m.order=Array.from({length:3+(m.n>1)},()=>Math.random()*6|0)}}
 else if(t==='melody'){if(m.at<m.seq.length*.7+.5)return;const i=key?+key-1:y>220&&y<360?col(240,120,4):-1;if(i<0||i>3)return;tone(262*[1,1.25,1.5,2][i],.35,'triangle');if(i!==m.seq[m.i])return fail();if(++m.i===m.seq.length){if(++m.round===3)return win();m.seq=rnd(3+m.round);m.i=0;m.at=-.6}}
 else if(t==='lift'){const b=key?+key-1:y>330&&y<420?col(330,150,2):-1;if(b<0||b>1)return;const f=m.floor+(b?-3:5);if(f<1||f>15)return SFX.bad();m.floor=f;m.used++;tone(200+f*40,.3);if(f===13)win();else if(m.used>=8)fail()}
 else if(t==='coop'){if(key==='swap'){m.who^=1;return tone(800)}const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  if(!key){const cx=Math.floor((x-228)/56),cy=Math.floor((y-150)/56),k=m.g.findIndex(q=>q[0]===cx&&q[1]===cy);if(k>=0){m.who=k;return}const[px,py]=m.g[m.who],a=cx-px,b=cy-py;key=Math.abs(a)>Math.abs(b)?a>0?'right':'left':b>0?'down':'up'}
  if(!D[key])return;const q=m.g[m.who],X=q[0]+D[key][0],Y=q[1]+D[key][1],c=COOP[Y]?.[X],other=m.g[m.who^1];if(!c||c==='#'||(c==='a'||c==='b')&&!open49(m,c)||other[0]===X&&other[1]===Y)return;q[0]=X;q[1]=Y;tone(500,.06);
  if(m.g.every(([x,y])=>'12'.includes(COOP[y][x])))win()}}
function extraDraw(dt){const m=mg,t=m.type,box=(x,y,w,h,label,c='#5a3fb0',z=20)=>{rect(x,y,w,h,c);txt(label,x+w/2,y+h/2+z/3,z)};
 if(t==='rhythm'){rect(330,350,300,8,'#ffd166');txt('🎵',480,150+(m.t*150)%260,44);txt(`${m.score}/5`,480,450)}
 if(SORT[t]){const q=SORT[t];if(q.clue)txt(q.clue,480,140,16,'#ffd43b');q.items.forEach((v,i)=>m.put.includes(i)||box(165+i*160,170,150,90,v,m.sel===i?'#ff4d94':'#5a3fb0',17));q.bins.forEach((v,i)=>{const k=m.put.find(j=>q.ans[j]===i);box(165+i*160,320,150,100,v,k===undefined?'#3b2f6e':'#2f8f5b');if(k!==undefined)txt(q.items[k],240+i*160,405,13)})}
 if(PICK[t]){txt(PICK[t].q,480,140,20,'#ffd43b');m.order.forEach((c,i)=>box(240,170+i*80,480,65,PICK[t].c[c],PICK[t].ans.slice(0,m.n).includes(c)?'#2f8f5b':'#5a3fb0'))}
 if(t==='grav'){GRAV.forEach((row,y)=>[...row].forEach((c,x)=>{rect(300+x*60,130+y*58,58,56,c==='#'?'#111':'#3b2f6e');if(c==='E')txt('🚪',329+x*60,170+y*58,34)}));m.boxes.forEach(([x,y])=>txt('🪑',329+x*60,170+y*58,38));circle(329+m.me[0]*60,158+m.me[1]*58,20,'#ff5fa2');txt('Матя',329+m.me[0]*60,163+m.me[1]*58,12);txt('↻ Начать заново (клик здесь)',480,455,16)}
 if(t==='doors'){m.at+=dt;const i=Math.floor(m.at),show=m.at<m.seq.length;if(show&&m.last!==i+'-'+m.round){m.last=i+'-'+m.round;tone(300+m.seq[i]*200,.5)}
  if(show)box(405,200,150,200,SIGN[m.seq[i]],COL[m.seq[i]],60);else m.pos.forEach((v,c)=>box(265+c*150,200,130,200,SIGN[v],'#6b4a2e',50));txt(show?'Слушай и запоминай…':`Этап ${m.round+1}/3 · дверь ${m.i+1}/${m.seq.length}`,480,445)}
 if(t==='water'){const w=wet(m.p).seen;txt('💧',290,265,36);txt('📦',670,265,36);m.p.forEach((v,i)=>{const x=320+i%4*80,y=160+(i/4|0)*80;rect(x,y,76,76,'#2b2060');const c=w.has(i)?'#4cc9f0':'#8d86b8';rect(x+29,y+29,18,18,c);if(v&1)rect(x+29,y,18,38,c);if(v&2)rect(x+38,y+29,38,18,c);if(v&4)rect(x+29,y+38,18,38,c);if(v&8)rect(x,y+29,38,18,c)})}
 if(t==='cook'){m.left-=dt;txt(`Заказ ${m.n+1}/3 · ${Math.ceil(m.left)} с`,480,150);m.order.forEach((v,i)=>box(480-m.order.length*40+i*80,180,70,70,FOOD[v],i<m.i?'#2f8f5b':'#3b2f6e',36));FOOD.forEach((f,i)=>{box(183+i*100,330,94,90,f,'#5a3fb0',40);txt(i+1,230+i*100,445,14)});if(m.left<0)fail()}
 if(t==='melody'){m.at+=dt;const n=Math.floor(m.at/.7),lit=m.at>0&&n<m.seq.length&&m.at%.7<.5?m.seq[n]:-1;if(lit>=0&&m.last!==n+'-'+m.round){m.last=n+'-'+m.round;tone(262*[1,1.25,1.5,2][lit],.45,'triangle')}INS.forEach((e,i)=>box(245+i*120,220,110,140,e,lit===i?COL[i]:'#3b2f6e',54));txt(m.at<m.seq.length*.7+.5?'Слушай…':`Этап ${m.round+1}/3: ${m.i}/${m.seq.length}`,480,420)}
 if(t==='lift'){txt(m.floor,480,240,90,'#ffd43b');txt(`Нажатий: ${m.used}/8`,480,290,16);box(335,330,140,90,'▲ 5','#5a3fb0',34);box(485,330,140,90,'▼ 3','#5a3fb0',34)}
 if(t==='coop'){COOP.forEach((row,y)=>[...row].forEach((c,x)=>{const X=228+x*56,Y=150+y*56;rect(X,Y,54,54,c==='#'?'#111':(c==='a'||c==='b')?open49(m,c)?'#2f8f5b':'#a33':'#3b2f6e');if('ABCD'.includes(c)){circle(X+27,Y+27,18,c==='A'||c==='C'?'#ffd43b':'#4cc9f0')}if('12'.includes(c))txt('⭐',X+27,Y+38,28)}));
  m.g.forEach(([x,y],i)=>{const X=255+x*56,Y=177+y*56;circle(X,Y,22,m.who===i?'#fff':'#0000');circle(X,Y,18,i?'#d63b3b':'#ff5fa2');txt(i?'А':'М',X,Y+6,18)});txt('Жёлтые плиты открывают левую дверь, голубые — правую',480,455,15)}}
function launch(type,done){mode='game';dlg=null;K={};mg={type,done,t:0,score:0,miss:0,x:480,i:0,items:[],seq:Array.from({length:S.ep===3?3:5},()=>Math.random()*4|0),sw:[0,0,0,0],code:'',wait:1.5+Math.random()*2,...NEW[type]?.()}}
const HELP={code:'Набери код из записки (клик или цифры)',seq:'Смотри, потом повтори: клик или клавиши 1–4',switch:'Зажги все лампы. Рубильник меняет и соседей (клик или 1–4)',shoot:'Кликай по мишеням: 8 попаданий за 25 секунд',react:'Жми E или кликни, когда станет зелёным. 3 раза',toss:'Жми E или кликни, когда стрелка в зелёной зоне. 3 раза',catch:' A/D или пальцем. Поймай 5 осколков времени',dodge:'Двигайся A/D или пальцем. Продержись 20 секунд'};
Object.assign(HELP,{rhythm:'Жми E или кликни, когда нота на черте. 5 раз',bags:'Кликни чемодан, потом хозяина',guests:'Кликни гостя, потом номер',reg:'Нажимай действия по порядку',why:'Выбери верный вывод',grav:'WASD/стрелки или клик меняют гравитацию. Всё скользит!',doors:'Двери меняются местами: ищи значки по порядку',water:'Поворачивай трубы, пока вода не дойдёт до сундука',cook:'Клади продукты по порядку заказа (клик или 1–6)',melody:'Повтори мелодию (клик или 1–4)',lift:'Нужен 13-й этаж за 8 нажатий',coop:'WASD ходить, E или клик по героине — сменить'});
function win(){const m=mg;S.best[m.type]=Math.max(S.best[m.type]||0,Math.round(m.score*100/(1+m.miss*.2)));save();mg=null;mode='play';SFX.win();m.done()}
function fail(){const{type,done}=mg;SFX.bad();launch(type,done);say('Не вышло, ещё разок!')}
const hit=()=>{mg.score++;SFX.coin()};
function input(x,y,key){if(NEW[mg.type])return extraInput(x,y,key);const m=mg,i=key?+key-1:Math.floor((x-240)/120);
 if(m.type==='code'){const d=key||(y>260&&y<420?String(1+Math.floor((x-330)/100)+3*Math.floor((y-260)/55)):'');if(!/^[1-9]$/.test(d))return;m.code+=d;tone(300+d*60);if(m.code.length===3)m.code===CODES[S.ep]?win():fail()}
 else if(m.type==='seq'){if(m.t<m.seq.length*.9+.5||i<0||i>3)return;tone(330+i*110,.3);if(i!==m.seq[m.i])return fail();m.score++;if(++m.i===m.seq.length)win()}
 else if(m.type==='switch'){if(i<0||i>3)return;[i-1,i,i+1].forEach(j=>j>=0&&j<4&&(m.sw[j]^=1));SFX.light();if(m.sw.every(Boolean)){m.score=5;win()}}
 else if(m.type==='shoot'){const n=m.items.findIndex(q=>Math.hypot(q.x-x,q.y-y)<34);if(n>=0){m.items.splice(n,1);hit()}else m.miss++}
 else if(m.type==='react'){if(m.wait>0){m.miss++;SFX.bad();m.wait=1.5+Math.random()*2}else{hit();m.wait=1.5+Math.random()*2;if(m.score>=3)win()}}
 else if(m.type==='toss'){if(Math.abs(Math.sin(m.t*2.6))<.25){hit();if(m.score>=3)win()}else{m.miss++;SFX.bad()}}}
const txt=(s,x,y,z=20,c='#fff')=>{g.fillStyle=c;g.font=`bold ${z}px system-ui`;g.textAlign='center';g.fillText(s,x,y)};
const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function game(dt){const m=mg;m.t+=dt;rect(140,60,680,430,'#1b1248f2');txt(HELP[m.type],480,100,18);if(m.hint)txt('💡 '+GAME[m.type],480,478,16,'#ffd43b');if(NEW[m.type])return extraDraw(dt);
 if(m.type==='code'){txt(m.code.padEnd(3,'•'),480,200,56,'#ffd43b');for(let i=0;i<9;i++){const x=335+i%3*100,y=262+(i/3|0)*55;rect(x,y,90,48,'#5a3fb0');txt(i+1,x+45,y+32,24)}}
 if(m.type==='seq'||m.type==='switch'){const lit=m.type==='seq'&&m.t<m.seq.length*.9+.5&&m.t>.5&&(m.t-.5)%.9<.6?m.seq[(m.t-.5)/.9|0]:-1;for(let i=0;i<4;i++){const on=m.type==='seq'?lit===i:m.sw[i];circle(300+i*120,280,48,on?COL[i]:'#3b2f6e');txt(i+1,300+i*120,370)}if(m.type==='seq')txt(m.t<m.seq.length*.9+.5?'Смотри…':`Твой ход: ${m.i}/${m.seq.length}`,480,180)}
 if(m.type==='shoot'){if(m.items.length<3)m.items.push({x:200+Math.random()*560,y:170+Math.random()*260,v:(Math.random()-.5)*220});for(const q of m.items){q.x+=q.v*dt;if(q.x<180||q.x>780)q.v*=-1;[[30,'#fff'],[20,'#ff4d94'],[9,'#ffd43b']].forEach(([r,c])=>circle(q.x,q.y,r,c))}txt(`${m.score}/8 · ${Math.ceil(25-m.t)} с`,480,135);if(m.score>=8)win();else if(m.t>25)fail()}
 if(m.type==='react'){m.wait-=dt;circle(480,290,90,m.wait>0?'#e5484d':'#3ddc84');txt(`${m.score}/3`,480,440)}
 if(m.type==='toss'){rect(230,300,500,26,'#3b2f6e');rect(417,300,126,26,'#3ddc84');rect(477+Math.sin(m.t*2.6)*247,280,6,66,'#fff');txt(`${m.score}/3`,480,420)}
 if(m.type==='catch'||m.type==='dodge'){const c=m.type==='catch';m.x=Math.max(170,Math.min(790,m.x+((K.right?1:0)-(K.left?1:0))*430*dt));m.wait-=dt;if(m.wait<0){m.items.push({x:180+Math.random()*600,y:130});m.wait=c?.65:.38}
  for(const q of m.items){q.y+=(c?180:250)*dt;txt(c?'⭐':'☄️',q.x,q.y,30);if(q.y>415&&q.y<460&&Math.abs(q.x-m.x)<(c?45:30)){q.y=999;if(c)hit();else return fail()}}
  m.items=m.items.filter(q=>q.y<470);txt('🛸',m.x,450,44);txt(c?`${m.score}/5`:`${Math.ceil(20-m.t)} с`,480,135);if(c&&m.score>=5)win();else if(!c&&m.t>20){m.score=20;win()}}}

/* ---------- Матя (облик из глав 27/43) ---------- */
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

/* ---------- отель ---------- */
function world(){const k=S.ep,gone=k===6&&S.step>2;rect(0,0,2000,1200,['#4a2030','#2a2a55','#2b1a3a','#103844','#2a241c','#3a2240'][k-1]);
 const fade=gone?Math.max(0,(show-2)/6):1;g.globalAlpha=fade;rect(0,560,2000,640,k===2?'#44447a':'#7a2f3f');for(let x=0;x<2000;x+=80)rect(x,560,40,640,'#0001');
 if(k===1){txt('ОТЕЛЬ ТЫСЯЧИ ДВЕРЕЙ',1000,330,70,'#ffd166');txt('У нас найдётся комната для каждого',1000,380,26);rect(1380,700,260,80,'#6b4a2e');for(let i=0;i<8;i++){circle(150+i*240,440,28,'#ffd16655');circle(150+i*240,440,10,'#ffd166')}}
 if(k===2)for(let i=0;i<14;i++)txt(['🛏️','🪑','📚','🛋️','🕰️'][i%5],i*151%1950,260+i*97%300+Math.sin(T*2+i)*40,60);
 if(k===3)for(let i=0;i<12;i++){const x=(i*190-T*40)%2280+2280;const X=x%2280-140;rect(X,330+Math.sin(T+i)*20,100,200,COL[(i+(T/3|0))%5]+'99');circle(X+80,430,7,'#ffd166');txt(['🌙','🌊','🌵','👁️'][(i+(T/4|0))%4],X+50,300,40)}
 if(k===4){[[350,'#1d6f9a','🐠'],[1000,'#a8672a','🥘'],[1650,'#5a2a8a','🎶']].forEach(([x,c,e])=>{rect(x-260,240,520,330,c);for(let i=0;i<5;i++)txt(e,x-180+i*90,340+Math.sin(T*2+i)*40+i%2*80,36)})}
 if(k===5)for(let i=0;i<9;i++){rect(100+i*220,330,120,160,'#8d7656');rect(112+i*220,342,96,136,'#3a3024');txt(['👒','🎩','👓'][i%3],160+i*220,430,44)}
 if(k===6&&S.step>1){rect(650,190,700,340,'#0e1736');['📡','🏛️','🚂','🎡','🎠'].forEach((e,i)=>txt(e,720+i*140,380+Math.sin(T+i)*10,70));txt('🪑',700,620,90);txt('🪑',1320,620,90)}
 else if(k===6)for(let i=0;i<10;i++){rect(100+i*200,330,110,230,'#6b4a2e');circle(185+i*200,450,7,'#ffd166')}
 g.globalAlpha=1;if(gone)for(let i=0;i<50;i++)circle(i*89%2000,900-(T*90+i*53)%700,4,'#ffd166');
 HID.forEach(([x,y,n,e],i)=>e===k&&!S.found.includes(i)&&txt('✨',x,y,22));
 const a=active();for(const o of EP[k-1].o){if(S.got.includes(o.id))continue;const on=a.includes(o);if(on){circle(o.x,o.y-12,34+Math.sin(T*5)*4,'#ffd43b55');if(o.duo)circle(o.duo[0],o.duo[1],22,'#b388ff88')}txt(o.icon,o.x,o.y,34);if(on)txt(o.name,o.x,o.y+22,14)}
 const joy=P.cheer>0?Math.abs(Math.sin(T*10))*14:0;arina(A.x,A.y-joy);if(joy)txt('!',A.x+30,A.y-125,30,'#ffd43b')}
function update(dt){let dx=(K.right?1:0)-(K.left?1:0),dy=(K.down?1:0)-(K.up?1:0);P.moving=!!(dx||dy);
 if(P.moving){P.sit=false;const run=K.run?1.7:1,v=210*run*dt/Math.hypot(dx,dy);const [a,b]=LIM[S.ep-1],nx=Math.max(40,Math.min(1960,P.x+dx*v)),ny=Math.max(a,Math.min(b,P.y+dy*v));if(ok(nx,P.y))P.x=nx;if(ok(P.x,ny))P.y=ny;if(dx)P.dir=dx;const o=P.walk;P.walk+=dt*9*run;if((o/Math.PI|0)!==(P.walk/Math.PI|0))tone(90,.05,'triangle',.15)}
 HID.forEach(([x,y,n,e],i)=>{if(e===S.ep&&!era&&!S.found.includes(i)&&Math.hypot(x-P.x,y-P.y)<40){S.found.push(i);S.secrets++;SFX.coin();say('Секрет: '+n+'!');save()}})}
let last=0;
function frame(t){requestAnimationFrame(frame);if(t-last<32)return;const dt=Math.min((t-last)/1000,.05);last=t;if(mode==='pause')return;T+=dt;P.jump-=dt;if(!(mode==='game'&&mg?.type==='tuner'))radioOff();if(together())follow(dt);else{A.x=1700;A.y=900}P.cheer-=dt;P.use-=dt;msgT-=dt;if(mode==='play'&&!dlg)update(dt);else P.moving=false;
 if(show>0)show-=dt;const high=show>0,z=high?.5:1.25,f=Math.min(1,dt*4);cam.z+=(z-cam.z)*f;const vw=960/cam.z,vh=540/cam.z;
 cam.x+=(Math.max(0,Math.min(2000-vw,(high?1000:P.x)-vw/2))-cam.x)*f;cam.y+=(Math.max(0,Math.min(1200-vh,(high?600:P.y)-vh/2))-cam.y)*f;
 g.save();g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);world();const up=P.jump>0?Math.sin(P.jump/.5*Math.PI)*60:0;g.save();if(grav){g.translate(0,P.y*2-90);g.scale(1,-1)}matya(P.x,P.y-up);g.restore();hintT-=dt;const tg=active()[0];if(hintT>0&&tg)txt('👇',tg.x,tg.y-55+Math.sin(T*6)*8,36);flash-=dt;
 g.restore();if(flash>0)rect(0,0,960,540,`rgba(180,140,255,${flash*.7})`);
 const n=near();if(mode==='play'&&n)txt(`[E] ${n.name}`,480,470,22,'#ffd43b');if(dlg&&mode==='play'){dlg.n+=dt*40;rect(40,400,880,120,'#000d');g.fillStyle='#fff';g.font='bold 18px system-ui';g.textAlign='left';let line='',y=438;for(const w of dlg.t.slice(0,dlg.n|0).split(' ')){if(g.measureText(line+w).width>820){g.fillText(line,70,y);line='';y+=26}line+=w+' '}g.fillText(line,70,y)}
 if(pending&&!dlg&&show<=0&&mode==='play')results();
 if(mg&&mode==='game')game(dt);
 $('#ch49-hud').innerHTML=mode==='menu'?'':`Эпизод ${S.ep}: ${EP[S.ep-1].n}<br>Шаг ${Math.min(S.step+1,EP[S.ep-1].s.length)}/${EP[S.ep-1].s.length} · ✨ секреты ${S.found.length}/6<br>Задача: ${step()?.[1]||'Эпизод пройден. Esc — меню'}<br><small>WASD · Shift · E · H — подсказка · Esc</small>`}

/* ---------- управление ---------- */
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run',KeyE:'e',KeyH:'hint',Space:'jump',Escape:'esc'};
const HINTS=[['Багаж слева.','Карточки в центре.','Стойка справа.'],['Мебель в центре.','Рычаг левее и ниже.'],['Картина слева.','Двери справа.'],['Подводный номер слева.','Кухня в центре.','Музыка справа.'],['Лифт слева.','Фото внизу, журнал вверху, письмо справа внизу.','Улики складываются в центре.'],['Зал слева.','Замок в центре.','Выход справа.']];
const GAME={bags:'Якорь у моряка, ложка у повара.',guests:'Моряк в №2, сыщик в №3.',reg:'Сначала звонок.',why:'Перечитай письмо и журнал.',grav:'Начни вниз или вправо. Стулья служат упорами.',doors:'Повторяй значки про себя.',water:'Иди по синей воде и крути следующий кусок.',cook:'Ошибка начинает заказ сначала.',melody:'Называй инструменты вслух.',lift:'Вверх, вверх, вниз, вверх.',rhythm:'Жди, пока нота коснётся черты.',coop:'Арина на жёлтую плиту, Матя в дверь и на верхнюю жёлтую. Потом так же с голубыми.'};
let hintT=0;
function hint(){if(mode==='game'){mg.hint=true;return}if(mode!=='play'||!step())return;hintT=6;say(HINTS[S.ep-1][S.step])}
function press(k){audio();if(k==='hint')return hint();if(mode==='game'&&/grav|coop/.test(mg.type)&&/up|down|left|right/.test(k))return input(0,0,k);if(k==='esc'){if(mode==='play'||mode==='game')pause();else if(mode==='pause')mg?($('#ch49-ov').hidden=true,mode='game'):play()}else if(k==='e'){if(mode==='play')dlg?talk():act();else if(mode==='game'&&mg.type==='coop')input(0,0,'swap');else if(mode==='game'&&/react|toss|rhythm/.test(mg.type))input(0,0)}else if(k==='jump'){if(mode==='play'){if(dlg)talk();else if(!(P.jump>0))P.jump=.5}}else K[k]=true}
addEventListener('keydown',e=>{const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat)press(k)}else if(mode==='game'&&/^[1-9]$/.test(e.key))input(0,0,e.key)});
addEventListener('keyup',e=>K[MAP[e.code]]=false);addEventListener('blur',()=>K={});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>K[b.dataset.k]=false});
function pos(e){const r=cv.getBoundingClientRect(),s=Math.min(r.width/960,r.height/540);return[(e.clientX-r.left-(r.width-960*s)/2)/s,(e.clientY-r.top-(r.height-540*s)/2)/s]}
cv.onpointerdown=e=>{audio();if(mode==='play'&&dlg)talk();if(mode==='game'){const[x,y]=pos(e);mg.x=x;input(x,y)}};
cv.onpointermove=e=>{if(mode==='game'&&/catch|dodge/.test(mg.type))mg.x=Math.max(170,Math.min(790,pos(e)[0]))};
menu();requestAnimationFrame(frame);
