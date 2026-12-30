'use strict';
const $=s=>document.querySelector(s),cv=$('#ch48-cv'),g=cv.getContext('2d'),KEY='ch48_progress',TAU=Math.PI*2;
const fresh=()=>({unlocked:1,done:[],ep:1,step:0,got:[],tickets:0,tokens:0,gold:0,secrets:0,found:[],best:{},rides:{},vol:.5,mute:false});
let S=fresh();try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const COL=['#ff4d94','#ffd43b','#4cc9f0','#80ed99','#b388ff'];
const P={x:200,y:900,dir:1,walk:0,moving:false,cheer:0,use:0},cam={x:0,y:400,z:1};
let K={},mode='menu',mg=null,T=0,show=0,msg='',msgT=0;

const O=(id,x,y,name,icon,duo)=>({id,x,y,name,icon,duo});
const LIM=Array(6).fill([580,1100]);
const EP=[
{n:'Неизвестная частота',o:[O('radio',300,750,'Радиоприёмник','📻'),O('dial',600,900,'Регулятор','🎚️'),O('map',1000,700,'Координаты','🗺️'),O('tower',1700,800,'Станция на горе','📡'),O('meet',1700,900,'Арина','👋')],
s:[['radio','Осмотри приёмник',['Матя: Старый, а лампочка горит…','Приёмник: …если ты слышишь это сообщение, станция всё ещё работает…']],['dial','Настрой частоту','Приёмник: Координаты: гора, квадрат 4, высота 2, мачта 7.','tuner'],['map','Расшифруй координаты (квадрат, высота, мачта)','Матя: Это вершина горы. Иду!','code'],['tower','Доберись до станции','Матя: Кто-то уже стоит у входа?'],['meet','Познакомься',['Арина: Ты тоже поймала этот сигнал?','Матя: Да! Пойдём выясним вместе?','Арина: Вместе. Одной тут как-то жутковато.']]]},
{n:'Станция на вершине',o:[O('yard',400,900,'Двор','🔍'),O('key',1800,1050,'Ключ','🔑'),O('door',1000,620,'Главный вход','🚪'),O('pow',500,650,'Электрощит','⚡',[800,650]),O('gen',1600,700,'Генератор','🔋',[1400,700])],
s:[['yard','Осмотри территорию',['Арина: Смотри, антенна ещё крутится!','Матя: Значит, где-то есть ток. Ищем вход.']],['key','Найди ключ','Арина: Ключ! Лежал прямо в траве.'],['door','Открой вход','Матя: Темно. Нужно питание.'],['pow','Восстанови питание вдвоём','Арина: Держу рычаг… Есть свет!','switch'],['gen','Запустите генератор','Матя: Загудел! Аппаратура просыпается.','rhythm']]},
{n:'Голоса из эфира',o:[O('r1',400,700,'Приёмник «Север»','📻'),O('r2',1000,650,'Приёмник «Юг»','📻'),O('r3',1600,700,'Приёмник «Даль»','📻'),O('tape',700,1000,'Ленты','📼'),O('lock',1850,900,'Замок архива','🔒')],
s:[['r1 r2 r3','Поймай три сигнала',['Приёмник: …сначала пришла волна, потом голос, последним ответ…','Арина: Это порядок!']],['tape','Разбери ленты по парам','Приёмник: Волна — 5, голос — 3, ответ — 8.','pairs'],['lock','Открой замок: волна, голос, ответ','Арина: Открылось! А за дверью что-то светится.','code']]},
{n:'Передача из другого мира',o:[O('f1',550,700,'Осколок сигнала','🔷'),O('plate',820,800,'Плита опоры','🔘',[820,880]),O('f2',1300,950,'Осколок сигнала','🔷'),O('f3',1780,700,'Осколок сигнала','🔷'),O('exit',1850,900,'Выход','🌀')],
s:[['f1','Найди первый осколок',['Матя: Мы… внутри радиоволны?','Арина: Похоже. Не отходи далеко!']],['plate','Встань у плиты: Арина удержит мост','Арина: Я держу мост, он появился!'],['f2 f3','Собери осколки за мостом','Матя: Сигнал почти целый.'],['exit','Соедини путь домой','Арина: Мы вернулись!','maze']]},
{n:'Последний оператор',o:[O('panel',300,800,'Сломанная панель','🧩'),O('log',900,650,'Журнал оператора','📔'),O('duo',600,950,'Два пульта','🎛️',[1400,950]),O('tx',1600,700,'Передатчик','📡')],
s:[['panel','Собери панель доступа',['Журнал: Я собирал сообщения из разных миров.','Арина: Он ждал, что кто-нибудь ответит…'],'rot'],['log','Восстанови историю',['Матя: Первым был сигнал, потом запись, потом тишина.'],'order'],['duo','Запустите два пульта вместе','Арина: Мой пульт зелёный!','seq'],['tx','Запусти передатчик','Матя: Осталось отправить ответ.','toss']]},
{n:'На связи',o:[O('ant',500,700,'Антенна','📡',[1500,700]),O('last',1000,850,'Последняя частота','🎚️'),O('send',1000,1000,'Кнопка передачи','🔴',[1100,1000])],
s:[['ant','Разверните антенну вдвоём','Арина: Антенна смотрит в небо!','switch'],['last','Настрой последнюю частоту','Матя: Чистый сигнал.','tuner'],['send','Нажмите кнопку вместе',['Приёмник: Соединение установлено. Спасибо, что ответили.','Приёмник: Вы больше не одни в эфире.','Арина: Здорово, что мы встретились.','Матя: И что ответили вместе.']]]}];
const CODES={1:'427',3:'538'};
const MAZE=['S.#....','..#.##.','.##....','....#.#','.#..#.G'];
const HID=[[1900,1090,'Открытка с горы',1],[120,620,'Значок оператора',2],[100,1090,'Секретная запись',3],[120,950,'Эхо-кристалл',4],[1900,620,'Старое фото смены',5],[100,620,'Последняя заметка',6]];
const SEATS=[];
let era=0,grav=0,dlg=null,pending=false,flash=0,chat=0;
const ZONES=[[40,600,580,1000],[600,700,760,860],[700,940,620,1100],[940,1140,760,860,2],[1140,1960,580,1100]];
function ok(x,y){return S.ep!==4||ZONES.some(([a,b,c,d,q])=>x>=a&&x<=b&&y>=c&&y<=d&&(!q||S.step>=q))}
const doors=()=>[];
/* ---------- Арина ---------- */
const A={x:0,y:0,dir:1,goal:null,trail:[],walk:0};
const together=()=>S.ep>1||S.step>4;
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
function ui(html,btns,m='ui'){mode=m;K={};$('#ch48-card').innerHTML=html;btns.forEach(([t,f,off])=>{const b=document.createElement('button');b.textContent=t;b.disabled=!!off;b.onclick=()=>{audio();f()};$('#ch48-card').append(b)});$('#ch48-ov').hidden=false}
const play=()=>{$('#ch48-ov').hidden=true;mode='play'};
const menu=()=>ui('<h2>Радиостанция на краю мира</h2><p>Глава 48. WASD — идти, Shift — быстрее, E — действие и разговор с Ариной, H — подсказка, Esc — пауза.</p>',[['Продолжить',()=>start(S.ep,false)],...EP.map((e,i)=>[`${i+1}. ${e.n}${S.done.includes(i+1)?' ✓':''}`,()=>start(i+1,true),i+1>S.unlocked]),...(S.done.length===6?[['Перейти к главе 49',next]]:[]),['Настройки звука',()=>sound(menu)],['В главное меню',()=>go('openMainMenu','../index.html')]],'menu');
function sound(back){ui(`<h3>Звук</h3><p>Эффекты</p><input type="range" min="0" max="1" step=".1" value="${S.vol}"><p>Музыка</p><input id="mus" type="range" min="0" max="1" step=".1" value="${S.mvol??.4}">`,[[S.mute?'Включить звук':'Выключить звук',()=>{S.mute=!S.mute;save();sound(back)}],['Назад',back]],mode);$('#ch48-card input').oninput=e=>{S.vol=+e.target.value;save();tone(660)};$('#mus').oninput=e=>{S.mvol=+e.target.value;save()}}
const pause=()=>ui('<h2>Пауза</h2>',[['Продолжить',()=>mg?($('#ch48-ov').hidden=true,mode='game'):play()],['Перезапустить эпизод',()=>start(S.ep,true)],['Настройки звука',()=>sound(pause)],['Перезапустить главу',()=>ui('<h3>Стереть прогресс главы 48?</h3>',[['Да, начать заново',()=>{S=fresh();save();mg=null;start(1,true)}],['Отмена',pause]],'pause')],['Вернуться в меню главы',()=>{mg=null;menu()}]],'pause');
function go(fn,url){try{if(parent!==window&&typeof parent[fn]==='function')return fn==='loadChapter'?parent[fn](46):parent[fn]()}catch{}location.href=url}
function next(){if(next.busy)return;next.busy=true;try{if(parent!==window&&typeof parent.loadChapter==='function'){parent.loadChapter(49);return}}catch{}location.href='../chapter49/index.html'}

