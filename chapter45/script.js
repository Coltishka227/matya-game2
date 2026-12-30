'use strict';
const $=s=>document.querySelector(s),cv=$('#cv'),g=cv.getContext('2d'),KEY='ch45_progress',TAU=Math.PI*2;
const fresh=()=>({unlocked:1,done:[],ep:1,step:0,got:[],tickets:0,tokens:0,gold:0,secrets:0,found:[],best:{},rides:{},vol:.5,mute:false});
let S=fresh();try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const COL=['#ff4d94','#ffd43b','#4cc9f0','#80ed99','#b388ff'];
const P={x:200,y:900,dir:1,walk:0,moving:false,cheer:0,use:0},cam={x:0,y:400,z:1};
let K={},mode='menu',mg=null,T=0,show=0,msg='',msgT=0;

/* Шаг: [объекты (в любом порядке), задача, реплика, мини-игра] */
const O=(id,x,y,name,icon)=>({id,x,y,name,icon});
const EP=[
{n:'Входной билет',o:[O('gate',520,760,'Ворота','⛩️'),O('booth',300,840,'Касса','🏠'),O('tic',130,1080,'Что-то в кустах','🌿'),O('lock',600,820,'Замок','🔒')],
s:[['gate','Осмотри вход (подойди и нажми E)','Заперто… но внутри играет музыка. WASD — идти, Shift — бежать.'],['booth','Найди старую кассу','Записка: «Код замка: сколько в парке колёс обозрения, сколько граней у кубика, сколько желаний у золотой рыбки». А билет унесло ветром.'],['tic','Найди потерянный билет','Билет найден!'],['lock','Открой замок','Ворота открылись!','code']]},
{n:'Карусель воспоминаний',o:[O('car',900,640,'Карусель','🔍'),O('gear',700,1050,'Шестерня','⚙️'),O('belt',1250,900,'Ремень','➰'),O('lamp',1100,420,'Лампа','💡'),O('mech',900,780,'Механизм','🕹️')],
s:[['car','Осмотри карусель','Лампочки мигают, но круг стоит. Не хватает трёх деталей.'],['gear belt lamp','Найди шестерню, ремень и лампу','Все детали у тебя.'],['mech','Установи детали в механизм','Механизм щёлкнул. Теперь огни.'],['car','Повтори порядок огней','Карусель закружилась!','seq']]},
{n:'Комната аттракционов',o:[O('shoot',1300,620,'Тир','🎯'),O('react',1450,800,'Реакция','🚦'),O('toss',1600,620,'Кольца','⭕'),O('zone',1750,800,'Дальняя зона','🎪'),O('prize',1850,900,'Секретный приз','🎁')],
s:[['shoot','Попади в мишени','Жетон получен!','shoot'],['react','Проверь реакцию','Жетон получен!','react'],['toss','Набрось кольца на цель','Жетон получен!','toss'],['zone','Открой дальнюю зону','Три жетона открыли проход.'],['prize','Забери секретный приз','Внутри стеклянный шар с крошечным парком.']]},
{n:'Колесо огней',o:[O('box',1500,380,'Щиток','🧰'),O('pow',1350,480,'Рубильники','⚡'),O('sig',1650,480,'Пульт сигналов','🎛️'),O('wheel',1500,560,'Колесо','🎡')],
s:[['box','Найди распределительный щиток','Питание отключено. Нужны рубильники.'],['pow','Включи все четыре рубильника','Ток пошёл!','switch'],['sig','Повтори световые сигналы','Сигналы приняты.','seq'],['wheel','Запусти колесо','Отсюда весь парк как на ладони!']]},
{n:'Последний автомат',o:[O('hall',500,330,'Павильон','🕹️'),O('c1',250,500,'Жетон','🪙'),O('c2',800,250,'Жетон','🪙'),O('c3',700,520,'Жетон','🪙'),O('a1',400,430,'Звездолов','👾'),O('a2',620,430,'Метеоры','☄️')],
s:[['hall','Исследуй павильон','Автоматам нужны жетоны.'],['c1 c2 c3','Собери три жетона','Можно играть!'],['a1','Поймай звёзды','Первый автомат пройден.','catch'],['a2','Увернись от метеоров','Выпал ЗОЛОТОЙ жетон!','dodge']]},
{n:'Парк оживает',o:[O('core',1100,760,'Центр управления','🏛️'),O('main',1020,860,'Главный рычаг','🕹️'),O('rides',1200,860,'Аттракционы','🎢'),O('light',1100,960,'Освещение','💡')],
s:[['core','Вставь золотой жетон','Жетон встал на место.'],['main','Активируй главный механизм (останови стрелку в зелёной зоне 3 раза)','Механизм ожил!','toss'],['rides','Запусти аттракционы','Аттракционы поехали!','seq'],['light','Восстанови освещение','Парк сияет!','switch']]}];
/* скрытые билеты и коллекционные значки: по одному на эпизод */
const HID=[[880,1120,'t'],[1900,300,'s'],[80,200,'t'],[1900,1120,'s'],[1150,150,'t'],[350,1150,'s']];

