'use strict';
const $=s=>document.querySelector(s),cv=$('#cv'),g=cv.getContext('2d'),KEY='ch46_progress',TAU=Math.PI*2;
const fresh=()=>({unlocked:1,done:[],ep:1,step:0,got:[],tickets:0,tokens:0,gold:0,secrets:0,found:[],best:{},rides:{},vol:.5,mute:false});
let S=fresh();try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const COL=['#ff4d94','#ffd43b','#4cc9f0','#80ed99','#b388ff'];
const P={x:200,y:900,dir:1,walk:0,moving:false,cheer:0,use:0},cam={x:0,y:400,z:1};
let K={},mode='menu',mg=null,T=0,show=0,msg='',msgT=0;

const O=(id,x,y,name,icon,e)=>({id,x,y,name,icon,e});
const LIM=[[560,1100],[580,880],[580,880],[580,880],[580,880],[560,1100]];
const EP=[
{n:'Станция без названия',o:[O('plat',500,700,'Платформа','🔍'),O('tick',1700,1050,'Старый билет','🎫'),O('board',900,600,'Табло','📋'),O('sign',1300,900,'Указатели','🚏'),O('clock',300,1000,'Большие часы','🕰️'),O('door',1000,580,'Дверь вагона','🚪')],
s:[['plat','Исследуй платформу','Пусто… только дождь. Где-то должен быть билет.'],['tick','Найди старый билет','Билет без конечной станции.'],['board','Осмотри табло','«Последний поезд отправляется через 5 минут». На обороте: платформа — сколько сторон у треугольника, путь — первый, вагон — сколько колёс у автомобиля.'],['sign','Выставь указатели (код с табло)','Стрелки встали. Слышен гудок!','code'],['clock','Дождись поезда у часов','Вот он. Старинный, весь в огнях.'],['door','Зайди в вагон','Двери закрылись. Поехали!']]},
{n:'Пассажирский вагон',o:[O('c1',350,620,'Купе 1','🛏️'),O('n1',700,850,'Записка','📝'),O('n2',1150,620,'Записка','📝'),O('key',1500,850,'Багажная полка','🧳'),O('items',900,620,'Столик','☕'),O('lock',1800,720,'Закрытое купе','🚪')],
s:[['c1','Исследуй купе','Здесь кто-то ехал. И оставил записки.'],['n1 n2','Найди две записки','«Ключ на полке. Замок помнит: чашка одна, перчаток пара, пуговиц три».'],['key','Отыщи ключ','Маленький медный ключ.'],['items','Разложи предметы по порядку из записок','Замочная скважина открылась.','code'],['lock','Открой купе','За дверью проход в следующий вагон.']]},
{n:'Вагон времени',o:[O('look',300,720,'Большие часы','🕰️'),O('p1',650,620,'Шестерня','⚙️',0),O('p2',950,850,'Пружина','🌀',1),O('p3',1350,620,'Маятник','🔔',1),O('sw',1150,720,'Переключатели','🎛️',0),O('set',1550,720,'Циферблат','🕛'),O('out',1850,720,'Дверь из прошлого','🚪',1)],
s:[['look','Осмотри вагон','Рычаг ⏳ меняет время. Часть вещей есть только в прошлом, часть — только сейчас.'],['p1 p2 p3','Найди три детали (меняй время рычагом)','Все детали на месте.'],['sw','Включи переключатели (в настоящем)','Механизм тикает.','switch'],['set','Настрой часы','Стрелки сошлись.','toss'],['out','Выйди через дверь прошлого','Время отпустило вагон.']]},
{n:'За окном',o:[O('look',300,620,'Окно','🪟'),O('y1',600,620,'Символ луны','🌙'),O('y2',950,850,'Символ дерева','🌳'),O('y3',1300,620,'Символ острова','🏝️'),O('pic',1550,850,'Картины','🖼️'),O('mech',1800,720,'Механизм','🕹️')],
s:[['look','Выгляни в окно','Это уже не обычные места. Леса светятся!'],['y1 y2 y3','Найди три символа на окнах','Символы складываются в узор.'],['pic','Повтори порядок картин','Картины ожили.','seq'],['mech','Открой путь к машинам','Путь в машинное отделение открыт.','react']]},
{n:'Машинное отделение',o:[O('look',300,720,'Отсек','🔍'),O('g1',600,850,'Шестерня','⚙️'),O('g2',850,620,'Труба','🔧'),O('g3',1100,850,'Предохранитель','🔋'),O('pow',1350,620,'Щит питания','⚡'),O('mech',1500,850,'Клапаны','🛞'),O('ctl',1650,620,'Пульт','🎛️'),O('eng',1850,720,'Двигатель','🔥')],
s:[['look','Осмотри отделение','Двигатель молчит. Не хватает деталей.'],['g1 g2 g3','Найди три детали','Можно чинить.'],['pow','Восстанови питание','Свет есть!','switch'],['mech','Открой клапаны вовремя','Пар пошёл.','toss'],['ctl','Настрой управление','Панель отвечает.','seq'],['eng','Запусти двигатель','Поезд набирает скорость!','react']]},
{n:'Конечная станция',o:[O('look',400,700,'Станция','🔍'),O('sign',1600,900,'Последний указатель','🚏'),O('mech',800,1000,'Конечный механизм','🕹️'),O('last',1200,620,'Последняя загадка','🔒')],
s:[['look','Осмотри станцию','Этой станции нет ни на одной карте.'],['sign','Найди последний указатель','На нём: «сначала число эпизодов пути, потом номер главы».'],['mech','Запусти механизм','Горизонт вспыхнул.','switch'],['last','Разгадай последнюю загадку','Маршрут завершён. Спасибо за путешествие.','code']]}];
const CODES={1:'314',2:'123',6:'646'};
/* секреты: x,y,название,эпизод */
const HID=[[120,1090,'Старая фотография',1],[1950,590,'Редкий билет',2],[120,870,'Странный символ',3],[1100,870,'Открытка',4],[1950,870,'Медная деталь',5],[1900,1080,'Последняя фотография',6]];
const SEATS=[500,800,1100,1400];
let era=1,dlg=null,pending=false;
/* ---------- звук ---------- */
let ac,beat=0;
function tone(f,d=.15,type='sine',v=.2){if(!ac||S.mute||!S.vol)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(v*S.vol,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start();o.stop(t+d)}
const arp=(a,type)=>a.forEach((f,i)=>setTimeout(()=>tone(f,.25,type),i*90));
const SFX={coin:()=>arp([988,1319],'square'),win:()=>arp([523,659,784,1047],'triangle'),gate:()=>arp([110,98,87,131],'sawtooth'),ride:()=>arp([262,330,392,523,659],'sine'),light:()=>arp([660,880,1100],'sine'),bad:()=>tone(130,.3,'sawtooth')};
const MUS=[['sine',600,[57,0,64,62,0,60,59,0]],['triangle',420,[65,69,72,69,64,67,71,0]],['square',260,[60,66,72,66,61,67,73,67]],['sine',700,[67,71,74,78,76,74,71,0]],['square',190,[40,40,52,40,43,43,55,47]],['triangle',480,[60,64,67,72,71,67,64,0]]];
(function music(){const [type,ms,n]=MUS[S.ep-1],m=n[beat++%n.length];if(m&&mode!=='pause'&&!document.hidden)tone(440*2**((m-69)/12),ms/700,type,type==='square'?.04:.1);setTimeout(music,ms)})();
const audio=()=>{try{ac=ac||new AudioContext();ac.resume()}catch{}};

/* ---------- окна ---------- */
function ui(html,btns,m='ui'){mode=m;K={};$('#card').innerHTML=html;btns.forEach(([t,f,off])=>{const b=document.createElement('button');b.textContent=t;b.disabled=!!off;b.onclick=()=>{audio();f()};$('#card').append(b)});$('#ov').hidden=false}
const play=()=>{$('#ov').hidden=true;mode='play'};
const menu=()=>ui('<h2>Последний поезд в никуда</h2><p>Глава 46. Табло ожило. Поезд ждать не будет…</p>',[['Продолжить',()=>start(S.ep,false)],...EP.map((e,i)=>[`${i+1}. ${e.n}${S.done.includes(i+1)?' ✓':''}`,()=>start(i+1,true),i+1>S.unlocked]),...(S.done.length===6?[['Перейти к главе 47',next]]:[]),['Настройки звука',()=>sound(menu)],['В главное меню',()=>go('openMainMenu','../index.html')]],'menu');
function sound(back){ui(`<h3>Звук</h3><p>Громкость</p><input type="range" min="0" max="1" step=".1" value="${S.vol}">`,[[S.mute?'Включить звук':'Выключить звук',()=>{S.mute=!S.mute;save();sound(back)}],['Назад',back]],mode);$('#card input').oninput=e=>{S.vol=+e.target.value;save();tone(660)}}
const pause=()=>ui('<h2>Пауза</h2>',[['Продолжить',()=>mg?($('#ov').hidden=true,mode='game'):play()],['Перезапустить эпизод',()=>start(S.ep,true)],['Настройки звука',()=>sound(pause)],['Вернуться в меню главы',()=>{mg=null;menu()}]],'pause');
function go(fn,url){try{if(parent!==window&&typeof parent[fn]==='function')return fn==='loadChapter'?parent[fn](46):parent[fn]()}catch{}location.href=url}
function next(){if(next.busy)return;next.busy=true;try{if(parent!==window&&typeof parent.loadChapter==='function'){parent.loadChapter(47);return}}catch{}location.href='../chapter47/index.html'}

/* ---------- ход эпизода ---------- */
function start(n,reset){audio();mg=null;show=0;pending=false;era=1;P.sit=false;
 if(reset||S.done.includes(n)){if(S.snap&&S.snap.ep===n&&!S.done.includes(n))Object.assign(S,S.snap.d);S.step=0;S.got=[]}
 S.ep=n;if(!S.step&&!S.got.length)S.snap={ep:n,d:{secrets:S.secrets,found:[...S.found]}};save();P.x=200;P.y=750;play();say(EP[n-1].n+'. (E или клик — дальше)')}
const say=t=>{dlg={t,n:0}};
function talk(){if(dlg.n<dlg.t.length)dlg.n=dlg.t.length;else dlg=null}
const step=()=>EP[S.ep-1].s[S.step];
const active=()=>{const s=step();return s?EP[S.ep-1].o.filter(o=>s[0].split(' ').includes(o.id)&&!S.got.includes(o.id)&&(o.e===undefined||o.e===era)):[]};
const LEVER=O('lever',800,720,'Рычаг времени','⏳');
const near=()=>[...active(),...(S.ep===3&&S.step?[LEVER]:[])].find(o=>Math.hypot(o.x-P.x,o.y-P.y)<80);
function act(){const o=near();if(!o){if(S.ep>1&&S.ep<6&&SEATS.some(x=>Math.abs(x-P.x)<60&&P.y<660))P.sit=!P.sit;return}
 P.use=.4;tone(520);if(o.id==='lever'){era^=1;flash=1;SFX.ride();return say(era?'Настоящее.':'Прошлое.')}
 const m=step()[3];m?launch(m,()=>advance(o)):advance(o)}
function advance(o){const s=step(),ids=s[0].split(' ');S.got.push(o.id);SFX.coin();
 if(ids.every(i=>S.got.includes(i))){S.step++;S.got=[];P.cheer=1.2;say(s[2]);
  if(S.ep===1&&!step()){show=5;SFX.gate()}
  if(!step())finish()}else say('Найдено: '+S.got.length+' из '+ids.length);save()}
function finish(){if(!S.done.includes(S.ep))S.done.push(S.ep);S.unlocked=Math.max(S.unlocked,Math.min(6,S.ep+1));save();pending=true}
function results(){pending=false;const n=S.ep,res=`<p>Шагов пройдено: ${EP[n-1].s.length}<br>Секреты: ${S.found.length}/6</p>`;
 if(n<6)return ui(`<h2>Эпизод ${n} пройден</h2>${res}`,[['Дальше',()=>start(n+1,true)]]);
 try{parent!==window&&parent.onChapterCompleted?.(46,{chapter:46,secrets:S.secrets,found:S.found.length,best:S.best})}catch{}
 SFX.win();ui(`<h2>Глава 46 завершена!</h2>${res}`,[['Перейти к главе 47',next],['Меню главы',menu]])}

/* ---------- мини-игры ---------- */
function launch(type,done){mode='game';dlg=null;K={};mg={type,done,t:0,score:0,miss:0,x:480,i:0,items:[],seq:Array.from({length:5},()=>Math.random()*4|0),sw:[0,0,0,0],code:'',wait:1.5+Math.random()*2}}
const HELP={code:'Набери код из записки (клик или цифры)',seq:'Смотри, потом повтори: клик или клавиши 1–4',switch:'Зажги все лампы. Рубильник меняет и соседей (клик или 1–4)',shoot:'Кликай по мишеням: 8 попаданий за 25 секунд',react:'Жми E или кликни, когда станет зелёным. 3 раза',toss:'Жми E или кликни, когда стрелка в зелёной зоне. 3 раза',catch:' A/D или пальцем. Поймай 10 звёзд',dodge:'Двигайся A/D или пальцем. Продержись 20 секунд'};
function win(){const m=mg;S.best[m.type]=Math.max(S.best[m.type]||0,Math.round(m.score*100/(1+m.miss*.2)));save();mg=null;mode='play';SFX.win();m.done()}
function fail(){const{type,done}=mg;SFX.bad();launch(type,done);say('Не вышло, ещё разок!')}
const hit=()=>{mg.score++;SFX.coin()};
function input(x,y,key){const m=mg,i=key?+key-1:Math.floor((x-240)/120);
 if(m.type==='code'){const d=key||(y>260&&y<420?String(1+Math.floor((x-330)/100)+3*Math.floor((y-260)/55)):'');if(!/^[1-9]$/.test(d))return;m.code+=d;tone(300+d*60);if(m.code.length===3)m.code===CODES[S.ep]?win():fail()}
 else if(m.type==='seq'){if(m.t<5||i<0||i>3)return;tone(330+i*110,.3);if(i!==m.seq[m.i])return fail();m.score++;if(++m.i===5)win()}
 else if(m.type==='switch'){if(i<0||i>3)return;[i-1,i,i+1].forEach(j=>j>=0&&j<4&&(m.sw[j]^=1));SFX.light();if(m.sw.every(Boolean)){m.score=5;win()}}
 else if(m.type==='shoot'){const n=m.items.findIndex(q=>Math.hypot(q.x-x,q.y-y)<34);if(n>=0){m.items.splice(n,1);hit()}else m.miss++}
 else if(m.type==='react'){if(m.wait>0){m.miss++;SFX.bad();m.wait=1.5+Math.random()*2}else{hit();m.wait=1.5+Math.random()*2;if(m.score>=3)win()}}
 else if(m.type==='toss'){if(Math.abs(Math.sin(m.t*2.6))<.25){hit();if(m.score>=3)win()}else{m.miss++;SFX.bad()}}}
const txt=(s,x,y,z=20,c='#fff')=>{g.fillStyle=c;g.font=`bold ${z}px system-ui`;g.textAlign='center';g.fillText(s,x,y)};
const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function game(dt){const m=mg;m.t+=dt;rect(140,60,680,430,'#1b1248f2');txt(HELP[m.type],480,100,18);
 if(m.type==='code'){txt(m.code.padEnd(3,'•'),480,200,56,'#ffd43b');for(let i=0;i<9;i++){const x=335+i%3*100,y=262+(i/3|0)*55;rect(x,y,90,48,'#5a3fb0');txt(i+1,x+45,y+32,24)}}
 if(m.type==='seq'||m.type==='switch'){const lit=m.type==='seq'&&m.t<5&&m.t>.5&&(m.t-.5)%.9<.6?m.seq[(m.t-.5)/.9|0]:-1;for(let i=0;i<4;i++){const on=m.type==='seq'?lit===i:m.sw[i];circle(300+i*120,280,48,on?COL[i]:'#3b2f6e');txt(i+1,300+i*120,370)}if(m.type==='seq')txt(m.t<5?'Смотри…':`Твой ход: ${m.i}/5`,480,180)}
 if(m.type==='shoot'){if(m.items.length<3)m.items.push({x:200+Math.random()*560,y:170+Math.random()*260,v:(Math.random()-.5)*220});for(const q of m.items){q.x+=q.v*dt;if(q.x<180||q.x>780)q.v*=-1;[[30,'#fff'],[20,'#ff4d94'],[9,'#ffd43b']].forEach(([r,c])=>circle(q.x,q.y,r,c))}txt(`${m.score}/8 · ${Math.ceil(25-m.t)} с`,480,135);if(m.score>=8)win();else if(m.t>25)fail()}
 if(m.type==='react'){m.wait-=dt;circle(480,290,90,m.wait>0?'#e5484d':'#3ddc84');txt(`${m.score}/3`,480,440)}
 if(m.type==='toss'){rect(230,300,500,26,'#3b2f6e');rect(417,300,126,26,'#3ddc84');rect(477+Math.sin(m.t*2.6)*247,280,6,66,'#fff');txt(`${m.score}/3`,480,420)}
 if(m.type==='catch'||m.type==='dodge'){const c=m.type==='catch';m.x=Math.max(170,Math.min(790,m.x+((K.right?1:0)-(K.left?1:0))*430*dt));m.wait-=dt;if(m.wait<0){m.items.push({x:180+Math.random()*600,y:130});m.wait=c?.65:.38}
  for(const q of m.items){q.y+=(c?180:250)*dt;txt(c?'⭐':'☄️',q.x,q.y,30);if(q.y>415&&q.y<460&&Math.abs(q.x-m.x)<(c?45:30)){q.y=999;if(c)hit();else return fail()}}
  m.items=m.items.filter(q=>q.y<470);txt('🛸',m.x,450,44);txt(c?`${m.score}/10`:`${Math.ceil(20-m.t)} с`,480,135);if(c&&m.score>=10)win();else if(!c&&m.t>20){m.score=20;win()}}}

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

/* ---------- станции и вагоны ---------- */
let flash=0;
function scenery(k){rect(0,0,2000,1200,['#141a33','#141a33','#2a1745','#0c2b33','#1d1512','#2b2455'][S.ep-1]);
 const v=(S.ep===5?700:260),land=S.ep===4?(T/6|0)%5:-1;
 for(let i=0;i<14;i++){const x=2000-(T*v+i*160)%2200;
  if(land>=0)txt(['🌳','🏝️','🌾','🏙️','🪐'][land],x,360+Math.sin(T+i)*(land===4||land===1?60:8),land===0?130:80);
  else if(S.ep===3)txt('🕰️',x,200+i*83%260,44);else if(S.ep>1&&S.ep<6)txt('🌲',x,420,90)}
 if(S.ep<3){g.strokeStyle='#9bd1ff55';g.lineWidth=2;g.beginPath();for(let i=0;i<90;i++){const x=i*137%2000,y=(i*89+T*500)%1200;g.moveTo(x,y);g.lineTo(x-6,y+18)}g.stroke()}}
function train(x){rect(x,330,900,230,'#5b2333');rect(x,320,900,18,'#d9a441');for(let i=0;i<6;i++)rect(x+30+i*145,370,100,80,'#ffd98a');for(let i=0;i<8;i++)circle(x+60+i*112,570,24,'#111')}
function world(){scenery();
 if(S.ep===1||S.ep===6){const gone=S.done.includes(S.ep)&&!step();
  if(S.ep===6){const h=g.createLinearGradient(0,0,0,540);h.addColorStop(0,'#2b2455');h.addColorStop(1,'#ffd98a');g.fillStyle=h;g.fillRect(0,0,2000,540)}
  if(S.ep===6||S.step>3)train(550+(gone?Math.max(0,5-show)*(S.ep===1?220:-220):0));
  rect(0,540,2000,660,'#4a4660');rect(0,540,2000,14,'#ffd166');[200,700,1300,1800].forEach(x=>{rect(x,640,8,120,'#22203a');circle(x+4,635,34,'#ffd16633');circle(x+4,635,11,gone?'#80ed99':'#ffd166')});
  [500,1500].forEach(x=>{rect(x,960,140,16,'#8a5a34');rect(x,930,140,12,'#8a5a34')})}
 else{rect(60,400,1920,520,era||S.ep!==3?'#6b3f2e':'#5a5a6e');rect(60,540,1920,380,era||S.ep!==3?'#8a5a3c':'#77778c');
  for(let i=0;i<9;i++){const x=110+i*210;g.save();g.beginPath();g.rect(x,420,150,100);g.clip();rect(x,420,150,100,S.ep===4?COL[(T/6|0)%5]+'55':'#1b2a55');for(let j=0;j<3;j++)txt(S.ep===4?'✨':'🌲',x+150-(T*220+j*70)%200,505,34);g.restore();g.strokeStyle='#d9a441';g.lineWidth=5;g.strokeRect(x,420,150,100);circle(x+180,430,10,'#ffd98a')}
  if(S.ep===5)[300,900,1500].forEach((x,i)=>{g.save();g.translate(x,750);g.rotate(S.step>2?T*(i%2?2:-2):0);txt('⚙️',0,30,90);g.restore()});
  else SEATS.forEach(x=>{rect(x-45,590,90,45,'#8c2f45');rect(x-45,560,90,30,'#a83a55')})}
 if(S.ep===3&&S.step){txt('⏳',LEVER.x,LEVER.y,44);txt(era?'Настоящее':'Прошлое',LEVER.x,LEVER.y+24,14)}
 HID.forEach(([x,y,n,e],i)=>e===S.ep&&!S.found.includes(i)&&txt('✨',x,y,22));
 const a=active();for(const o of EP[S.ep-1].o){const on=a.includes(o);if(o.e!==undefined&&o.e!==era||S.got.includes(o.id))continue;if(on)circle(o.x,o.y-12,34+Math.sin(T*5)*4,'#ffd43b55');txt(o.icon,o.x,o.y,34);if(on)txt(o.name,o.x,o.y+22,14)}}
function update(dt){let dx=(K.right?1:0)-(K.left?1:0),dy=(K.down?1:0)-(K.up?1:0);P.moving=!!(dx||dy);
 if(P.moving){P.sit=false;const run=K.run?1.7:1,v=210*run*dt/Math.hypot(dx,dy);P.x=Math.max(40,Math.min(1960,P.x+dx*v));const [a,b]=LIM[S.ep-1];P.y=Math.max(a,Math.min(b,P.y+dy*v));if(dx)P.dir=dx;const o=P.walk;P.walk+=dt*9*run;if((o/Math.PI|0)!==(P.walk/Math.PI|0))tone(90,.05,'triangle',.15)}
 HID.forEach(([x,y,n,e],i)=>{if(e===S.ep&&!S.found.includes(i)&&Math.hypot(x-P.x,y-P.y)<40){S.found.push(i);S.secrets++;SFX.coin();say('Секрет: '+n+'!');save()}})}
let last=0;
function frame(t){requestAnimationFrame(frame);if(t-last<32)return;const dt=Math.min((t-last)/1000,.05);last=t;if(mode==='pause')return;T+=dt;P.cheer-=dt;P.use-=dt;msgT-=dt;if(mode==='play'&&!dlg)update(dt);else P.moving=false;
 if(show>0)show-=dt;const high=show>0,z=high?.5:1,f=Math.min(1,dt*4);cam.z+=(z-cam.z)*f;const vw=960/cam.z,vh=540/cam.z;
 cam.x+=(Math.max(0,Math.min(2000-vw,(high?1000:P.x)-vw/2))-cam.x)*f;cam.y+=(Math.max(0,Math.min(1200-vh,(high?600:P.y)-vh/2))-cam.y)*f;
 g.save();g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);world();matya(P.x,P.y+(P.sit?-60:0));flash-=dt;
 g.restore();if(flash>0)rect(0,0,960,540,`rgba(180,140,255,${flash*.7})`);
 const n=near();if(mode==='play'&&n)txt(`[E] ${n.name}`,480,470,22,'#ffd43b');if(dlg&&mode==='play'){dlg.n+=dt*40;rect(40,400,880,120,'#000d');g.fillStyle='#fff';g.font='bold 18px system-ui';g.textAlign='left';let line='',y=438;for(const w of dlg.t.slice(0,dlg.n|0).split(' ')){if(g.measureText(line+w).width>820){g.fillText(line,70,y);line='';y+=26}line+=w+' '}g.fillText(line,70,y)}
 if(pending&&!dlg&&show<=0&&mode==='play')results();
 if(mg&&mode==='game')game(dt);
 $('#hud').innerHTML=mode==='menu'?'':`Эпизод ${S.ep}: ${EP[S.ep-1].n}<br>Шаг ${Math.min(S.step+1,EP[S.ep-1].s.length)}/${EP[S.ep-1].s.length} · ✨ секреты ${S.found.length}/6<br>Задача: ${step()?.[1]||'Эпизод пройден. Esc — меню'}<br><small>WASD · Shift · E · Esc</small>`}