/* ---------- ход эпизода ---------- */
function start(n,reset){audio();mg=null;show=0;pending=false;era=0;grav=0;P.sit=false;A.goal=null;A.trail=[];
 if(reset||S.done.includes(n)){if(S.snap&&S.snap.ep===n&&!S.done.includes(n))Object.assign(S,S.snap.d);S.step=0;S.got=[]}
 S.ep=n;if(!S.step&&!S.got.length)S.snap={ep:n,d:{secrets:S.secrets,found:[...S.found]}};save();P.x=200;P.y=n===6?1000:750;A.x=P.x-70;A.y=P.y;play();say(EP[n-1].n+'. (E или клик — дальше)')}
const say=t=>{const q=[].concat(t);dlg={t:q.shift(),q,n:0}};
function talk(){if(dlg.n<dlg.t.length)dlg.n=dlg.t.length;else if(dlg.q.length)say(dlg.q);else dlg=null}
const step=()=>EP[S.ep-1].s[S.step];
const active=()=>{const s=step();return s?EP[S.ep-1].o.filter(o=>s[0].split(' ').includes(o.id)&&!S.got.includes(o.id)&&(o.e===undefined||o.e===era)):[]};
const near=()=>[...active(),...doors()].find(o=>Math.hypot(o.x-P.x,o.y-P.y)<80);
const TALK=['Арина: Покрути ручку и слушай, когда шум стихнет.','Арина: Я с тобой. Смотри на жёлтый круг!','Арина: Приёмники стоят в ряд, проверь все.','Арина: Без плиты мост не появится.','Арина: Интересно, кто был последним оператором?','Арина: Какое здесь небо…'];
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
 try{parent!==window&&parent.onChapterCompleted?.(48,{chapter:48,secrets:S.secrets,found:S.found.length,best:S.best})}catch{}
 SFX.win();ui(`<h2>Глава 48 завершена!</h2>${res}`,[['Перейти к главе 49',next],['Меню главы',menu]])}