/* ---------- звук ---------- */
let ac,beat=0;
function tone(f,d=.15,type='sine',v=.2){if(!ac||S.mute||!S.vol)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(v*S.vol,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start();o.stop(t+d)}
const arp=(a,type)=>a.forEach((f,i)=>setTimeout(()=>tone(f,.25,type),i*90));
const SFX={coin:()=>arp([988,1319],'square'),win:()=>arp([523,659,784,1047],'triangle'),gate:()=>arp([110,98,87,131],'sawtooth'),ride:()=>arp([262,330,392,523,659],'sine'),light:()=>arp([660,880,1100],'sine'),bad:()=>tone(130,.3,'sawtooth')};
const MUS=[['sine',520,[57,0,60,64,0,62,60,0]],['triangle',300,[72,76,79,76,74,77,81,77]],['square',220,[60,60,67,63,65,65,70,67]],['sine',600,[53,60,65,69,67,64,60,0]],['sawtooth',200,[45,57,45,60,43,55,43,58]],['triangle',260,[72,76,79,84,83,79,81,86]]];
(function music(){const [type,ms,n]=MUS[S.ep-1],m=n[beat++%n.length];if(m&&mode!=='pause'&&!document.hidden)tone(440*2**((m-69)/12),ms/700,type,type==='sine'||type==='triangle'?.1:.04);setTimeout(music,show?220:ms)})();
const audio=()=>{try{ac=ac||new AudioContext();ac.resume()}catch{}};

/* ---------- окна ---------- */
function ui(html,btns,m='ui'){mode=m;K={};$('#card').innerHTML=html;btns.forEach(([t,f,off])=>{const b=document.createElement('button');b.textContent=t;b.disabled=!!off;b.onclick=()=>{audio();f()};$('#card').append(b)});$('#ov').hidden=false}
const play=()=>{$('#ov').hidden=true;mode='play'};
const menu=()=>ui('<h2>Парк, который работает ночью</h2><p>Глава 45. Ворота заперты, а колесо всё равно крутится…</p>',[['Продолжить',()=>start(S.ep,false)],...EP.map((e,i)=>[`${i+1}. ${e.n}${S.done.includes(i+1)?' ✓':''}`,()=>start(i+1,true),i+1>S.unlocked]),...(S.done.length===6?[['Перейти к главе 46',next]]:[]),['Настройки звука',()=>sound(menu)],['В главное меню',()=>go('openMainMenu','../index.html')]],'menu');
function sound(back){ui(`<h3>Звук</h3><p>Громкость</p><input type="range" min="0" max="1" step=".1" value="${S.vol}">`,[[S.mute?'Включить звук':'Выключить звук',()=>{S.mute=!S.mute;save();sound(back)}],['Назад',back]],mode);$('#card input').oninput=e=>{S.vol=+e.target.value;save();tone(660)}}
const pause=()=>ui('<h2>Пауза</h2>',[['Продолжить',()=>mg?($('#ov').hidden=true,mode='game'):play()],['Перезапустить эпизод',()=>start(S.ep,true)],['Настройки звука',()=>sound(pause)],['Вернуться в меню главы',()=>{mg=null;menu()}]],'pause');
function go(fn,url){try{if(parent!==window&&typeof parent[fn]==='function')return fn==='loadChapter'?parent[fn](46):parent[fn]()}catch{}location.href=url}
function next(){if(next.busy)return;next.busy=true;try{if(parent!==window&&typeof parent.loadChapter==='function'){parent.loadChapter(46);return}}catch{}location.href='../chapter46/index.html'}

/* ---------- ход эпизода ---------- */
function start(n,reset){audio();mg=null;show=0;if(reset||S.done.includes(S.ep)&&S.ep===n){if(S.snap&&S.snap.ep===n&&!S.done.includes(n))Object.assign(S,S.snap.d);S.ep=n;S.step=0;S.got=[]}
 S.ep=n;if(!S.step&&!S.got.length)S.snap={ep:n,d:{tickets:S.tickets,tokens:S.tokens,secrets:S.secrets,found:[...S.found],gold:S.gold,rides:{...S.rides}}};save();const o=EP[n-1].o[0];P.x=o.x-150;P.y=Math.min(o.y+180,1150);play();say(n===1?'WASD/стрелки — идти, Shift — быстрее, E — действие, Esc — пауза':EP[n-1].n)}
const say=t=>{msg=t;msgT=5};
const step=()=>EP[S.ep-1].s[S.step];
const active=()=>{const s=step();return s?EP[S.ep-1].o.filter(o=>s[0].split(' ').includes(o.id)&&!S.got.includes(o.id)):[]};
const near=()=>[...active(),...EP[4].o.filter(o=>S.ep===5&&S.step>3&&o.id[0]==='a')].find(o=>Math.hypot(o.x-P.x,o.y-P.y)<80);
function act(){const o=near();if(!o)return;P.use=.4;tone(520);if(!step())return launch(o.id==='a1'?'catch':'dodge',()=>say('Отличная игра!'));const m=step()[3];m?launch(m,()=>advance(o)):advance(o)}
function advance(o){const s=step(),ids=s[0].split(' '),id=o.id;S.got.push(id);
 if(!S.done.includes(S.ep)){
 if(id==='tic'){S.tickets++;SFX.coin()}if(/^c\d|shoot|react|toss/.test(id)){S.tokens++;SFX.coin()}
 if(id==='lock')SFX.gate();if(id==='zone')S.tokens-=Math.min(3,S.tokens);if(id==='prize')S.secrets++;if(id==='a2')S.gold=1;if(id==='core')S.gold=0}
 if(ids.every(i=>S.got.includes(i))){say(s[2]);P.cheer=1.2;S.step++;S.got=[];
  if(S.ep===2&&S.step===4){S.rides.car=1;SFX.ride()}if(S.ep===4&&S.step===4){S.rides.wheel=1;show=5;SFX.ride()}if(S.ep===6&&S.step===4){S.rides.all=1;show=9;SFX.win()}
  if(!step())finish()}else say('Найдено: '+S.got.length+' из '+ids.length);save()}
function finish(){const n=S.ep;if(!S.done.includes(n))S.done.push(n);S.unlocked=Math.max(S.unlocked,Math.min(6,n+1));save();SFX.win();
 setTimeout(()=>{const res=`<p>Билеты: ${S.tickets} · Жетоны: ${S.tokens}<br>Секреты: ${S.secrets} · Значки и тайники: ${S.found.length}/6</p>`;
 if(n<6)return ui(`<h2>Эпизод ${n} пройден</h2>${res}`,[['Дальше',()=>start(n+1,true)],['Остаться в парке',play]]);
 const payload={chapter:45,tickets:S.tickets,tokens:S.tokens,secrets:S.secrets,found:S.found.length,best:S.best};try{parent!==window&&parent.onChapterCompleted?.(45,payload)}catch{}
 ui(`<h2>Глава 45 завершена!</h2>${res}`,[['Перейти к главе 46',next],['Меню главы',menu]])},show?show*1000:900)}

/* ---------- мини-игры ---------- */
function launch(type,done){mode='game';K={};mg={type,done,t:0,score:0,miss:0,x:480,i:0,items:[],seq:Array.from({length:5},()=>Math.random()*4|0),sw:[0,0,0,0],code:'',wait:1.5+Math.random()*2}}
const HELP={code:'Набери код из записки (клик или цифры)',seq:'Смотри, потом повтори: клик или клавиши 1–4',switch:'Зажги все лампы. Рубильник меняет и соседей (клик или 1–4)',shoot:'Кликай по мишеням: 8 попаданий за 25 секунд',react:'Жми E или кликни, когда станет зелёным. 3 раза',toss:'Жми E или кликни, когда стрелка в зелёной зоне. 3 раза',catch:'Двигайся A/D или пальцем. Поймай 10 звёзд',dodge:'Двигайся A/D или пальцем. Продержись 20 секунд'};
function win(){const m=mg;S.best[m.type]=Math.max(S.best[m.type]||0,Math.round(m.score*100/(1+m.miss*.2)));save();mg=null;mode='play';SFX.win();m.done()}
function fail(){const{type,done}=mg;SFX.bad();launch(type,done);say('Не вышло, ещё разок!')}
const hit=()=>{mg.score++;SFX.coin()};
function input(x,y,key){const m=mg,i=key?+key-1:Math.floor((x-240)/120);
 if(m.type==='code'){const d=key||(y>260&&y<420?String(1+Math.floor((x-330)/100)+3*Math.floor((y-260)/55)):'');if(!/^[1-9]$/.test(d))return;m.code+=d;tone(300+d*60);if(m.code.length===3)m.code==='163'?win():fail()}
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

/* ---------- парк ---------- */
function world(){const all=S.rides.all;
 rect(0,0,2000,1200,'#1a1448');for(let i=0;i<70;i++)circle(i*277%2000,i*97%260,1.5,'#fff9');
 g.strokeStyle='#6d55b855';g.lineWidth=90;g.lineJoin='round';g.beginPath();g.moveTo(100,950);[[520,850],[900,780],[1450,720],[1500,520],[900,780],[500,400]].forEach(p=>g.lineTo(...p));g.stroke();
 /* колесо обозрения */
 const a=S.rides.wheel||all?T*.25:0;g.strokeStyle='#b388ff';g.lineWidth=6;g.beginPath();g.arc(1500,300,210,0,TAU);for(let i=0;i<10;i++){g.moveTo(1500,300);g.lineTo(1500+Math.cos(a+i*TAU/10)*210,300+Math.sin(a+i*TAU/10)*210)}g.moveTo(1400,560);g.lineTo(1500,300);g.lineTo(1600,560);g.stroke();
 for(let i=0;i<10;i++)circle(1500+Math.cos(a+i*TAU/10)*210,300+Math.sin(a+i*TAU/10)*210,20,S.rides.wheel||all?COL[i%5]:'#4a3d80');
 /* карусель: 6 лошадок */
 const c=S.rides.car||all?T*.9:0;rect(895,480,10,140,'#ffd166');g.fillStyle='#ff4d94';g.beginPath();g.moveTo(760,520);g.lineTo(900,420);g.lineTo(1040,520);g.fill();g.fillStyle='#ffd16655';g.beginPath();g.ellipse(900,620,140,45,0,0,TAU);g.fill();
 for(let i=0;i<6;i++){const q=c+i*TAU/6;txt('🐎',900+Math.cos(q)*110,605+Math.sin(q)*30+(c?Math.sin(T*3+i)*8:0),36)}
 /* три павильона */
 [[400,250,'ИГРОВОЙ ЗАЛ'],[1450,650,'ПРИЗЫ'],[1050,950,'СЛАДОСТИ']].forEach(([x,y,n],i)=>{rect(x-100,y-70,200,100,'#3a2a78');for(let j=0;j<8;j++)rect(x-108+j*27,y-92,27,28,j%2?'#fff':COL[i]);txt(n,x,y-25,20,all||Math.sin(T*3+i)>-.6?COL[i+1]:'#665c99')});
 if(all)['🎢','🚂','🛝'].forEach((e,i)=>txt(e,(T*120+i*600)%2000,1060+Math.sin(T*4+i)*20,60));
 if(S.ep===1&&S.step<4){for(let x=40;x<2000;x+=40)if(x<440||x>600)rect(x,770,6,60,'#8d7cd6')}
 /* гирлянды и фонари */
 for(let i=0;i<50;i++){const lit=S.ep>5||all||i%3===0;circle(i*41,790+Math.sin(i*.8)*14-60,5,lit&&Math.sin(T*4+i)>-.4?COL[i%5]:'#3d3470')}
 [150,700,1250,1800].forEach(x=>{rect(x,930,6,90,'#8d7cd6');circle(x+3,925,28,'#ffd16633');circle(x+3,925,9,'#ffd166')});
 HID.forEach(([x,y,k],i)=>S.found.includes(i)||txt(k==='t'?'🎟️':'🏅',x,y,22));
 const act2=active();for(const o of EP[S.ep-1].o){const on=act2.includes(o);if(on)circle(o.x,o.y-12,34+Math.sin(T*5)*4,'#ffd43b55');if(!S.got.includes(o.id)&&!/^c\d/.test(o.id)||on){txt(o.icon,o.x,o.y,34);if(on||Math.hypot(o.x-P.x,o.y-P.y)<150)txt(o.name,o.x,o.y+22,14)}}}
function update(dt){let dx=(K.right?1:0)-(K.left?1:0),dy=(K.down?1:0)-(K.up?1:0);P.moving=!!(dx||dy);
 if(P.moving){const run=K.run?1.7:1,v=210*run*dt/Math.hypot(dx,dy);P.x=Math.max(40,Math.min(1960,P.x+dx*v));let y=Math.max(120,Math.min(1170,P.y+dy*v));if(S.ep===1&&S.step<4)y=Math.max(y,800);P.y=y;if(dx)P.dir=dx;const o=P.walk;P.walk+=dt*9*run;if((o/Math.PI|0)!==(P.walk/Math.PI|0))tone(90,.05,'triangle',.15)}
 HID.forEach(([x,y,k],i)=>{if(!S.found.includes(i)&&Math.hypot(x-P.x,y-P.y)<40){S.found.push(i);k==='t'?S.tickets++:S.secrets++;SFX.coin();say(k==='t'?'Скрытый билет!':'Коллекционный значок!');save()}})}
let last=0;
function frame(t){requestAnimationFrame(frame);if(t-last<32)return;const dt=Math.min((t-last)/1000,.05);last=t;if(mode==='pause')return;T+=dt;P.cheer-=dt;P.use-=dt;msgT-=dt;if(mode==='play')update(dt);else P.moving=false;
 if(show>0)show-=dt;const high=show>0,z=high?.5:1,f=Math.min(1,dt*4);cam.z+=(z-cam.z)*f;const vw=960/cam.z,vh=540/cam.z;
 cam.x+=(Math.max(0,Math.min(2000-vw,(high?1000:P.x)-vw/2))-cam.x)*f;cam.y+=(Math.max(0,Math.min(1200-vh,(high?600:P.y)-vh/2))-cam.y)*f;
 g.save();g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);world();matya(P.x,P.y);
 if(high&&S.ep===6)for(let i=0;i<7;i++){const k=(T*.8+i*.37)%1;for(let j=0;j<12;j++)circle(250+i*260+Math.cos(j*TAU/12)*k*120,180+i%3*90+Math.sin(j*TAU/12)*k*120,5*(1-k),COL[i%5])}g.restore();
 const n=near();if(mode==='play'&&n)txt(`[E] ${n.name}`,480,470,22,'#ffd43b');if(msgT>0){rect(60,488,840,40,'#000a');g.font='bold 16px system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText(msg,480,514,820)}
 if(mg&&mode==='game')game(dt);
 $('#hud').innerHTML=mode==='menu'?'':`Эпизод ${S.ep}: ${EP[S.ep-1].n}<br>🎟️ ${S.tickets} 🪙 ${S.tokens}${S.gold?' 🥇':''} ✨ ${S.secrets}<br>Задача: ${step()?.[1]||'Эпизод пройден. Esc — меню'}<br><small>WASD · Shift · E · Esc</small>`}

/* ---------- управление ---------- */
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run',KeyE:'e',Escape:'esc'};
function press(k){audio();if(k==='esc'){if(mode==='play'||mode==='game')pause();else if(mode==='pause')mg?($('#ov').hidden=true,mode='game'):play()}else if(k==='e'){if(mode==='play')act();else if(mode==='game'&&/react|toss/.test(mg.type))input(0,0)}else K[k]=true}
addEventListener('keydown',e=>{const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat)press(k)}else if(mode==='game'&&/^[1-9]$/.test(e.key))input(0,0,e.key)});
addEventListener('keyup',e=>K[MAP[e.code]]=false);addEventListener('blur',()=>K={});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>K[b.dataset.k]=false});
function pos(e){const r=cv.getBoundingClientRect(),s=Math.min(r.width/960,r.height/540);return[(e.clientX-r.left-(r.width-960*s)/2)/s,(e.clientY-r.top-(r.height-540*s)/2)/s]}
cv.onpointerdown=e=>{audio();if(mode==='game'){const[x,y]=pos(e);mg.x=x;input(x,y)}};
cv.onpointermove=e=>{if(mode==='game'&&/catch|dodge/.test(mg.type))mg.x=Math.max(170,Math.min(790,pos(e)[0]))};
menu();requestAnimationFrame(frame);