/* ---------- управление ---------- */
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run',KeyE:'e',Escape:'esc'};
function press(k){audio();if(k==='esc'){if(mode==='play'||mode==='game')pause();else if(mode==='pause')mg?($('#ov').hidden=true,mode='game'):play()}else if(k==='e'){if(mode==='play')dlg?talk():act();else if(mode==='game'&&/react|toss/.test(mg.type))input(0,0)}else K[k]=true}
addEventListener('keydown',e=>{const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat)press(k)}else if(mode==='game'&&/^[1-9]$/.test(e.key))input(0,0,e.key)});
addEventListener('keyup',e=>K[MAP[e.code]]=false);addEventListener('blur',()=>K={});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>K[b.dataset.k]=false});
function pos(e){const r=cv.getBoundingClientRect(),s=Math.min(r.width/960,r.height/540);return[(e.clientX-r.left-(r.width-960*s)/2)/s,(e.clientY-r.top-(r.height-540*s)/2)/s]}
cv.onpointerdown=e=>{audio();if(mode==='play'&&dlg)talk();if(mode==='game'){const[x,y]=pos(e);mg.x=x;input(x,y)}};
cv.onpointermove=e=>{if(mode==='game'&&/catch|dodge/.test(mg.type))mg.x=Math.max(170,Math.min(790,pos(e)[0]))};
menu();requestAnimationFrame(frame);