/* ---------- мини-игры ---------- */
const mix=a=>a.sort(()=>Math.random()-.5);
const NEW={pairs:()=>({c:mix([...'🌙⭐☀🪐🌙⭐☀🪐'.matchAll(/\p{Emoji}/gu)].map(m=>m[0])),open:[],ok:[],hide:0}),
rot:()=>({r:Array.from({length:9},()=>1+(Math.random()*3|0))}),
tune:()=>({goal:[0,1,2].map(()=>2+(Math.random()*4|0)),v:[1,1,1]}),
rhythm:()=>({n:0}),maze:()=>({px:0,py:0}),tuner:()=>({f:10,goal:40+Math.random()*150|0,hold:0}),order:()=>({c:mix(['📡 Сигнал','📼 Запись','🔇 Тишина']),next:0})};
const ORDER=['📡 Сигнал','📼 Запись','🔇 Тишина'];
function extraInput(x,y,key){const m=mg;
 if(m.type==='tuner'){if(!key)m.f=Math.max(0,Math.min(200,(x-240)/2.4));return}
 if(m.type==='pairs'){const i=Math.floor((x-280)/100)+4*Math.floor((y-180)/110);if(x<280||x>=680||y<180||y>=400||m.hide>0||m.ok.includes(i)||m.open.includes(i))return;m.open.push(i);tone(400);if(m.open.length===2){const[a,b]=m.open;if(m.c[a]===m.c[b]){m.ok.push(a,b);m.open=[];SFX.coin();if(m.ok.length===8)win()}else m.hide=.8}}
 if(m.type==='rot'){const cx=Math.floor((x-345)/90),cy=Math.floor((y-150)/90);if(cx<0||cx>2||cy<0||cy>2)return;const i=cy*3+cx;m.r[i]=(m.r[i]+1)%4;tone(500);if(m.r.every(v=>!v))win()}
 if(m.type==='tune'){const i=key?+key-1:Math.floor((y-170)/80);if(i<0||i>2)return;m.v[i]=m.v[i]%5+1;tone(220+m.v[i]*80,.4,'triangle');if(m.v.every((v,j)=>v===m.goal[j]))win()}
 if(m.type==='rhythm'){if(Math.abs((m.t*150)%260-200)<30){hit();if(m.score>=5)win()}else SFX.bad()}
 if(m.type==='maze'){let dx=0,dy=0;if(key){dx=key==='right'?1:key==='left'?-1:0;dy=key==='down'?1:key==='up'?-1:0}else{const a=(x-270)/60-.5-m.px,b=(y-150)/60-.5-m.py;Math.abs(a)>Math.abs(b)?dx=Math.sign(a):dy=Math.sign(b)}
  const c=MAZE[m.py+dy]?.[m.px+dx];if(c&&c!=='#'){m.px+=dx;m.py+=dy;tone(600,.05);if(c==='G')win()}}
 if(m.type==='order'){const i=Math.floor((x-195)/190);if(y<220||y>360||i<0||i>2)return;if(m.c[i]!==ORDER[m.next])return fail();tone(500+m.next*150);if(++m.next===3)win()}}
function extraDraw(dt){const m=mg;
 if(m.type==='tuner'){m.f=Math.max(0,Math.min(200,m.f+((K.right?1:0)-(K.left?1:0))*28*dt));const df=Math.abs(m.f-m.goal),q=Math.max(0,1-df/40);
  radioOn();if(radio){const v=S.mute?0:S.vol;radio.n.gain.value=v*.35*(1-q*.95);radio.f.frequency.value=600+m.f*8;radio.osc.frequency.value=440+(m.f-m.goal)*6;radio.t.gain.value=v*.12*q*q}
  rect(240,220,480,40,'#3b2f6e');rect(238+m.f*2.4,205,5,70,'#ff4d94');txt((88+m.f/10).toFixed(1)+' МГц',480,180,36,'#ffd43b');
  for(let i=0;i<10;i++)rect(300+i*37,370-i*7,28,10+i*7,i<q*10?'#3ddc84':'#3b2f6e');txt(df<2?'Есть сигнал, держи…':q>.5?'Уже близко':q>0?'Слабый сигнал':'Помехи',480,420);
  m.hold=df<2?m.hold+dt:0;if(m.hold>1.2)win()}
 if(m.type==='pairs'){if(m.hide>0&&(m.hide-=dt)<=0)m.open=[];m.c.forEach((c,i)=>{const x=285+i%4*100,y=185+(i/4|0)*110,up=m.ok.includes(i)||m.open.includes(i);rect(x,y,90,100,up?'#fff':'#5a3fb0');txt(up?c:'?',x+45,y+65,40)})}
 if(m.type==='rot')m.r.forEach((v,i)=>{const x=345+i%3*90,y=150+(i/3|0)*90;g.save();g.beginPath();g.rect(x+2,y+2,86,86);g.clip();rect(x,y,90,90,'#3b2f6e');g.translate(x+45,y+45);g.rotate(v*Math.PI/2);txt('📻',-(i%3-1)*90,-((i/3|0)-1)*90+85,230);rect(-41,-41,22,6,'#ffd166');rect(-41,-41,6,22,'#ffd166');g.restore()});
 if(m.type==='tune')m.v.forEach((v,i)=>{const y=200+i*80;rect(250,y,460,4+i*2,'#d9a441');circle(250+v*80,y+3,18,COL[i]);txt(v===m.goal[i]?'✓':v<m.goal[i]?'выше →':'← ниже',790,y+8,18)});
 if(m.type==='rhythm'){rect(330,350,300,8,'#ffd166');txt('🎵',480,150+(m.t*150)%260,44);txt(`${m.score}/5`,480,450)}
 if(m.type==='maze'){MAZE.forEach((row,j)=>[...row].forEach((c,i)=>rect(270+i*60,150+j*60,56,56,c==='#'?'#111':'#5a3fb0')));txt('⚡',270+6*60+28,150+4*60+40,32);circle(298+m.px*60,178+m.py*60,16,'#ffd166')}
 if(m.type==='order')m.c.forEach((c,i)=>{const done=ORDER.indexOf(c)<m.next;rect(200+i*190,220,180,140,done?'#2f8f5b':'#5a3fb0');txt(c,290+i*190,298,22)})}
function launch(type,done){mode='game';dlg=null;K={};mg={type,done,t:0,score:0,miss:0,x:480,i:0,items:[],seq:Array.from({length:S.ep===3?3:5},()=>Math.random()*4|0),sw:[0,0,0,0],code:'',wait:1.5+Math.random()*2,...NEW[type]?.()}}
const HELP={code:'Набери код из записки (клик или цифры)',seq:'Смотри, потом повтори: клик или клавиши 1–4',switch:'Зажги все лампы. Рубильник меняет и соседей (клик или 1–4)',shoot:'Кликай по мишеням: 8 попаданий за 25 секунд',react:'Жми E или кликни, когда станет зелёным. 3 раза',toss:'Жми E или кликни, когда стрелка в зелёной зоне. 3 раза',catch:' A/D или пальцем. Поймай 5 осколков времени',dodge:'Двигайся A/D или пальцем. Продержись 20 секунд'};
Object.assign(HELP,{tuner:'Крути ручку: A/D или веди мышью по шкале. Поймай чистый сигнал и удержи',pairs:'Найди все пары карточек',rot:'Поворачивай куски панели: золотые уголки должны быть слева вверху',tune:'Щёлкай по струнам (или 1–3), пока не будет ✓ на всех',rhythm:'Жми E или кликни, когда нота на золотой черте. 5 раз',maze:'Проведи искру к выходу: WASD, стрелки или клик рядом',order:'Выбери события от самого раннего к позднему'});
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

/* ---------- станция ---------- */
function world(){const k=S.ep;rect(0,0,2000,1200,['#101a3a','#0e1736','#1b1430','#1a0b45','#1c1622','#0b1440'][k-1]);
 for(let i=0;i<90;i++)circle(i*277%2000,i*131%(k===4?1200:480),1.5,'#fff9');
 if(k===1||k===2||k===6){g.fillStyle='#2a3358';g.beginPath();g.moveTo(0,620);[[350,300],[700,560],[1200,240],[2000,620]].forEach(p=>g.lineTo(...p));g.fill();rect(0,580,2000,620,'#3a4a52');
  rect(850,330,320,250,'#7a6a5a');for(let i=0;i<4;i++)rect(880+i*75,380,45,55,k>2||S.step>3?'#ffd98a':'#222b44');
  g.strokeStyle='#c9d1e8';g.lineWidth=5;g.beginPath();g.moveTo(1560,580);g.lineTo(1650,150);g.lineTo(1740,580);for(let y=240;y<560;y+=80){g.moveTo(1590,y+40);g.lineTo(1710,y)}g.stroke();circle(1650,150,10,Math.sin(T*4)>0?'#ff5555':'#661111')}
 else if(k===4){ZONES.forEach(([a,b,c,d,q])=>{if(!q||S.step>=q){rect(a,c,b-a,d-c,q?'#ff8fd0':'#4b3aa8');g.strokeStyle='#4cc9f0';g.lineWidth=4;g.strokeRect(a,c,b-a,d-c)}});
  for(let i=0;i<6;i++){g.strokeStyle=COL[i%5]+'88';g.lineWidth=4;g.beginPath();for(let x=0;x<=2000;x+=40)g.lineTo(x,120+i*80+Math.sin(x/90+T*2+i)*30);g.stroke()}
  if(Math.sin(T*7)>.9)rect(0,(T*300)%1200,2000,6,'#fff5')}
 else{rect(0,570,2000,630,'#4a3728');for(let i=0;i<9;i++){const x=80+i*220;rect(x,330,170,230,'#5d6470');for(let j=0;j<3;j++){circle(x+45+j*40,390,16,'#e8ddc8');g.strokeStyle='#222';g.lineWidth=2;g.beginPath();g.moveTo(x+45+j*40,390);g.lineTo(x+45+j*40+Math.sin(T*2+i+j)*13,378);g.stroke();circle(x+45+j*40,450,6,S.step>0||(i+j)%3===0?COL[(i+j)%5]:'#333')}}}
 if(k===6&&(show>0||S.step>2))for(let i=0;i<9;i++){g.strokeStyle=COL[i%5];g.lineWidth=6;g.beginPath();g.arc(1650,150,((T*220+i*130)%1200),0,TAU);g.stroke()}
 HID.forEach(([x,y,n,e],i)=>e===k&&!S.found.includes(i)&&txt('✨',x,y,22));
 const a=active();for(const o of EP[k-1].o){if(o.id==='meet'&&!together()){if(S.step===4){arina(o.x,o.y);txt('Арина',o.x,o.y+24,14)}continue}
  if(S.got.includes(o.id))continue;const on=a.includes(o);if(on){circle(o.x,o.y-12,34+Math.sin(T*5)*4,'#ffd43b55');if(o.duo)circle(o.duo[0],o.duo[1],22,'#b388ff88')}txt(o.icon,o.x,o.y,34);if(on)txt(o.name,o.x,o.y+22,14)}
 if(together())arina(A.x,A.y)}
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
 $('#ch48-hud').innerHTML=mode==='menu'?'':`Эпизод ${S.ep}: ${EP[S.ep-1].n}<br>Шаг ${Math.min(S.step+1,EP[S.ep-1].s.length)}/${EP[S.ep-1].s.length} · ✨ секреты ${S.found.length}/6<br>Задача: ${step()?.[1]||'Эпизод пройден. Esc — меню'}<br><small>WASD · Shift · E · H — подсказка · Esc</small>`}

/* ---------- управление ---------- */
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'run',ShiftRight:'run',KeyE:'e',KeyH:'hint',Space:'jump',Escape:'esc'};
const HINTS=[['Приёмник слева.','Регулятор чуть правее и ниже.','Квадрат, высота, мачта: три цифры подряд.','Станция справа.','Подойди к Арине у входа.'],['Двор слева внизу.','Ключ в правом нижнем углу.','Вход вверху по центру.','Щит слева вверху.','Генератор справа.'],['Три приёмника: слева, по центру, справа.','Ленты слева внизу.','Волна, голос, ответ: три цифры.'],['Осколок на первой платформе.','Плита на средней платформе.','Переходи по мосту направо.','Выход справа.'],['Панель слева.','Журнал вверху.','Пульты внизу.','Передатчик справа.'],['Антенна слева вверху.','Частота по центру.','Кнопка внизу по центру.']];
const GAME={tuner:'Чем выше зелёные столбики, тем ближе.',switch:'Крайние рубильники: первый и четвёртый.',toss:'Жми, когда стрелка в зелёной зоне.',pairs:'Запоминай, где какая картинка.',rot:'Крути каждый кусок, пока уголок не окажется слева вверху.',tune:'Стрелка показывает, выше или ниже нужно. После пятой ноты снова первая.',seq:'Проговаривай номера огней вслух.',code:'Числа звучали в сообщении приёмника.',rhythm:'Жди, пока нота коснётся черты.',catch:'Стой ближе к центру и двигайся заранее.',maze:'Смотри путь от лампы назад к искре.',order:'Сигнал был первым.'};
let hintT=0;
function hint(){if(mode==='game'){mg.hint=true;return}if(mode!=='play'||!step())return;hintT=6;say(HINTS[S.ep-1][S.step])}
function press(k){audio();if(k==='hint')return hint();if(mode==='game'&&mg.type==='maze'&&/up|down|left|right/.test(k))return input(0,0,k);if(k==='esc'){if(mode==='play'||mode==='game')pause();else if(mode==='pause')mg?($('#ch48-ov').hidden=true,mode='game'):play()}else if(k==='e'){if(mode==='play')dlg?talk():act();else if(mode==='game'&&/react|toss|rhythm/.test(mg.type))input(0,0)}else if(k==='jump'){if(mode==='play'){if(dlg)talk();else if(!(P.jump>0))P.jump=.5}}else K[k]=true}
addEventListener('keydown',e=>{const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat)press(k)}else if(mode==='game'&&/^[1-9]$/.test(e.key))input(0,0,e.key)});
addEventListener('keyup',e=>K[MAP[e.code]]=false);addEventListener('blur',()=>K={});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>K[b.dataset.k]=false});
function pos(e){const r=cv.getBoundingClientRect(),s=Math.min(r.width/960,r.height/540);return[(e.clientX-r.left-(r.width-960*s)/2)/s,(e.clientY-r.top-(r.height-540*s)/2)/s]}
cv.onpointerdown=e=>{audio();if(mode==='play'&&dlg)talk();if(mode==='game'){const[x,y]=pos(e);mg.x=x;input(x,y)}};
cv.onpointermove=e=>{if(mode==='game'&&/catch|dodge/.test(mg.type))mg.x=Math.max(170,Math.min(790,pos(e)[0]))};
menu();requestAnimationFrame(frame);
